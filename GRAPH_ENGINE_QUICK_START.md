# 🚀 Graph Engine - دليل البدء السريع

## 📋 ما هو Graph Engine؟

Graph Engine هو محرك تنفيذ متقدم لـ CodeForgeAI يسمح بـ:
- ✅ تنفيذ workflows معقدة بطريقة متسلسلة أو متوازية
- ✅ إدارة متقدمة للبيانات والمتغيرات
- ✅ تصحيح متقدم مع نقاط توقف
- ✅ مراقبة الأداء والتنفيذ الفعلي

---

## 🎯 البدء السريع

### 1️⃣ استيراد المكونات الأساسية

```typescript
import { GraphExecutionEngine } from '@/services/graph/GraphExecutionEngine';
import { GraphExecutionContext } from '@/services/graph/ExecutionContext';
import { NodeExecutors } from '@/services/graph/NodeExecutors';
import { GraphNode, GraphEdge } from '@/services/mockData';
```

### 2️⃣ إنشاء محرك التنفيذ

```typescript
const engine = new GraphExecutionEngine(
  'my-workflow',        // معرّف سير العمل
  'execution-1',        // معرّف التنفيذ
  {
    mode: 'sequential', // sequential | parallel | hybrid
    maxConcurrency: 5,
    retryAttempts: 3,
    enableDebugger: true,
  }
);

// تسجيل منفذات العقد
NodeExecutors.registerAll(engine);
```

### 3️⃣ تعريف الـ Nodes والـ Edges

```typescript
const nodes: GraphNode[] = [
  { id: 'node-1', type: 'trigger' },
  { id: 'node-2', type: 'ai_model', config: { prompt: 'Your prompt' } },
  { id: 'node-3', type: 'create_file', config: { path: '/output.txt' } },
];

const edges: GraphEdge[] = [
  { id: 'e1', from: 'node-1', to: 'node-2' },
  { id: 'e2', from: 'node-2', to: 'node-3' },
];
```

### 4️⃣ تنفيذ الـ Workflow

```typescript
const result = await engine.execute(nodes, edges);

if (result.success) {
  console.log('✅ تم التنفيذ بنجاح');
  console.log('📊 المقاييس:', result.metrics);
} else {
  console.error('❌ فشل التنفيذ:', result.error);
}
```

---

## 💡 الاستخدامات الشائعة

### استخدام 1: معالجة البيانات المتوازية

```typescript
const nodes: GraphNode[] = [
  { id: 'start', type: 'trigger' },
  // معالجات متوازية
  { id: 'task1', type: 'ai_model' },
  { id: 'task2', type: 'ai_model' },
  { id: 'task3', type: 'ai_model' },
  // دمج النتائج
  { id: 'merge', type: 'merge' },
  { id: 'end', type: 'log' },
];

const engine = new GraphExecutionEngine('parallel-job', 'exec-1', {
  mode: 'parallel',
  maxConcurrency: 3,
});
```

### استخدام 2: الوصول إلى المتغيرات والبيانات

```typescript
const context = engine.getContext();

// إضافة متغيرات عالمية
context.setGlobalVar('apiKey', 'secret');
context.setGlobalVar('userName', 'Ahmed');

// مخرجات العقد
context.setNodeOutput('node-1', { status: 'success' });

// الوصول إليها
const apiKey = context.getGlobalVar('apiKey');
const output = context.getNodeOutput('node-1');
```

### استخدام 3: استخدام التعبيرات الديناميكية

```typescript
const context = engine.getContext();

context.setGlobalVar('name', 'محمد');
context.setNodeOutput('node-1', { count: 42 });

// حل التعبيرات
const message = context.resolveExpression(
  'مرحباً ${globalVars.name}، النتيجة: ${node-1.output}'
);
// النتيجة: "مرحباً محمد، النتيجة: {"count":42}"
```

### استخدام 4: تثبيت البيانات للتصحيح

```typescript
const context = engine.getContext();

// تثبيت بيانات مهمة
context.pinData('node-1', 'input', { query: 'SELECT *' });
context.pinData('node-1', 'output', { rows: 100 });

// إضافة نقطة توقف
context.addBreakpoint('node-2');
```

### استخدام 5: معالجة السجلات والأخطاء

```typescript
const context = engine.getContext();

// الحصول على سجلات عقدة معينة
const nodeLogs = context.getLogs('node-1');

// الحصول على جميع السجلات
const allLogs = context.getLogs();

// معالجة الأخطاء
const failedLogs = allLogs.filter(log => log.status === 'failed');
```

---

## 🎨 استخدام الـ UI Components

### GraphExecutor - منفذ الـ Workflow

```typescript
import GraphExecutor from '@/components/graph/GraphExecutor';

<GraphExecutor
  nodes={nodes}
  edges={edges}
  onClose={() => navigation.goBack()}
/>
```

