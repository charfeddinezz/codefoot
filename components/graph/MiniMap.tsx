import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Pressable, Dimensions } from 'react-native';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { GraphNode } from '@/services/mockData';

interface Props {
  nodes: GraphNode[];
  onNodeSelect: (nodeId: string) => void;
  selectedNodeId?: string;
  containerSize: { width: number; height: number };
}

const MINI_MAP_WIDTH = 150;
const MINI_MAP_HEIGHT = 120;

export default function MiniMap({
  nodes,
  onNodeSelect,
  selectedNodeId,
  containerSize,
}: Props) {
  const canvasRef = useRef<View>(null);

  // Calculate mini map bounds
  const calculateBounds = () => {
    if (nodes.length === 0) {
      return { minX: 0, minY: 0, maxX: 100, maxY: 100 };
    }

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

    nodes.forEach(node => {
      const x = node.x || 0;
      const y = node.y || 0;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    });

    // Add padding
    const padding = 50;
    minX -= padding;
    minY -= padding;
    maxX += padding;
    maxY += padding;

    return { minX, minY, maxX, maxY };
  };

  const bounds = calculateBounds();
  const boundsWidth = bounds.maxX - bounds.minX;
  const boundsHeight = bounds.maxY - bounds.minY;

  // Scale factors for mapping canvas coordinates to mini map
  const scaleX = MINI_MAP_WIDTH / (boundsWidth || 100);
  const scaleY = MINI_MAP_HEIGHT / (boundsHeight || 100);

  const worldToMini = (x: number, y: number) => {
    return {
      x: (x - bounds.minX) * scaleX,
      y: (y - bounds.minY) * scaleY,
    };
  };

  const miniToWorld = (x: number, y: number) => {
    return {
      x: x / scaleX + bounds.minX,
      y: y / scaleY + bounds.minY,
    };
  };

  // Render viewport indicator
  const getViewportRect = () => {
    const centerX = containerSize.width / 2;
    const centerY = containerSize.height / 2;
    const scale = 0.5;

    const left = centerX - (containerSize.width * scale) / 2;
    const top = centerY - (containerSize.height * scale) / 2;
    const width = containerSize.width * scale;
    const height = containerSize.height * scale;

    return {
      left: (left - bounds.minX) * scaleX,
      top: (top - bounds.minY) * scaleY,
      width: width * scaleX,
      height: height * scaleY,
    };
  };

  const viewport = getViewportRect();

  return (
    <View style={styles.container}>
      <View
        ref={canvasRef}
        style={[
          styles.canvas,
          {
            width: MINI_MAP_WIDTH,
            height: MINI_MAP_HEIGHT,
          },
        ]}
      >
        {/* Background grid */}
        <View style={styles.grid} />

        {/* Nodes */}
        {nodes.map(node => {
          const pos = worldToMini(node.x || 0, node.y || 0);
          const isSelected = node.id === selectedNodeId;

          return (
            <Pressable
              key={node.id}
              onPress={() => onNodeSelect(node.id)}
              style={[
                styles.miniNode,
                {
                  left: pos.x - 3,
                  top: pos.y - 3,
                  backgroundColor: isSelected ? Colors.primary : Colors.primary + '60',
                  borderWidth: isSelected ? 1.5 : 0.5,
                  borderColor: isSelected ? Colors.primary : Colors.primary + '80',
                },
              ]}
            />
          );
        })}

        {/* Viewport indicator */}
        <View
          style={[
            styles.viewport,
            {
              left: viewport.left,
              top: viewport.top,
              width: viewport.width,
              height: viewport.height,
            },
          ]}
        />
      </View>

      {/* Info */}
      <View style={styles.info}>
        <View style={styles.infoRow}>
          <View style={[styles.infoDot, { backgroundColor: Colors.primary }]} />
          <View style={styles.infoText}>
            <Text style={styles.infoLabel}>{nodes.length} عقدة</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

import { Text } from 'react-native';

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    padding: Spacing.sm,
  },
  canvas: {
    backgroundColor: Colors.background,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    position: 'relative',
    overflow: 'hidden',
    marginBottom: Spacing.xs,
  },
  grid: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
    backgroundImage: `
      linear-gradient(rgba(128, 128, 128, 0.1) 1px, transparent 1px),
      linear-gradient(90deg, rgba(128, 128, 128, 0.1) 1px, transparent 1px)
    `,
    backgroundSize: '20px 20px',
  },
  miniNode: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  viewport: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: Colors.warning,
    backgroundColor: Colors.warning + '10',
  },
  info: {
    paddingVertical: Spacing.xs,
    gap: Spacing.xs,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  infoDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  infoText: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 10,
    color: Colors.textMuted,
  },
});
