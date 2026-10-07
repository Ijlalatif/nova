import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, shadow } from '../theme';

export const chartPalette = ['#6D28D9', '#4338CA', '#0891B2', '#047857', '#D97706', '#B91C1C', '#7C3AED', '#0F766E'];

export function ChartCard({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={[styles.card, shadow]}>
      <Text style={styles.cardTitle}>{title}</Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      <View style={styles.cardBody}>{children}</View>
    </View>
  );
}

export function StatTile({
  label,
  value,
  note,
  tone,
}: {
  label: string;
  value: string;
  note?: string;
  tone: string;
}) {
  return (
    <View style={[styles.stat, shadow]}>
      <View style={[styles.statAccent, { backgroundColor: tone }]} />
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
      {note ? <Text style={styles.statNote}>{note}</Text> : null}
    </View>
  );
}

export function VBars({
  data,
  formatValue,
  color = colors.violet,
}: {
  data: { label: string; value: number }[];
  formatValue?: (value: number) => string;
  color?: string;
}) {
  if (data.length === 0) {
    return <Text style={styles.empty}>No points yet</Text>;
  }
  const max = Math.max(...data.map(item => item.value), 1);
  return (
    <View style={styles.vRow}>
      {data.map(item => {
        const ratio = item.value <= 0 ? 0.06 : Math.max(0.08, item.value / max);
        return (
          <View key={item.label} style={styles.vCol}>
            <Text style={styles.vValue} numberOfLines={1}>
              {formatValue ? formatValue(item.value) : String(item.value)}
            </Text>
            <View style={styles.vTrack}>
              <View style={{ flex: Math.max(0, 1 - ratio) }} />
              <View style={[styles.vFill, { flex: ratio, backgroundColor: color }]} />
            </View>
            <Text style={styles.vLabel} numberOfLines={1}>
              {item.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export function HBars({
  data,
}: {
  data: { label: string; value: number; caption?: string; color?: string }[];
}) {
  if (data.length === 0) {
    return <Text style={styles.empty}>Nothing to chart yet</Text>;
  }
  const max = Math.max(...data.map(item => item.value), 1);
  return (
    <View style={styles.hList}>
      {data.map((item, index) => {
        const ratio = item.value <= 0 ? 0 : Math.max(0.04, item.value / max);
        return (
          <View key={item.label} style={styles.hItem}>
            <View style={styles.hTop}>
              <Text style={styles.hLabel} numberOfLines={1}>
                {item.label}
              </Text>
              <Text style={styles.hCaption}>{item.caption ?? String(item.value)}</Text>
            </View>
            <View style={styles.hTrack}>
              <View
                style={[
                  styles.hFill,
                  { flex: ratio, backgroundColor: item.color ?? chartPalette[index % chartPalette.length] },
                ]}
              />
              <View style={{ flex: Math.max(0.001, 1 - ratio) }} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

export function Meter({ ratio, color }: { ratio: number; color: string }) {
  const fill = Math.min(1, Math.max(ratio <= 0 ? 0.04 : ratio, 0.04));
  return (
    <View style={styles.hTrack}>
      <View style={[styles.hFill, { flex: fill, backgroundColor: color }]} />
      <View style={{ flex: Math.max(0.001, 1 - fill) }} />
    </View>
  );
}

export function MixBar({
  parts,
}: {
  parts: { label: string; value: number; color: string }[];
}) {
  const active = parts.filter(part => part.value > 0);
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  if (total === 0) {
    return <Text style={styles.empty}>No activity yet</Text>;
  }
  return (
    <View>
      <View style={styles.mix}>
        {active.map(part => (
          <View key={part.label} style={[styles.mixPart, { flex: part.value, backgroundColor: part.color }]} />
        ))}
      </View>
      <View style={styles.legend}>
        {parts.map(part => (
          <View key={part.label} style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: part.color }]} />
            <Text style={styles.legendText}>
              {part.label} {part.value}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export function GroupedBars({
  data,
}: {
  data: { label: string; a: number; b: number; aName: string; bName: string }[];
}) {
  if (data.length === 0) {
    return <Text style={styles.empty}>No history yet</Text>;
  }
  const max = Math.max(...data.flatMap(item => [item.a, item.b]), 1);
  return (
    <View>
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: colors.violet }]} />
          <Text style={styles.legendText}>{data[0]?.aName}</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, styles.cyan]} />
          <Text style={styles.legendText}>{data[0]?.bName}</Text>
        </View>
      </View>
      <View style={styles.vRow}>
        {data.map(item => (
          <View key={item.label} style={styles.vCol}>
            <View style={styles.pair}>
              <View style={styles.vTrack}>
                <View style={{ flex: 1 - Math.max(0.08, item.a / max) }} />
                <View style={[styles.vFill, { flex: Math.max(0.08, item.a / max), backgroundColor: colors.violet }]} />
              </View>
              <View style={styles.vTrack}>
                <View style={{ flex: 1 - Math.max(0.08, item.b / max) }} />
                <View style={[styles.vFill, styles.cyan, { flex: Math.max(0.08, item.b / max) }]} />
              </View>
            </View>
            <Text style={styles.vLabel}>{item.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: colors.line,
  },
  cardTitle: { fontSize: 16, fontWeight: '800', color: colors.ink },
  hint: { marginTop: 2, color: colors.muted, fontSize: 12 },
  cardBody: { marginTop: 12 },
  empty: { color: colors.muted, paddingVertical: 12 },
  stat: {
    width: '47%',
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
  },
  statAccent: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  statLabel: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  statValue: { marginTop: 6, fontSize: 20, fontWeight: '800', color: colors.ink },
  statNote: { marginTop: 4, color: colors.muted, fontSize: 12 },
  vRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, minHeight: 150 },
  vCol: { flex: 1, alignItems: 'center' },
  vValue: { fontSize: 10, fontWeight: '700', color: colors.muted, marginBottom: 4 },
  vTrack: {
    height: 112,
    width: '100%',
    borderRadius: 10,
    backgroundColor: colors.soft,
    overflow: 'hidden',
  },
  cyan: { backgroundColor: '#0891B2' },
  vFill: { width: '100%', borderRadius: 8 },
  vLabel: { marginTop: 6, fontSize: 11, fontWeight: '700', color: colors.ink },
  hList: { gap: 12 },
  hItem: { gap: 6 },
  hTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  hLabel: { flex: 1, fontWeight: '700', color: colors.ink },
  hCaption: { color: colors.muted, fontWeight: '700' },
  hTrack: {
    height: 10,
    borderRadius: 999,
    backgroundColor: colors.soft,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  hFill: { height: '100%', borderRadius: 999 },
  mix: { height: 16, borderRadius: 999, overflow: 'hidden', flexDirection: 'row', backgroundColor: colors.soft },
  mixPart: { height: '100%' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  pair: { flexDirection: 'row', gap: 4, height: 112, width: '100%' },
});