### DebuggerPanel - لوحة التصحيح

```typescript
import DebuggerPanel from '@/components/graph/DebuggerPanel';

<DebuggerPanel
  context={context}
  isRunning={isRunning}
  onResume={handleResume}
  onPause={handlePause}
  onStop={handleStop}
  onClose={handleClose}
  insets={insets}
/>
```

### MiniMap - الخريطة المصغرة

```typescript
import MiniMap from '@/components/graph/MiniMap';

<MiniMap
  nodes={nodes}
  onNodeSelect={handleNodeSelect}
  selectedNodeId={selectedId}
  containerSize={containerSize}
/>
```

---

## 🔧 إضافة منفذات مخصصة

تريد إضافة منفذ لعقدة مخصصة؟

```typescript
// إنشاء منفذ مخصص
engine.registerNodeExecutor('custom_node', async (ctx) => {
  // الوصول إلى السياق
  const userData = ctx.getGlobalVar('userData');
  
  // تنفيذ العملية
  const result = await doSomething(userData);
  
  // إعادة النتيجة
  return result;
});
```

---

## 📊 مراقبة الأداء

```typescript
const context = engine.getContext();

// الحصول على مقاييس الأداء
const metrics = context.getMetrics();

console.log({
  duration: metrics.duration,           // مللي ثانية
  nodeCount: metrics.nodeCount,         // عدد العقد المنفذة
  successCount: metrics.successCount,   // الناجحة
  failureCount: metrics.failureCount,   // الفاشلة
  logCount: metrics.logCount,           // السجلات
});
```

---

## ⚙️ أنماط التنفيذ (Execution Modes)

### Sequential (التسلسلي)
```typescript
{ mode: 'sequential' }
// تنفيذ عقدة تلو الأخرى
// مناسب للـ workflows التي تعتمد على بعضها
```

### Parallel (المتوازي)
```typescript
{ mode: 'parallel', maxConcurrency: 5 }
// تنفيذ عقد متعددة معاً
// مناسب لمعالجة بيانات مستقلة
```

### Hybrid (الهجين)
```typescript
{ mode: 'hybrid' }
// دمج بين التسلسلي والمتوازي
// يختار الوضع الأنسب تلقائياً
```

---

## 🐛 التصحيح والتطوير

### تفعيل المصحح (Debugger)

```typescript
const engine = new GraphExecutionEngine('...', '...', {
  enableDebugger: true,    // تفعيل المصحح
  enableProfiling: true,   // مراقبة الأداء
});
```

### إضافة نقاط توقف

```typescript
const context = engine.getContext();

// إضافة نقطة توقف عند عقدة معينة
context.addBreakpoint('node-2');

// عند التنفيذ، سيتوقف عند هذه العقدة
// يمكنك فحص السياق والمتغيرات
```

---

## 📈 الأمثلة العملية

تفحص ملف `services/graph/EXAMPLES.ts` للحصول على:
- مثال تنفيذ بسيط
- مثال تنفيذ متوازي
- مثال استخدام السياق
- مثال التعبيرات الديناميكية
- مثال معالجة الأخطاء
- مثال تثبيت البيانات
- مثال المراقبة الحية
- مثال سير عمل متقدم

---

## 🎓 الخطوات التالية

1. استكشف [GRAPH_ENGINE_REPORT.md](./GRAPH_ENGINE_REPORT.md) للتفاصيل الكاملة
2. جرب [EXAMPLES.ts](./services/graph/EXAMPLES.ts)
3. ادرس [GraphExecutor](./components/graph/GraphExecutor.tsx)

---

## 💬 الأسئلة الشائعة

**س: كيف أضيف عقدة جديدة؟**
ج: استخدم `engine.registerNodeExecutor('node-type', executor-function)`

**س: هل يمكن استخدام تعبيرات ديناميكية؟**
ج: نعم، استخدم `${globalVars.key}` و `${nodeId.output}`

**س: كيف أراقب التنفيذ الفعلي؟**
ج: استخدم `DebuggerPanel` أو اطلع على السجلات بـ `context.getLogs()`

**س: هل يمكن إعادة المحاولة التلقائية؟**
ج: نعم، مع `retryAttempts` و `retryDelay`

---

## 📚 المراجع

- [types.ts](./services/graph/types.ts) - جميع الواجهات
- [ExecutionContext.ts](./services/graph/ExecutionContext.ts) - إدارة السياق
- [GraphExecutionEngine.ts](./services/graph/GraphExecutionEngine.ts) - المحرك الأساسي
- [NodeExecutors.ts](./services/graph/NodeExecutors.ts) - المنفذات المدمجة

---

**آخر تحديث**: 2026-07-13  
**الإصدار**: 1.0.0  
**الحالة**: ✅ جاهز للاستخدام
