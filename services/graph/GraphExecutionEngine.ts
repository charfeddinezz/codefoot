import { GraphExecutionContext } from './ExecutionContext';
import {
  ExecutionConfig,
  ExecutionMode,
  NodeExecutionStatus,
  ParallelGroup,
  RetryPolicy,
} from './types';
import { GraphNode, GraphEdge } from '@/services/mockData';

export interface ExecutionResult {
  success: boolean;
  nodeId: string;
  data?: any;
  error?: string;
  duration: number;
  attempts: number;
}

export interface ExecutionPlan {
  sequential: string[];
  parallelGroups: ParallelGroup[];
  dependencyMap: Record<string, string[]>;
}

export class GraphExecutionEngine {
  private context: GraphExecutionContext;
  private config: ExecutionConfig;
  private executionPlan: ExecutionPlan | null = null;
  private nodeExecutors: Map<string, (ctx: GraphExecutionContext) => Promise<any>> = new Map();
  private isRunning = false;
  private isPaused = false;

  constructor(
    workflowId: string,
    executionId: string,
    config: Partial<ExecutionConfig> = {}
  ) {
    this.context = new GraphExecutionContext(workflowId, executionId, config.mode || 'sequential');
    this.config = {
      mode: config.mode || 'sequential',
      maxConcurrency: config.maxConcurrency || 5,
      retryAttempts: config.retryAttempts || 3,
      retryDelay: config.retryDelay || 1000,
      timeout: config.timeout || 30000,
      enableDebugger: config.enableDebugger ?? true,
      enableProfiling: config.enableProfiling ?? false,
    };
  }

  /**
   * Plan execution based on graph structure
   */
  planExecution(nodes: GraphNode[], edges: GraphEdge[]): ExecutionPlan {
    const plan: ExecutionPlan = {
      sequential: [],
      parallelGroups: [],
      dependencyMap: {},
    };

    // Build dependency map
    const dependencyMap: Record<string, string[]> = {};
    nodes.forEach(n => {
      dependencyMap[n.id] = edges
        .filter(e => e.to === n.id)
        .map(e => e.from);
    });

    plan.dependencyMap = dependencyMap;

    // Find entry nodes (no dependencies)
    const entryNodes = nodes.filter(n => dependencyMap[n.id].length === 0);

    // Build execution plan based on mode
    if (this.config.mode === 'sequential') {
      plan.sequential = this.topologicalSort(nodes, edges);
    } else if (this.config.mode === 'parallel') {
      plan.parallelGroups = this.extractParallelGroups(nodes, edges, dependencyMap);
    }

    this.executionPlan = plan;
    return plan;
  }

  /**
   * Register node executor function
   */
  registerNodeExecutor(nodeType: string, executor: (ctx: GraphExecutionContext) => Promise<any>): void {
    this.nodeExecutors.set(nodeType, executor);
  }

