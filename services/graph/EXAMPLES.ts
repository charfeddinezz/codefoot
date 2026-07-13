/**
 * مثال عملي شامل: استخدام محرك الـ Graph المتقدم
 * 
 * يوضح هذا المثال:
 * 1. إنشاء محرك تنفيذ
 * 2. تسجيل منفذات العقد
 * 3. تنفيذ workflow
 * 4. الوصول إلى السياق والبيانات
 * 5. معالجة الأخطاء
 */

import { GraphExecutionEngine } from '@/services/graph/GraphExecutionEngine';
import { GraphExecutionContext } from '@/services/graph/ExecutionContext';
import { NodeExecutors } from '@/services/graph/NodeExecutors';
import { GraphNode, GraphEdge } from '@/services/mockData';

// ============================================
// مثال 1: تنفيذ بسيط
// ============================================

export async function basicExample() {
  console.log('=== مثال 1: تنفيذ بسيط ===');

  const nodes: GraphNode[] = [
    { id: 'node-1', type: 'trigger' },
    { id: 'node-2', type: 'ai_model', config: { prompt: 'Hello, write a poem' } },
    { id: 'node-3', type: 'log' },
  ];

  const edges: GraphEdge[] = [
    { id: 'edge-1', from: 'node-1', to: 'node-2' },
    { id: 'edge-2', from: 'node-2', to: 'node-3' },
  ];

  const engine = new GraphExecutionEngine(
    'workflow-basic',
    'execution-basic',
    {
      mode: 'sequential',
      maxConcurrency: 1,
      retryAttempts: 2,
      enableDebugger: true,
    }
  );

  NodeExecutors.registerAll(engine);

  const result = await engine.execute(nodes, edges);

  console.log('✅ تنفيذ مكتمل:', result.success);
  console.log('📊 المقاييس:', result.metrics);
}

// ============================================
// مثال 2: تنفيذ متوازي
// ============================================

export async function parallelExample() {
  console.log('=== مثال 2: تنفيذ متوازي ===');

  const nodes: GraphNode[] = [
    { id: 'trigger', type: 'trigger' },
    // معالجات متوازية
    { id: 'processor-1', type: 'ai_model', config: { prompt: 'Task 1' } },
    { id: 'processor-2', type: 'ai_model', config: { prompt: 'Task 2' } },
    { id: 'processor-3', type: 'ai_model', config: { prompt: 'Task 3' } },
    // دمج النتائج
    { id: 'merge', type: 'merge' },
    { id: 'end', type: 'log' },
  ];

  const edges: GraphEdge[] = [
    // من الـ trigger إلى كل processor
    { id: 'e1', from: 'trigger', to: 'processor-1' },
    { id: 'e2', from: 'trigger', to: 'processor-2' },
    { id: 'e3', from: 'trigger', to: 'processor-3' },
    // إلى merge
    { id: 'e4', from: 'processor-1', to: 'merge' },
    { id: 'e5', from: 'processor-2', to: 'merge' },
    { id: 'e6', from: 'processor-3', to: 'merge' },
    // إلى النهاية
    { id: 'e7', from: 'merge', to: 'end' },
  ];

  const engine = new GraphExecutionEngine(
    'workflow-parallel',
    'execution-parallel',
    {
      mode: 'parallel',
      maxConcurrency: 3,
      retryAttempts: 1,
    }
  );

  NodeExecutors.registerAll(engine);
  const result = await engine.execute(nodes, edges);

  console.log('✅ تنفيذ متوازي مكتمل');
  console.log('📊 المقاييس:', result.metrics);
}

// ============================================
// مثال 3: استخدام السياق والمتغيرات
// ============================================

