// Graph Engine Type Definitions

export type ExecutionMode = 'sequential' | 'parallel' | 'hybrid';
export type ExecutionStatus = 'idle' | 'running' | 'paused' | 'completed' | 'failed' | 'cancelled';
export type NodeExecutionStatus = 'pending' | 'running' | 'completed' | 'failed' | 'skipped' | 'paused';

export interface ExecutionConfig {
  mode: ExecutionMode;
  maxConcurrency: number;
  retryAttempts: number;
  retryDelay: number;
  timeout: number;
  enableDebugger: boolean;
  enableProfiling: boolean;
}

export interface ContextValue {
  value: any;
  type: 'string' | 'number' | 'boolean' | 'object' | 'array' | 'null';
  timestamp: number;
  sourceNodeId: string;
}

export interface ExecutionContext {
  workflowId: string;
  executionId: string;
  startTime: number;
  endTime?: number;
  status: ExecutionStatus;
  mode: ExecutionMode;
  
  // Global variables
  globalVars: Record<string, ContextValue>;
  
  // Node outputs
  nodeOutputs: Record<string, ContextValue>;
  
  // Execution log
  logs: ExecutionLog[];
  
  // Breakpoints & pinned data
  pinnedData: Record<string, ContextValue>;
  breakpoints: Set<string>;
}

export interface ExecutionLog {
  timestamp: number;
  nodeId: string;
  nodeType: string;
  status: NodeExecutionStatus;
  message: string;
  data?: any;
  duration?: number;
  error?: string;
}

export interface NodeInput {
  [key: string]: string | number | boolean | object | null;
}

export interface NodeOutput {
  success: boolean;
  data?: any;
  error?: string;
  duration: number;
}

export interface ExecutionSnapshot {
  timestamp: number;
  nodeId: string;
  status: NodeExecutionStatus;
  input: NodeInput;
  output: NodeOutput;
  memoryUsage: number;
}

export interface ParallelGroup {
  groupId: string;
  nodeIds: string[];
  dependencies: string[];
  status: NodeExecutionStatus;
}

export interface RetryPolicy {
  attempts: number;
  initialDelay: number;
  maxDelay: number;
  backoffMultiplier: number;
}

export interface RaceConditionHandler {
  enabled: boolean;
  locks: Map<string, boolean>;
  timeout: number;
}