  /**
   * Execute workflow
   */
  async execute(nodes: GraphNode[], edges: GraphEdge[]): Promise<any> {
    try {
      this.isRunning = true;
      this.context.setStatus('running');

      const plan = this.planExecution(nodes, edges);
      
      if (this.config.mode === 'sequential' || this.config.mode === 'hybrid') {
        await this.executeSequential(plan, nodes);
      } else if (this.config.mode === 'parallel') {
        await this.executeParallel(plan, nodes);
      }

      this.context.finish();
      this.context.setStatus('completed');
      
      return {
        success: true,
        context: this.context.getContext(),
        metrics: this.context.getMetrics(),
      };
    } catch (error) {
      this.context.setStatus('failed');
      this.context.addLog('engine', 'engine', 'failed', 'Workflow execution failed', { error });
      
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
        context: this.context.getContext(),
        metrics: this.context.getMetrics(),
      };
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Execute nodes sequentially
   */
  private async executeSequential(plan: ExecutionPlan, nodes: GraphNode[]): Promise<void> {
    for (const nodeId of plan.sequential) {
      if (!this.isRunning) break;
      if (this.isPaused) await this.waitForResume();

      const node = nodes.find(n => n.id === nodeId);
      if (node) {
        await this.executeNode(node);
      }
    }
  }

  /**
   * Execute nodes in parallel
   */
  private async executeParallel(plan: ExecutionPlan, nodes: GraphNode[]): Promise<void> {
    for (const group of plan.parallelGroups) {
      if (!this.isRunning) break;
      if (this.isPaused) await this.waitForResume();

      const groupNodes = nodes.filter(n => group.nodeIds.includes(n.id));
      const concurrentLimit = Math.min(
        this.config.maxConcurrency,
        groupNodes.length
      );

      const promises = groupNodes.map(n => this.executeNode(n));
      await Promise.allSettled(promises.slice(0, concurrentLimit));

      // Process remaining nodes
      for (const promise of promises.slice(concurrentLimit)) {
        if (!this.isRunning) break;
        await promise;
      }
    }
  }

  /**
   * Execute a single node with retry logic
   */
  private async executeNode(node: GraphNode): Promise<ExecutionResult> {
    const startTime = Date.now();
    let attempts = 0;
    let lastError: Error | null = null;

    // Check breakpoint
    if (this.context.hasBreakpoint(node.id) && this.config.enableDebugger) {
      await this.pauseAtBreakpoint(node.id);
    }

    this.context.addLog(node.id, node.type, 'running', `Executing node: ${node.type}`);

    // Retry loop
    for (let attempt = 0; attempt <= this.config.retryAttempts; attempt++) {
      attempts = attempt + 1;
      try {
        const executor = this.nodeExecutors.get(node.type);
        if (!executor) {
          throw new Error(`No executor registered for node type: ${node.type}`);
        }

        const result = await Promise.race([
          executor(this.context),
          this.createTimeout(this.config.timeout),
        ]);

        const duration = Date.now() - startTime;
        this.context.setNodeOutput(node.id, result);
        this.context.addLog(
          node.id,
          node.type,
          'completed',
          `Node executed successfully`,
          result,
          duration
        );

        return {
          success: true,
          nodeId: node.id,
          data: result,
          duration,
          attempts,
        };
      } catch (error) {
        lastError = error as Error;
        const isLastAttempt = attempt === this.config.retryAttempts;

        if (!isLastAttempt) {
          const delay = this.config.retryDelay * Math.pow(2, attempt); // Exponential backoff
          this.context.addLog(
            node.id,
            node.type,
            'running',
            `Retry attempt ${attempts + 1}/${this.config.retryAttempts + 1}`,
            { error: lastError.message }
          );
          await this.sleep(delay);
        } else {
          const duration = Date.now() - startTime;
          this.context.addLog(
            node.id,
            node.type,
            'failed',
            `Node execution failed after ${attempts} attempts`,
            {},
            duration,
            lastError.message
          );
        }
      }
    }

    const duration = Date.now() - startTime;
    return {
      success: false,
      nodeId: node.id,
      error: lastError?.message || 'Unknown error',
      duration,
      attempts,
    };
  }

  /**
   * Pause execution at breakpoint
   */
  private async pauseAtBreakpoint(nodeId: string): Promise<void> {
    this.context.setStatus('paused');
    this.isPaused = true;
    
    // Emit event for UI to show breakpoint panel
    // This would trigger a pause event that the UI listens to
    
    await this.waitForResume();
  }

  /**
   * Wait for user to resume execution
   */
  private async waitForResume(): Promise<void> {
    while (this.isPaused) {
      await this.sleep(100);
    }
    this.context.setStatus('running');
  }

  /**
   * Resume execution after pause
   */
  resume(): void {
    this.isPaused = false;
    this.context.setStatus('running');
  }

  /**
   * Pause execution
   */
  pause(): void {
    this.isPaused = true;
  }

  /**
   * Cancel execution
   */
  cancel(): void {
    this.isRunning = false;
    this.context.setStatus('cancelled');
  }

  /**
   * Topological sort for sequential execution
   */
  private topologicalSort(nodes: GraphNode[], edges: GraphEdge[]): string[] {
    const sorted: string[] = [];
    const visited = new Set<string>();
    const visiting = new Set<string>();

    const visit = (nodeId: string) => {
      if (visited.has(nodeId)) return;
      if (visiting.has(nodeId)) return; // Cycle detected, skip

      visiting.add(nodeId);

      const outgoing = edges
        .filter(e => e.from === nodeId)
        .map(e => e.to);

      for (const to of outgoing) {
        visit(to);
      }

      visiting.delete(nodeId);
      visited.add(nodeId);
      sorted.push(nodeId);
    };

    nodes.forEach(n => visit(n.id));
    return sorted;
  }

  /**
   * Extract parallel groups from graph
   */
  private extractParallelGroups(
    nodes: GraphNode[],
    edges: GraphEdge[],
    dependencyMap: Record<string, string[]>
  ): ParallelGroup[] {
    const groups: ParallelGroup[] = [];
    const processed = new Set<string>();

    const getLevel = (nodeId: string): number => {
      const deps = dependencyMap[nodeId] || [];
      if (deps.length === 0) return 0;
      return 1 + Math.max(...deps.map(getLevel));
    };

    const levelMap: Record<number, string[]> = {};
    nodes.forEach(n => {
      const level = getLevel(n.id);
      if (!levelMap[level]) levelMap[level] = [];
      levelMap[level].push(n.id);
    });

    Object.entries(levelMap)
      .sort((a, b) => parseInt(a[0]) - parseInt(b[0]))
      .forEach(([_level, nodeIds]) => {
        groups.push({
          groupId: `group-${groups.length}`,
          nodeIds,
          dependencies: nodeIds.flatMap(id => dependencyMap[id] || []),
          status: 'pending',
        });
      });

    return groups;
  }

  /**
   * Get execution context
   */
  getContext(): GraphExecutionContext {
    return this.context;
  }

  /**
   * Create timeout promise
   */
  private createTimeout(ms: number): Promise<never> {
    return new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`Execution timeout after ${ms}ms`)), ms)
    );
  }

  /**
   * Sleep utility
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
