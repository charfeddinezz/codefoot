import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, Pressable, ScrollView,
  ActivityIndicator, Modal, SafeAreaView,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import { GraphNode, GraphEdge, NODE_DEFINITIONS } from '@/services/mockData';
import { GraphExecutionEngine } from '@/services/graph/GraphExecutionEngine';
import { GraphExecutionContext } from '@/services/graph/ExecutionContext';
import { NodeExecutors } from '@/services/graph/NodeExecutors';
import DebuggerPanel from './DebuggerPanel';
import NodeExecutionViewer from './NodeExecutionViewer';

interface Props {
  nodes: GraphNode[];
  edges: GraphEdge[];
  onClose: () => void;
}

type ExecutionMode = 'sequential' | 'parallel' | 'hybrid';

export default function GraphExecutor({ nodes, edges, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const [isRunning, setIsRunning] = useState(false);
  const [status, setStatus] = useState<'idle' | 'running' | 'paused' | 'completed' | 'failed'>('idle');
  const [progress, setProgress] = useState(0);
  const [executionMode, setExecutionMode] = useState<ExecutionMode>('sequential');
  const [showDebugger, setShowDebugger] = useState(true);
  const [selectedNodeExecution, setSelectedNodeExecution] = useState<string | null>(null);
  
  const engineRef = useRef<GraphExecutionEngine | null>(null);
  const contextRef = useRef<GraphExecutionContext | null>(null);

  useEffect(() => {
    // Initialize execution engine
    const workflowId = `workflow-${Date.now()}`;
    const executionId = `execution-${Date.now()}`;
    
    engineRef.current = new GraphExecutionEngine(workflowId, executionId, {
      mode: executionMode,
      maxConcurrency: 5,
      retryAttempts: 2,
      retryDelay: 500,
      timeout: 30000,
      enableDebugger: true,
      enableProfiling: true,
    });

    contextRef.current = engineRef.current.getContext();
    
    // Register all node executors
    NodeExecutors.registerAll(engineRef.current);
  }, []);

  const handleExecute = async () => {
    if (!engineRef.current || !contextRef.current) return;
    
    try {
      setIsRunning(true);
      setStatus('running');
      setProgress(0);

      const result = await engineRef.current.execute(nodes, edges);

      if (result.success) {
        setStatus('completed');
      } else {
        setStatus('failed');
      }

      setProgress(100);
    } catch (error) {
      setStatus('failed');
      console.error('Execution error:', error);
    } finally {
      setIsRunning(false);
    }
  };

  const handlePause = () => {
    if (engineRef.current) {
      engineRef.current.pause();
      setStatus('paused');
    }
  };

  const handleResume = () => {
    if (engineRef.current) {
      engineRef.current.resume();
      setStatus('running');
    }
  };

  const handleStop = () => {
    if (engineRef.current) {
      engineRef.current.cancel();
      setStatus('idle');
    }
  };

  const context = contextRef.current?.getContext();
  const logs = context?.logs || [];
  const nodeOutputs = context?.nodeOutputs || {};

  // Calculate progress
  const totalNodes = nodes.length;
  const completedNodes = logs.filter(l => l.status === 'completed').length;
  const progressPercent = totalNodes > 0 ? (completedNodes / totalNodes) * 100 : 0;

  useEffect(() => {
    setProgress(progressPercent);
  }, [progressPercent]);

  return (
    <SafeAreaView style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.titleSection}>
          <MaterialCommunityIcons name="play-circle" size={20} color={Colors.primary} />
          <Text style={styles.title}>منفذ الـ Graph</Text>
        </View>
        <Pressable onPress={onClose} style={styles.closeBtn}>
          <MaterialCommunityIcons name="close" size={20} color={Colors.textMuted} />
        </Pressable>
      </View>

      {/* Controls */}
      <View style={styles.controls}>
        <View style={styles.modeSelector}>
          <Text style={styles.modeLabel}>الوضع:</Text>
          {(['sequential', 'parallel', 'hybrid'] as ExecutionMode[]).map(mode => (
            <Pressable
              key={mode}
              onPress={() => setExecutionMode(mode)}
              style={[
                styles.modeBtn,
                executionMode === mode && styles.modeBtnActive,
              ]}
              disabled={isRunning}
            >
              <Text style={[
                styles.modeBtnLabel,
                executionMode === mode && styles.modeBtnLabelActive,
              ]}>
                {mode === 'sequential' ? 'تسلسلي' : mode === 'parallel' ? 'متوازي' : 'هجين'}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.actionButtons}>
          {!isRunning ? (
            <Pressable
              onPress={handleExecute}
              style={[styles.btn, styles.executeBtn]}
            >
              <MaterialCommunityIcons name="play" size={16} color="#fff" />
              <Text style={styles.btnText}>تنفيذ</Text>
            </Pressable>
          ) : (
            <>
              <Pressable
                onPress={handlePause}
                style={[styles.btn, styles.pauseBtn]}
              >
                <MaterialCommunityIcons name="pause" size={16} color="#fff" />
                <Text style={styles.btnText}>إيقاف</Text>
              </Pressable>
              <Pressable
                onPress={handleResume}
                style={[styles.btn, styles.resumeBtn]}
              >
                <MaterialCommunityIcons name="play" size={16} color="#fff" />
                <Text style={styles.btnText}>استئناف</Text>
              </Pressable>
              <Pressable
                onPress={handleStop}
                style={[styles.btn, styles.stopBtn]}
              >
                <MaterialCommunityIcons name="stop" size={16} color="#fff" />
                <Text style={styles.btnText}>إيقاف كامل</Text>
              </Pressable>
            </>
          )}
        </View>
      </View>

      {/* Progress Bar */}
      <View style={styles.progressSection}>
        <View style={styles.progressHeader}>
          <Text style={styles.progressLabel}>التقدم</Text>
          <Text style={styles.progressPercent}>{Math.round(progress)}%</Text>
        </View>
        <View style={[styles.progressBar, { backgroundColor: Colors.border }]}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${progress}%`,
                backgroundColor: status === 'failed' ? Colors.error :
                  status === 'completed' ? Colors.success : Colors.primary,
              },
            ]}
          />
        </View>
        <View style={styles.stats}>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>مكتملة</Text>
            <Text style={[styles.statValue, { color: Colors.success }]}>
              {completedNodes}/{totalNodes}
            </Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>الحالة</Text>
            <Text style={[styles.statValue, { color: getStatusColor(status) }]}>
              {getStatusLabel(status)}
            </Text>
          </View>
        </View>
      </View>

      {/* Node Execution List */}
      <ScrollView style={styles.executions} showsVerticalScrollIndicator={false}>
        {logs.length === 0 ? (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="information" size={32} color={Colors.textDim} />
            <Text style={styles.emptyText}>لم يتم تنفيذ أي عقدة بعد</Text>
          </View>
        ) : (
          logs.map((log, index) => (
            <Pressable
              key={index}
              onPress={() => setSelectedNodeExecution(log.nodeId)}
              style={[
                styles.executionItem,
                selectedNodeExecution === log.nodeId && styles.executionItemActive,
              ]}
            >
              <View style={[styles.statusIndicator, { backgroundColor: getStatusColor(log.status) }]} />
              <View style={styles.executionInfo}>
                <Text style={styles.executionNodeType}>{log.nodeType}</Text>
                <Text style={styles.executionNodeId}>{log.nodeId}</Text>
                <Text style={styles.executionMessage}>{log.message}</Text>
              </View>
              {log.duration && (
                <Text style={styles.executionDuration}>{log.duration}ms</Text>
              )}
              <MaterialCommunityIcons name="chevron-right" size={16} color={Colors.textMuted} />
            </Pressable>
          ))
        )}
      </ScrollView>

      {/* Node Execution Viewer Modal */}
      {selectedNodeExecution && context && (
        <Modal
          visible={true}
          transparent
          animationType="slide"
          onRequestClose={() => setSelectedNodeExecution(null)}
        >
          <SafeAreaView style={styles.modal}>
            {(() => {
              const log = logs.find(l => l.nodeId === selectedNodeExecution);
              const output = nodeOutputs[selectedNodeExecution];
              if (!log) return null;

              const nodeDef = NODE_DEFINITIONS.find(d => d.type === log.nodeType);
              return (
                <NodeExecutionViewer
                  nodeId={selectedNodeExecution}
                  nodeLabel={nodeDef?.label || log.nodeType}
                  status={log.status}
                  output={output}
                  duration={log.duration}
                  error={log.error}
                  onClose={() => setSelectedNodeExecution(null)}
                />
              );
            })()}
          </SafeAreaView>
        </Modal>
      )}

      {/* Debugger Panel */}
      {showDebugger && contextRef.current && (
        <View style={styles.debuggerContainer}>
          <DebuggerPanel
            context={contextRef.current}
            isRunning={isRunning}
            onResume={handleResume}
            onPause={handlePause}
            onStop={handleStop}
            onClose={() => setShowDebugger(false)}
            insets={insets}
          />
        </View>
      )}

      {/* Toggle Debugger */}
      {!showDebugger && (
        <Pressable
          onPress={() => setShowDebugger(true)}
          style={styles.toggleDebuggerBtn}
        >
          <MaterialCommunityIcons name="bug" size={16} color={Colors.primary} />
        </Pressable>
      )}
    </SafeAreaView>
  );
}

function getStatusColor(status: string): string {
  switch (status) {
    case 'completed':
      return Colors.success;
    case 'running':
      return Colors.warning;
    case 'failed':
      return Colors.error;
    default:
      return Colors.textMuted;
  }
}

function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    idle: 'جاهز',
    running: 'يعمل',
    paused: 'متوقف',
    completed: 'مكتمل',
    failed: 'فشل',
  };
  return labels[status] || status;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  titleSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  title: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.text,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  controls: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  modeSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  modeLabel: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    minWidth: 50,
  },
  modeBtn: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modeBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  modeBtnLabel: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
  },
  modeBtnLabelActive: {
    color: '#fff',
    fontWeight: '600',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  btn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
  },
  executeBtn: {
    backgroundColor: Colors.success,
  },
  pauseBtn: {
    backgroundColor: Colors.warning,
  },
  resumeBtn: {
    backgroundColor: Colors.success,
  },
  stopBtn: {
    backgroundColor: Colors.error,
  },
  btnText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: '#fff',
  },
  progressSection: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.surface,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  progressLabel: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
  },
  progressPercent: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.primary,
  },
  progressBar: {
    height: 6,
    borderRadius: Radius.sm,
    overflow: 'hidden',
    marginBottom: Spacing.md,
  },
  progressFill: {
    height: '100%',
    borderRadius: Radius.sm,
  },
  stats: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
  },
  statValue: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.primary,
  },
  executions: {
    flex: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
  },
  executionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    marginBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  executionItemActive: {
    backgroundColor: Colors.primary + '20',
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  executionInfo: {
    flex: 1,
  },
  executionNodeType: {
    fontSize: FontSize.xs,
    color: Colors.primary,
    fontWeight: '600',
    marginBottom: 2,
  },
  executionNodeId: {
    fontSize: FontSize.sm,
    color: Colors.text,
    fontWeight: '500',
    marginBottom: 2,
  },
  executionMessage: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
  },
  executionDuration: {
    fontSize: FontSize.xs,
    color: Colors.textDim,
    marginRight: Spacing.sm,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.lg,
    gap: Spacing.md,
  },
  emptyText: {
    fontSize: FontSize.sm,
    color: Colors.textDim,
  },
  modal: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  debuggerContainer: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    maxHeight: '50%',
  },
  toggleDebuggerBtn: {
    position: 'absolute',
    bottom: Spacing.md,
    right: Spacing.md,
    width: 50,
    height: 50,
    borderRadius: Radius.lg,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
  },
});
