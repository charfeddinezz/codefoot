import React, { useState } from 'react';
import {
  View, Text, StyleSheet, Pressable, ScrollView, FlatList,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import { ContextValue } from '@/services/graph/types';

interface Props {
  nodeId: string;
  nodeLabel: string;
  status: string;
  input?: Record<string, any>;
  output?: ContextValue;
  duration?: number;
  error?: string;
  onClose: () => void;
}

export default function NodeExecutionViewer({
  nodeId,
  nodeLabel,
  status,
  input,
  output,
  duration,
  error,
  onClose,
}: Props) {
  const [activeTab, setActiveTab] = useState<'input' | 'output' | 'config'>('output');

  const statusColor = getStatusColor(status);
  const statusLabel = getStatusLabel(status);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          <View>
            <Text style={styles.nodeLabel}>{nodeLabel}</Text>
            <Text style={styles.nodeId}>{nodeId}</Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          {duration && (
            <View style={styles.durationBadge}>
              <MaterialCommunityIcons name="timer-outline" size={12} color={Colors.primary} />
              <Text style={styles.durationText}>{duration}ms</Text>
            </View>
          )}
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <MaterialCommunityIcons name="close" size={16} color={Colors.textMuted} />
          </Pressable>
        </View>
      </View>

      {/* Status bar */}
      <View style={[styles.statusBar, { backgroundColor: statusColor + '20' }]}>
        <Text style={[styles.statusLabel, { color: statusColor }]}>
          {statusLabel}
        </Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {(['input', 'output', 'config'] as const).map(tab => (
          <Pressable
            key={tab}
            onPress={() => setActiveTab(tab)}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
          >
            <Text style={[styles.tabLabel, activeTab === tab && styles.tabLabelActive]}>
              {tab === 'input' ? 'المدخلات' : tab === 'output' ? 'المخرجات' : 'الإعدادات'}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Content */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {activeTab === 'output' && (
          <View>
            {error ? (
              <View style={styles.errorContainer}>
                <MaterialCommunityIcons name="alert-circle" size={20} color={Colors.error} />
                <Text style={styles.errorTitle}>حدث خطأ</Text>
                <Text style={styles.errorMessage}>{error}</Text>
              </View>
            ) : output ? (
              <View>
                <View style={styles.outputSection}>
                  <Text style={styles.sectionTitle}>النتيجة</Text>
                  <View style={styles.codeBlock}>
                    <Text style={styles.codeText}>{formatOutput(output.value)}</Text>
                  </View>
                </View>
                <View style={styles.metaSection}>
                  <View style={styles.metaRow}>
                    <Text style={styles.metaLabel}>النوع:</Text>
                    <Text style={styles.metaValue}>{output.type}</Text>
                  </View>
                  <View style={styles.metaRow}>
                    <Text style={styles.metaLabel}>الوقت:</Text>
                    <Text style={styles.metaValue}>
                      {new Date(output.timestamp).toLocaleTimeString('ar-SA')}
                    </Text>
                  </View>
                </View>
              </View>
            ) : (
              <Text style={styles.emptyText}>لا توجد مخرجات بعد</Text>
            )}
          </View>
        )}

        {activeTab === 'input' && (
          <View>
            {input && Object.keys(input).length > 0 ? (
              <View style={styles.inputSection}>
                {Object.entries(input).map(([key, value]) => (
                  <View key={key} style={styles.inputItem}>
                    <Text style={styles.inputKey}>{key}</Text>
                    <View style={styles.codeBlock}>
                      <Text style={styles.codeText}>{formatOutput(value)}</Text>
                    </View>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={styles.emptyText}>لا توجد مدخلات</Text>
            )}
          </View>
        )}

        {activeTab === 'config' && (
          <View>
            <View style={styles.configSection}>
              <View style={styles.configItem}>
                <Text style={styles.configLabel}>معرّف العقدة</Text>
                <Text style={styles.configValue}>{nodeId}</Text>
              </View>
              <View style={styles.configItem}>
                <Text style={styles.configLabel}>الحالة</Text>
                <Text style={[styles.configValue, { color: statusColor }]}>{statusLabel}</Text>
              </View>
              {duration && (
                <View style={styles.configItem}>
                  <Text style={styles.configLabel}>المدة</Text>
                  <Text style={styles.configValue}>{duration}ms</Text>
                </View>
              )}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function formatOutput(value: any): string {
  if (typeof value === 'string') {
    return value;
  }
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function getStatusColor(status: string): string {
  switch (status) {
    case 'completed':
      return Colors.success;
    case 'running':
      return Colors.warning;
    case 'failed':
      return Colors.error;
    case 'pending':
      return Colors.textDim;
    case 'paused':
      return Colors.warning;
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
    flex: 1,
    backgroundColor: Colors.surface,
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
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  nodeLabel: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
  },
  nodeId: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  durationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    backgroundColor: Colors.primaryDim,
    borderRadius: Radius.md,
  },
  durationText: {
    fontSize: FontSize.xs,
    color: Colors.primary,
    fontWeight: '500',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusBar: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  statusLabel: {
    fontSize: FontSize.sm,
    fontWeight: '500',
  },
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  tab: {
    flex: 1,
    paddingVertical: Spacing.md,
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
  outputSection: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Spacing.md,
  },
  codeBlock: {
    backgroundColor: Colors.background,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
  },
  codeText: {
    fontSize: FontSize.xs,
    color: Colors.text,
    fontFamily: 'Courier New',
  },
  metaSection: {
    gap: Spacing.md,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.background,
    borderRadius: Radius.md,
  },
  metaLabel: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
  },
  metaValue: {
    fontSize: FontSize.sm,
    fontWeight: '500',
    color: Colors.primary,
  },
  errorContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.errorDim,
    borderRadius: Radius.md,
    gap: Spacing.md,
  },
  errorTitle: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.error,
  },
  errorMessage: {
    fontSize: FontSize.sm,
    color: Colors.error,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: FontSize.sm,
    color: Colors.textDim,
    textAlign: 'center',
    paddingVertical: Spacing.lg,
  },
  inputSection: {
    gap: Spacing.md,
  },
  inputItem: {
    marginBottom: Spacing.md,
  },
  inputKey: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Spacing.sm,
    fontFamily: 'Courier New',
  },
  configSection: {
    gap: Spacing.md,
  },
  configItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.background,
    borderRadius: Radius.md,
  },
  configLabel: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
  },
  configValue: {
    fontSize: FontSize.sm,
    fontWeight: '500',
    color: Colors.text,
    fontFamily: 'Courier New',
  },
});