export async function contextExample() {
  console.log('=== مثال 3: استخدام السياق والمتغيرات ===');

  const engine = new GraphExecutionEngine(
    'workflow-context',
    'execution-context'
  );

  const context = engine.getContext();

  // تعيين متغيرات عالمية
  context.setGlobalVar('userName', 'أحمد');
  context.setGlobalVar('apiKey', 'secret-key-123');
  context.setGlobalVar('config', {
    retries: 3,
    timeout: 5000,
  });

  // الحصول على المتغيرات
  console.log('👤 المستخدم:', context.getGlobalVar('userName'));
  console.log('🔑 الإعدادات:', context.getGlobalVar('config'));

  // محاكاة تنفيذ عقد
  context.addLog('node-1', 'ai_model', 'completed', 'تم معالجة الطلب', {
    tokens: 150,
  }, 1200);

  context.addLog('node-2', 'log', 'completed', 'تم تسجيل النتيجة', {}, 50);

  // الوصول إلى السجلات
  const logs = context.getLogs();
  console.log('📋 السجلات:', logs.length, 'سجل');

  // المقاييس
  const metrics = context.getMetrics();
  console.log('⏱️ المدة:', metrics.duration, 'مللي ثانية');
}

// ============================================
// مثال 4: التعبيرات الديناميكية
// ============================================

export function expressionExample() {
  console.log('=== مثال 4: التعبيرات الديناميكية ===');

  const engine = new GraphExecutionEngine(
    'workflow-expr',
    'execution-expr'
  );

  const context = engine.getContext();

  // إنشاء بيانات
  context.setGlobalVar('name', 'محمد');
  context.setGlobalVar('age', 25);
  context.setNodeOutput('node-1', {
    title: 'تقرير البيانات',
    count: 100,
  });

  // استخدام التعبيرات
  const expr1 = context.resolveExpression(
    'مرحباً ${globalVars.name}، عمرك ${globalVars.age} سنة'
  );
  console.log('📝 النص المحل:', expr1);

  const expr2 = context.resolveExpression(
    'النتيجة: ${node-1.output}'
  );
  console.log('📊 البيانات المحلة:', expr2);
}

// ============================================
// مثال 5: معالجة الأخطاء والـRetry
// ============================================

export async function errorHandlingExample() {
  console.log('=== مثال 5: معالجة الأخطاء ===');

  const engine = new GraphExecutionEngine(
    'workflow-errors',
    'execution-errors',
    {
      retryAttempts: 3,
      retryDelay: 500,
    }
  );

  // تسجيل منفذ مخصص يفشل ثم ينجح
  let attempts = 0;
  engine.registerNodeExecutor('unreliable', async (ctx) => {
    attempts++;
    console.log(`محاولة ${attempts}`);
    
    if (attempts < 2) {
      throw new Error('محاكاة فشل مؤقت');
    }
    
    return { success: true, message: 'نجح بعد إعادة المحاولة' };
  });

  const nodes: GraphNode[] = [
    { id: 'node-1', type: 'web_scraper' },
  ];

  const result = await engine.execute(nodes, []);
  console.log('✅ النتيجة النهائية:', result.success);
}

// ============================================
// مثال 6: تثبيت البيانات للتصحيح
// ============================================

export function debuggingExample() {
  console.log('=== مثال 6: تثبيت البيانات للتصحيح ===');

  const engine = new GraphExecutionEngine(
    'workflow-debug',
    'execution-debug'
  );

  const context = engine.getContext();

  // محاكاة تنفيذ عقد
  context.setNodeOutput('node-1', {
    data: [1, 2, 3, 4, 5],
    status: 'processed',
  });

  // تثبيت بيانات مهمة للفحص
  context.pinData('node-1', 'input', {
    query: 'SELECT * FROM users',
  });

  context.pinData('node-1', 'output', {
    rows: 100,
    duration: 234,
  });

  // الوصول إلى البيانات المثبتة
  const pinnedData = context.getPinnedData();
  console.log('📍 البيانات المثبتة:', Object.keys(pinnedData).length, 'عنصر');

  // إضافة نقطة توقف
  context.addBreakpoint('node-1');
  console.log('🔴 نقطة توقف عند node-1');
}

// ============================================
// مثال 7: مراقبة التنفيذ الحي
// ============================================

