import { GraphExecutionContext } from './ExecutionContext';
import { GraphExecutionEngine } from './GraphExecutionEngine';
import { NodeType } from '@/services/mockData';

/**
 * Built-in Node Executors
 * These are the default implementations for each node type
 */
export class NodeExecutors {
  static registerAll(engine: GraphExecutionEngine): void {
    // Triggers
    engine.registerNodeExecutor('trigger', NodeExecutors.triggerExecutor);
    engine.registerNodeExecutor('webhook', NodeExecutors.webhookExecutor);
    
    // AI Nodes
    engine.registerNodeExecutor('ai_model', NodeExecutors.aiModelExecutor);
    engine.registerNodeExecutor('ai_webview', NodeExecutors.aiWebviewExecutor);
    engine.registerNodeExecutor('ai_comparator', NodeExecutors.aiComparatorExecutor);
    
    // Browser Nodes
    engine.registerNodeExecutor('go_browser', NodeExecutors.goBrowserExecutor);
    engine.registerNodeExecutor('navigate', NodeExecutors.navigateExecutor);
    engine.registerNodeExecutor('click', NodeExecutors.clickExecutor);
    engine.registerNodeExecutor('type_text', NodeExecutors.typeTextExecutor);
    engine.registerNodeExecutor('wait', NodeExecutors.waitExecutor);
    engine.registerNodeExecutor('wait_selector', NodeExecutors.waitSelectorExecutor);
    engine.registerNodeExecutor('wait_ai', NodeExecutors.waitAIExecutor);
    engine.registerNodeExecutor('extract_text', NodeExecutors.extractTextExecutor);
    engine.registerNodeExecutor('take_screenshot', NodeExecutors.takeScreenshotExecutor);
    engine.registerNodeExecutor('execute_script', NodeExecutors.executeScriptExecutor);
    
    // File Nodes
    engine.registerNodeExecutor('create_file', NodeExecutors.createFileExecutor);
    engine.registerNodeExecutor('read_file', NodeExecutors.readFileExecutor);
    engine.registerNodeExecutor('update_file', NodeExecutors.updateFileExecutor);
    engine.registerNodeExecutor('delete_file', NodeExecutors.deleteFileExecutor);
    
    // Task Nodes
    engine.registerNodeExecutor('create_tasks', NodeExecutors.createTasksExecutor);
    engine.registerNodeExecutor('complete_task', NodeExecutors.completeTaskExecutor);
    
    // Logic Nodes
    engine.registerNodeExecutor('condition', NodeExecutors.conditionExecutor);
    engine.registerNodeExecutor('loop', NodeExecutors.loopExecutor);
    engine.registerNodeExecutor('parallel', NodeExecutors.parallelExecutor);
    engine.registerNodeExecutor('merge', NodeExecutors.mergeExecutor);
    engine.registerNodeExecutor('code', NodeExecutors.codeExecutor);
    engine.registerNodeExecutor('log', NodeExecutors.logExecutor);
    engine.registerNodeExecutor('delay', NodeExecutors.delayExecutor);
    
    // Navigation Nodes
    engine.registerNodeExecutor('go_workspace', NodeExecutors.goWorkspaceExecutor);
    engine.registerNodeExecutor('go_tasks', NodeExecutors.goTasksExecutor);
    
    // Other Nodes
    engine.registerNodeExecutor('ask_human', NodeExecutors.askHumanExecutor);
    engine.registerNodeExecutor('send_notification', NodeExecutors.sendNotificationExecutor);
  }

  // ============ TRIGGER NODES ============

  private static async triggerExecutor(ctx: GraphExecutionContext): Promise<any> {
    return {
      triggered: true,
      timestamp: Date.now(),
      message: 'Workflow triggered',
    };
  }

  private static async webhookExecutor(ctx: GraphExecutionContext): Promise<any> {
    return {
      received: true,
      timestamp: Date.now(),
    };
  }

  // ============ AI NODES ============

  private static async aiModelExecutor(ctx: GraphExecutionContext): Promise<any> {
    // This would typically call an LLM API
    // For now, return mock data
    return {
      response: 'Mock AI response',
      model: 'gpt-4',
      tokens: 150,
    };
  }

  private static async aiWebviewExecutor(ctx: GraphExecutionContext): Promise<any> {
    return {
      success: true,
      result: 'AI WebView executed',
    };
  }

  private static async aiComparatorExecutor(ctx: GraphExecutionContext): Promise<any> {
    return {
      model1: 'claude-3',
      model2: 'gpt-4',
      comparison: {
        similarity: 0.85,
        differences: [],
      },
    };
  }

  // ============ BROWSER NODES ============

