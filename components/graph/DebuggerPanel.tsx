import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, Pressable, ScrollView,
  ActivityIndicator, TextInput,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import { GraphExecutionContext } from '@/services/graph/ExecutionContext';
import { ExecutionLog, ContextValue } from '@/services/graph/types';

interface Props {
  context: GraphExecutionContext;
  isRunning: boolean;
  onResume: () => void;
  onPause: () => void;
  onStop: () => void;
  onClose: () => void;
  insets: { bottom: number };
}

type DebugTab = 'logs' | 'variables' | 'outputs' | 'profiling';

export default function DebuggerPanel({
  context,
  isRunning,
  onResume,
  onPause,
  onStop,
  onClose,
  insets,
}: Props) {
  const [activeTab, setActiveTab] = useState<DebugTab>('logs');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
  const [showPinnedOnly, setShowPinnedOnly] = useState(false);

  const executionContext = context.getContext();
  const logs = executionContext.logs;
  const globalVars = executionContext.globalVars;
  const nodeOutputs = executionContext.nodeOutputs;
  const pinnedData = executionContext.pinnedData;

  const metrics = context.getMetrics();
  const durationMs = metrics.duration;
  const durationSec = (durationMs / 1000).toFixed(2);

  // Filter logs based on search
  const filteredLogs = logs.filter(log =>
    log.nodeId.includes(searchQuery) ||
    log.message.includes(searchQuery) ||
    log.nodeType.includes(searchQuery)
  );

  const toggleNodeExpanded = (nodeId: string) => {
    setExpandedNodes(prev => {
      const next = new Set(prev);
      if (next.has(nodeId)) {
        next.delete(nodeId);
      } else {
        next.add(nodeId);
      }
      return next;
    });
  };

  const renderValue = (value: ContextValue) => {
    try {
      return JSON.stringify(value.value, null, 2);
    } catch {
      return String(value.value);
    }
  };

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.titleSection}>
          <MaterialCommunityIcons name="bug" size={18} color={Colors.primary} />
          <Text style={styles.title}>مُصحح</Text>
          <View style={[styles.badge, { backgroundColor: Colors.primary + '20' }]}>
            <Text style={[styles.badgeText, { color: Colors.primary }]}>
              {durationSec}s
            </Text>
          </View>
        </View>

        <View style={styles.controls}>
          {isRunning ? (
            <Pressable onPress={onPause} style={[styles.btn, { backgroundColor: Colors.warning + '20' }]}>
              <MaterialCommunityIcons name="pause" size={14} color={Colors.warning} />
            </Pressable>
          ) : (
            <Pressable onPress={onResume} style={[styles.btn, { backgroundColor: Colors.success + '20' }]}>
              <MaterialCommunityIcons name="play" size={14} color={Colors.success} />
            </Pressable>
          )}
          <Pressable onPress={onStop} style={[styles.btn, { backgroundColor: Colors.error + '20' }]}>
            <MaterialCommunityIcons name="stop" size={14} color={Colors.error} />
          </Pressable>
          <Pressable onPress={onClose} style={[styles.btn, { backgroundColor: Colors.textDim + '20' }]}>
            <MaterialCommunityIcons name="close" size={14} color={Colors.textMuted} />
          </Pressable>
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {(['logs', 'variables', 'outputs', 'profiling'] as DebugTab[]).map(tab => (
          <Pressable
            key={tab}
            onPress={() => setActiveTab(tab)}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
          >
            <Text style={[styles.tabLabel, activeTab === tab && styles.tabLabelActive]}>
              {tab === 'logs' ? 'سجل' : tab === 'variables' ? 'متغيرات' : tab === 'outputs' ? 'مخرجات' : 'أداء'}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Content */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {activeTab === 'logs' && (
          <View>
            {/* Search */}
            <View style={styles.searchBox}>
              <MaterialCommunityIcons name="magnify" size={16} color={Colors.textDim} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="ابحث في السجلات..."
                placeholderTextColor={Colors.textDim}
                style={styles.searchInput}
              />
            </View>

            {/* Logs */}
            <View style={styles.logsContainer}>
              {filteredLogs.length === 0 ? (
                <Text style={styles.emptyText}>لا توجد سجلات</Text>
              ) : (
                filteredLogs.map((log, index) => (
                  <View key={index} style={styles.logItem}>
                    <View style={styles.logHeader}>
                      <View style={[styles.statusBadge, { backgroundColor: getStatusColor(log.status) }]}>
                        <Text style={styles.statusText}>{getStatusLabel(log.status)}</Text>
                      </View>
                      <Text style={styles.logTime}>
                        {new Date(log.timestamp).toLocaleTimeString('ar-SA')}
                      </Text>
                    </View>

                    <Text style={styles.logMessage}>{log.message}</Text>
                    <Text style={styles.logNode}>{log.nodeId} • {log.nodeType}</Text>

                    {log.duration && (
                      <Text style={styles.logDuration}>⏱ {log.duration}ms</Text>
                    )}

                    {log.error && (
                      <View style={styles.errorBox}>
                        <Text style={styles.errorText}>{log.error}</Text>
                      </View>
                    )}
                  </View>
                ))
              )}
            </View>
          </View>
        )}

        {activeTab === 'variables' && (
          <View>
            <View style={styles.variablesContainer}>
              <Text style={styles.sectionTitle}>المتغيرات العالمية ({Object.keys(globalVars).length})</Text>
              {Object.keys(globalVars).length === 0 ? (
                <Text style={styles.emptyText}>لا توجد متغيرات</Text>
              ) : (
                Object.entries(globalVars).map(([key, cv]) => (
                  <View key={key} style={styles.varItem}>
                    <Pressable
                      onPress={() => toggleNodeExpanded(key)}
                      style={styles.varHeader}
                    >
                      <MaterialCommunityIcons
                        name={expandedNodes.has(key) ? 'chevron-down' : 'chevron-right'}
                        size={16}
                        color={Colors.primary}
                      />
                      <Text style={styles.varName}>{key}</Text>
                      <Text style={styles.varType}>{cv.type}</Text>
                    </Pressable>
                    {expandedNodes.has(key) && (
                      <View style={styles.varValue}>
                        <Text style={styles.varValueText}>{renderValue(cv)}</Text>
                      </View>
                    )}
                  </View>
                ))
              )}
            </View>
          </View>
        )}

        {activeTab === 'outputs' && (
          <View>
            <View style={styles.outputsContainer}>
              <Text style={styles.sectionTitle}>مخرجات العقد ({Object.keys(nodeOutputs).length})</Text>
              {Object.keys(nodeOutputs).length === 0 ? (
                <Text style={styles.emptyText}>لا توجد مخرجات</Text>
              ) : (
                Object.entries(nodeOutputs).map(([nodeId, cv]) => (
                  <View key={nodeId} style={styles.outputItem}>
                    <Pressable
                      onPress={() => toggleNodeExpanded(nodeId)}
                      style={styles.outputHeader}
                    >
                      <MaterialCommunityIcons
                        name={expandedNodes.has(nodeId) ? 'chevron-down' : 'chevron-right'}
                        size={16}
                        color={Colors.primary}
                      />
                      <Text style={styles.outputId}>{nodeId}</Text>
                    </Pressable>
                    {expandedNodes.has(nodeId) && (
                      <View style={styles.outputValue}>
                        <Text style={styles.outputValueText}>{renderValue(cv)}</Text>
                      </View>
                    )}
                  </View>
                ))
              )}
            </View>
          </View>
        )}

        {activeTab === 'profiling' && (
          <View style={styles.profilingContainer}>
            <View style={styles.metricRow}>
              <Text style={styles.metricLabel}>المدة الإجمالية:</Text>
              <Text style={styles.metricValue}>{durationSec}s</Text>
            </View>
            <View style={styles.metricRow}>
              <Text style={styles.metricLabel}>عدد العقد:</Text>
              <Text style={styles.metricValue}>{metrics.nodeCount}</Text>
            </View>
            <View style={styles.metricRow}>
              <Text style={styles.metricLabel}>مكتملة:</Text>
              <Text style={[styles.metricValue, { color: Colors.success }]}>
                {metrics.successCount}
              </Text>
            </View>
            <View style={styles.metricRow}>
              <Text style={styles.metricLabel}>فشلت:</Text>
              <Text style={[styles.metricValue, { color: Colors.error }]}>
                {metrics.failureCount}
              </Text>
            </View>
            <View style={styles.metricRow}>
              <Text style={styles.metricLabel}>إجمالي السجلات:</Text>
              <Text style={styles.metricValue}>{metrics.logCount}</Text>
            </View>

            {/* Performance timeline */}
            <View style={styles.timelineSection}>
              <Text style={styles.sectionTitle}>خط الزمن</Text>
              {filteredLogs.slice(0, 10).map((log, i) => (
                <View key={i} style={styles.timelineItem}>
                  <Text style={styles.timelineTime}>
                    +{(log.timestamp - logs[0].timestamp).toFixed(0)}ms
                  </Text>
                  <View
                    style={[
                      styles.timelineBar,
                      { backgroundColor: getStatusColor(log.status) },
                    ]}
                  />
                  <Text style={styles.timelineLabel}>{log.nodeId}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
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
    case 'paused':
      return Colors.textDim;
    default:
      return Colors.textMuted;
  }
}

function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    pending: 'معلق',
    running: 'يعمل',
    completed: 'مكتمل',
    failed: 'فشل',
    skipped: 'تم تخطيه',
    paused: 'متوقف',
  };
  return labels[status] || status;
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    maxHeight: '50%',
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  titleSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  title: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
  },
  badge: {
    paddingHorizontal: Spacing.xs,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  badgeText: {
    fontSize: FontSize.xs,
    fontWeight: '500',
  },
  controls: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  btn: {
    width: 32,
    height: 32,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  tab: {
    flex: 1,
    paddingVertical: Spacing.sm,
    alignItems: 'center',
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: Colors.primary,
  },
  tabLabel: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
  },
  tabLabelActive: {
    color: Colors.primary,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: Spacing.md,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.sm,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  searchInput: {
    flex: 1,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.xs,
    fontSize: FontSize.sm,
    color: Colors.text,
    fontFamily: 'Arabic Font',
  },
  logsContainer: {
    gap: Spacing.md,
  },
  logItem: {
    backgroundColor: Colors.background,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
    marginBottom: Spacing.sm,
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  statusBadge: {
    paddingHorizontal: Spacing.xs,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  statusText: {
    fontSize: FontSize.xs,
    fontWeight: '500',
    color: '#fff',
  },
  logTime: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
  },
  logMessage: {
    fontSize: FontSize.sm,
    color: Colors.text,
    marginBottom: Spacing.xs,
  },
  logNode: {
    fontSize: FontSize.xs,
    color: Colors.textDim,
  },
  logDuration: {
    fontSize: FontSize.xs,
    color: Colors.primary,
    marginTop: Spacing.xs,
  },
  errorBox: {
    backgroundColor: Colors.errorDim,
    borderRadius: Radius.sm,
    padding: Spacing.xs,
    marginTop: Spacing.xs,
  },
  errorText: {
    fontSize: FontSize.xs,
    color: Colors.error,
  },
  emptyText: {
    fontSize: FontSize.sm,
    color: Colors.textDim,
    textAlign: 'center',
    paddingVertical: Spacing.lg,
  },
  variablesContainer: {
    gap: Spacing.md,
  },
  varItem: {
    backgroundColor: Colors.background,
    borderRadius: Radius.md,
    overflow: 'hidden',
    marginBottom: Spacing.sm,
  },
  varHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    gap: Spacing.xs,
  },
  varName: {
    flex: 1,
    fontSize: FontSize.sm,
    fontWeight: '500',
    color: Colors.text,
    fontFamily: 'Courier New',
  },
  varType: {
    fontSize: FontSize.xs,
    color: Colors.primary,
    backgroundColor: Colors.primaryDim,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  varValue: {
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  varValueText: {
    fontSize: FontSize.xs,
    color: Colors.text,
    fontFamily: 'Courier New',
  },
  outputsContainer: {
    gap: Spacing.md,
  },
  outputItem: {
    backgroundColor: Colors.background,
    borderRadius: Radius.md,
    overflow: 'hidden',
    marginBottom: Spacing.sm,
  },
  outputHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    gap: Spacing.xs,
  },
  outputId: {
    flex: 1,
    fontSize: FontSize.sm,
    fontWeight: '500',
    color: Colors.text,
    fontFamily: 'Courier New',
  },
  outputValue: {
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  outputValueText: {
    fontSize: FontSize.xs,
    color: Colors.text,
    fontFamily: 'Courier New',
  },
  profilingContainer: {
    gap: Spacing.md,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    backgroundColor: Colors.background,
    borderRadius: Radius.md,
    marginBottom: Spacing.sm,
  },
  metricLabel: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
  },
  metricValue: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.primary,
  },
  sectionTitle: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Spacing.md,
  },
  timelineSection: {
    gap: Spacing.md,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  timelineTime: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    width: 50,
  },
  timelineBar: {
    width: 4,
    height: 20,
    borderRadius: Radius.sm,
  },
  timelineLabel: {
    fontSize: FontSize.xs,
    color: Colors.text,
    fontFamily: 'Courier New',
  },
});