export async function monitoringExample() {
  console.log('=== مثال 7: مراقبة التنفيذ الحي ===');

  const engine = new GraphExecutionEngine(
    'workflow-monitor',
    'execution-monitor',
    {
      enableProfiling: true,
    }
  );

  const context = engine.getContext();
  const nodes: GraphNode[] = [
    { id: 'node-1', type: 'ai_model' },
    { id: 'node-2', type: 'ai_model' },
    { id: 'node-3', type: 'log' },
  ];

  NodeExecutors.registerAll(engine);

  // محاكاة التنفيذ مع مراقبة
  const monitoringInterval = setInterval(() => {
    const ctx = context.getContext();
    console.log(
      `⏱️ الحالة: ${ctx.status} | العقد المكتملة: ${ctx.logs.filter(l => l.status === 'completed').length}`
    );
  }, 500);

  const result = await engine.execute(nodes, []);

  clearInterval(monitoringInterval);

  console.log('📊 الملخص النهائي:');
  console.log('✅ النجاح:', result.success);
  console.log('⏱️ المدة:', result.metrics.duration, 'ms');
  console.log('📈 الإحصائيات:', result.metrics);
}

// ============================================
// مثال 8: سير عمل معقد (Workflow متقدم)
// ============================================

export async function advancedWorkflowExample() {
  console.log('=== مثال 8: سير عمل معقد ===');

  const nodes: GraphNode[] = [
    // البداية
    { id: 'start', type: 'trigger' },
    
    // معالجة البيانات
    { id: 'fetch-data', type: 'db_query', config: { query: 'SELECT users' } },
    
    // فرع: معالجة متوازية
    { id: 'process-1', type: 'ai_model', config: { prompt: 'Analyze' } },
    { id: 'process-2', type: 'ai_model', config: { prompt: 'Summarize' } },
    
    // دمج النتائج
    { id: 'merge', type: 'merge' },
    
    // فرع شرطي
    { id: 'check', type: 'condition' },
    
    // فرع النجاح
    { id: 'save', type: 'create_file' },
    { id: 'notify-success', type: 'send_notification' },
    
    // فرع الفشل
    { id: 'notify-error', type: 'send_notification' },
    
    // النهاية
    { id: 'end', type: 'log' },
  ];

  const edges: GraphEdge[] = [
    { id: 'e1', from: 'start', to: 'fetch-data' },
    { id: 'e2', from: 'fetch-data', to: 'process-1' },
    { id: 'e3', from: 'fetch-data', to: 'process-2' },
    { id: 'e4', from: 'process-1', to: 'merge' },
    { id: 'e5', from: 'process-2', to: 'merge' },
    { id: 'e6', from: 'merge', to: 'check' },
    // فرع النجاح
    { id: 'e7', from: 'check', to: 'save', label: 'success' },
    { id: 'e8', from: 'save', to: 'notify-success' },
    { id: 'e9', from: 'notify-success', to: 'end' },
    // فرع الفشل
    { id: 'e10', from: 'check', to: 'notify-error', label: 'failure' },
    { id: 'e11', from: 'notify-error', to: 'end' },
  ];

  const engine = new GraphExecutionEngine(
    'advanced-workflow',
    'execution-advanced',
    {
      mode: 'parallel',
      maxConcurrency: 3,
      retryAttempts: 2,
    }
  );

  NodeExecutors.registerAll(engine);

  const result = await engine.execute(nodes, edges);
  console.log('✅ سير العمل المتقدم مكتمل');
  console.log('📊 النتائج:', result);
}

// ============================================
// تشغيل جميع الأمثلة
// ============================================

export async function runAllExamples() {
  console.log('\n🚀 تشغيل جميع الأمثلة العملية\n');

  try {
    await basicExample();
    console.log('\n---\n');

    await parallelExample();
    console.log('\n---\n');

    await contextExample();
    console.log('\n---\n');

    expressionExample();
    console.log('\n---\n');

    await errorHandlingExample();
    console.log('\n---\n');

    debuggingExample();
    console.log('\n---\n');

    await monitoringExample();
    console.log('\n---\n');

    await advancedWorkflowExample();
    console.log('\n✅ انتهت جميع الأمثلة بنجاح!');
  } catch (error) {
    console.error('❌ خطأ أثناء تشغيل الأمثلة:', error);
  }
}
