import {
  ExecutionContext,
  ExecutionStatus,
  ExecutionMode,
  ContextValue,
  ExecutionLog,
  NodeExecutionStatus,
} from './types';

export class GraphExecutionContext {
  private context: ExecutionContext;

  constructor(
    workflowId: string,
    executionId: string,
    mode: ExecutionMode = 'sequential'
  ) {
    this.context = {
      workflowId,
      executionId,
      startTime: Date.now(),
      status: 'idle',
      mode,
      globalVars: {},
      nodeOutputs: {},
      logs: [],
      pinnedData: {},
      breakpoints: new Set(),
    };
  }

  /**
   * Set a global variable
   */
  setGlobalVar(key: string, value: any): void {
    this.context.globalVars[key] = this.valueToContext(value);
  }

  /**
   * Get a global variable
   */
  getGlobalVar(key: string): any {
    const cv = this.context.globalVars[key];
    return cv?.value;
  }

  /**
   * Get all global variables
   */
  getAllGlobalVars(): Record<string, any> {
    const result: Record<string, any> = {};
    for (const [key, cv] of Object.entries(this.context.globalVars)) {
      result[key] = cv.value;
    }
    return result;
  }

  /**
   * Set node output
   */
  setNodeOutput(nodeId: string, output: any): void {
    this.context.nodeOutputs[nodeId] = this.valueToContext(output, nodeId);
  }

  /**
   * Get node output
   */
  getNodeOutput(nodeId: string): any {
    const cv = this.context.nodeOutputs[nodeId];
    return cv?.value;
  }

  /**
   * Get all node outputs
   */
  getAllNodeOutputs(): Record<string, any> {
    const result: Record<string, any> = {};
    for (const [nodeId, cv] of Object.entries(this.context.nodeOutputs)) {
      result[nodeId] = cv.value;
    }
    return result;
  }

  /**
   * Add execution log
   */
  addLog(
    nodeId: string,
    nodeType: string,
    status: NodeExecutionStatus,
    message: string,
    data?: any,
    duration?: number,
    error?: string
  ): void {
    const log: ExecutionLog = {
      timestamp: Date.now(),
      nodeId,
      nodeType,
      status,
      message,
      data,
      duration,
      error,
    };
    this.context.logs.push(log);
  }

  /**
   * Get execution logs
   */
  getLogs(nodeId?: string): ExecutionLog[] {
    if (nodeId) {
      return this.context.logs.filter(log => log.nodeId === nodeId);
    }
    return this.context.logs;
  }

  /**
   * Pin data for debugging
   */
  pinData(nodeId: string, label: string, value: any): void {
    this.context.pinnedData[`${nodeId}:${label}`] = this.valueToContext(value, nodeId);
  }

  /**
   * Get pinned data
   */
  getPinnedData(): Record<string, any> {
    const result: Record<string, any> = {};
    for (const [key, cv] of Object.entries(this.context.pinnedData)) {
      result[key] = cv.value;
    }
    return result;
  }

  /**
   * Add breakpoint
   */
  addBreakpoint(nodeId: string): void {
    this.context.breakpoints.add(nodeId);
  }

  /**
   * Remove breakpoint
   */
  removeBreakpoint(nodeId: string): void {
    this.context.breakpoints.delete(nodeId);
  }

  /**
   * Check if node has breakpoint
   */
  hasBreakpoint(nodeId: string): boolean {
    return this.context.breakpoints.has(nodeId);
  }

  /**
   * Set execution status
   */
  setStatus(status: ExecutionStatus): void {
    this.context.status = status;
  }

  /**
   * Get execution status
   */
  getStatus(): ExecutionStatus {
    return this.context.status;
  }

  /**
   * Finish execution
   */
  finish(): void {
    this.context.endTime = Date.now();
    if (this.context.status === 'running') {
      this.context.status = 'completed';
    }
  }

  /**
   * Get full context
   */
  getContext(): ExecutionContext {
    return { ...this.context };
  }

  /**
   * Get execution metrics
   */
  getMetrics() {
    const endTime = this.context.endTime || Date.now();
    const duration = endTime - this.context.startTime;

    const logs = this.context.logs;
    const nodeCount = new Set(logs.map(l => l.nodeId)).size;
    const successCount = logs.filter(l => l.status === 'completed').length;
    const failureCount = logs.filter(l => l.status === 'failed').length;

    return {
      duration,
      nodeCount,
      successCount,
      failureCount,
      logCount: logs.length,
      startTime: this.context.startTime,
      endTime,
    };
  }

  /**
   * Resolve expression with context
   * Example: "Hello ${globalVars.name}, node output: ${node123.output}"
   */
  resolveExpression(expression: string): string {
    let result = expression;

    // Replace ${globalVars.key}
    result = result.replace(/\$\{globalVars\.([^\}]+)\}/g, (match, key) => {
      const value = this.getGlobalVar(key);
      return value !== undefined ? String(value) : match;
    });

    // Replace ${node<id>.output}
    result = result.replace(/\$\{node([^\.]+)\.output\}/g, (match, nodeId) => {
      const value = this.getNodeOutput(nodeId);
      return value !== undefined ? JSON.stringify(value) : match;
    });

    // Replace ${step<n>} (alias for node outputs by order)
    result = result.replace(/\$\{step(\d+)\}/g, (match, index) => {
      const logsByIndex = this.context.logs.filter(l => l.status === 'completed');
      const log = logsByIndex[parseInt(index) - 1];
      if (log) {
        const output = this.getNodeOutput(log.nodeId);
        return output !== undefined ? JSON.stringify(output) : match;
      }
      return match;
    });

    return result;
  }

  /**
   * Clear context (for next run)
   */
  clear(): void {
    this.context = {
      workflowId: this.context.workflowId,
      executionId: this.context.executionId,
      startTime: Date.now(),
      status: 'idle',
      mode: this.context.mode,
      globalVars: {},
      nodeOutputs: {},
      logs: [],
      pinnedData: {},
      breakpoints: new Set(),
    };
  }

  /**
   * Convert value to ContextValue
   */
  private valueToContext(value: any, sourceNodeId: string = 'system'): ContextValue {
    let type: ContextValue['type'];
    if (value === null) {
      type = 'null';
    } else if (Array.isArray(value)) {
      type = 'array';
    } else {
      type = typeof value as any;
    }

    return {
      value,
      type,
      timestamp: Date.now(),
      sourceNodeId,
    };
  }
}