  private static async goBrowserExecutor(ctx: GraphExecutionContext): Promise<any> {
    return {
      navigated: true,
      screen: 'browser',
    };
  }

  private static async navigateExecutor(ctx: GraphExecutionContext): Promise<any> {
    return {
      url: 'https://example.com',
      status: 200,
      loadTime: 1200,
    };
  }

  private static async clickExecutor(ctx: GraphExecutionContext): Promise<any> {
    return {
      clicked: true,
      element: '#button',
    };
  }

  private static async typeTextExecutor(ctx: GraphExecutionContext): Promise<any> {
    return {
      typed: true,
      characters: 50,
    };
  }

  private static async waitExecutor(ctx: GraphExecutionContext): Promise<any> {
    return {
      waited: true,
      duration: 1000,
    };
  }

  private static async waitSelectorExecutor(ctx: GraphExecutionContext): Promise<any> {
    return {
      appeared: true,
      selector: '#element',
    };
  }

  private static async waitAIExecutor(ctx: GraphExecutionContext): Promise<any> {
    return {
      complete: true,
      duration: 2500,
    };
  }

  private static async extractTextExecutor(ctx: GraphExecutionContext): Promise<any> {
    return {
      text: 'Extracted text content',
      selector: '#content',
    };
  }

  private static async takeScreenshotExecutor(ctx: GraphExecutionContext): Promise<any> {
    return {
      success: true,
      path: '/screenshots/screenshot-123.png',
      timestamp: Date.now(),
    };
  }

  private static async executeScriptExecutor(ctx: GraphExecutionContext): Promise<any> {
    return {
      executed: true,
      result: 'script result',
    };
  }

  // ============ FILE NODES ============

  private static async createFileExecutor(ctx: GraphExecutionContext): Promise<any> {
    return {
      created: true,
      path: '/src/newfile.ts',
      size: 256,
    };
  }

  private static async readFileExecutor(ctx: GraphExecutionContext): Promise<any> {
    return {
      path: '/src/file.ts',
      content: 'file content here',
      size: 512,
    };
  }

  private static async updateFileExecutor(ctx: GraphExecutionContext): Promise<any> {
    return {
      updated: true,
      path: '/src/file.ts',
      lines: 45,
    };
  }

  private static async deleteFileExecutor(ctx: GraphExecutionContext): Promise<any> {
    return {
      deleted: true,
      path: '/src/oldfile.ts',
    };
  }

  // ============ TASK NODES ============

  private static async createTasksExecutor(ctx: GraphExecutionContext): Promise<any> {
    return {
      created: true,
      count: 3,
      taskIds: ['task-1', 'task-2', 'task-3'],
    };
  }

  private static async completeTaskExecutor(ctx: GraphExecutionContext): Promise<any> {
    return {
      completed: true,
      taskId: 'task-1',
    };
  }

  // ============ LOGIC NODES ============

  private static async conditionExecutor(ctx: GraphExecutionContext): Promise<any> {
    return {
      result: true,
      branch: 'then',
    };
  }

  private static async loopExecutor(ctx: GraphExecutionContext): Promise<any> {
    return {
      iterations: 5,
      completed: true,
    };
  }

  private static async parallelExecutor(ctx: GraphExecutionContext): Promise<any> {
    return {
      branches: 3,
      executed: true,
    };
  }

  private static async mergeExecutor(ctx: GraphExecutionContext): Promise<any> {
    return {
      merged: true,
      items: 5,
    };
  }

  private static async codeExecutor(ctx: GraphExecutionContext): Promise<any> {
    return {
      executed: true,
      output: 'code execution result',
    };
  }

  private static async logExecutor(ctx: GraphExecutionContext): Promise<any> {
    return {
      logged: true,
      message: 'Log entry added',
    };
  }

  private static async delayExecutor(ctx: GraphExecutionContext): Promise<any> {
    return {
      delayed: true,
      duration: 5000,
    };
  }

  // ============ NAVIGATION NODES ============

  private static async goWorkspaceExecutor(ctx: GraphExecutionContext): Promise<any> {
    return {
      navigated: true,
      screen: 'workspace',
    };
  }

  private static async goTasksExecutor(ctx: GraphExecutionContext): Promise<any> {
    return {
      navigated: true,
      screen: 'tasks',
    };
  }

  // ============ OTHER NODES ============

  private static async askHumanExecutor(ctx: GraphExecutionContext): Promise<any> {
    return {
      waiting: true,
      for: 'human decision',
    };
  }

  private static async sendNotificationExecutor(ctx: GraphExecutionContext): Promise<any> {
    return {
      sent: true,
      channel: 'slack',
    };
  }
}
