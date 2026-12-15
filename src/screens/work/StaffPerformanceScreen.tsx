import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { siteJson } from '../../api/client';
import type { StaffPerformance } from '../../api/types';
import { Screen } from '../../components/ui';
import { labelize, money } from '../../lib/format';
import { colors, shadow } from '../../theme';
import { PageHeader } from './PageHeader';

export function StaffPerformanceScreen() {
  const [staff, setStaff] = useState<StaffPerformance[]>([]);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await siteJson<{ staff?: StaffPerformance[]; error?: string }>('/api/staff');
      setStaff(data.staff ?? []);
      setError(data.error && !(data.staff ?? []).length ? data.error : '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load staff performance');
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const handled = staff.reduce((sum, row) => sum + row.ordersHandled, 0);
  const completed = staff.reduce((sum, row) => sum + row.ordersCompleted, 0);
  const revenue = staff.reduce((sum, row) => sum + row.revenue, 0);

  return (
    <Screen
      bare
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        load().finally(() => setRefreshing(false));
      }}>
      <PageHeader
        title="Staff performance"
        description="Waiters, kitchen, and managers — orders they handled and completed"
      />
      <View style={styles.grid}>
        <Stat label="Staff" value={String(staff.length)} />
        <Stat label="Orders handled" value={String(handled)} />
        <Stat label="Completed" value={String(completed)} />
        <Stat label="Completed revenue" value={money(revenue)} />
      </View>
      {staff.map(row => (
        <View key={row.id} style={[styles.card, shadow]}>
          <Text style={styles.name}>{row.name}</Text>
          <Text style={styles.meta}>{row.email}</Text>
          <Text style={styles.role}>{labelize(row.role)}</Text>
          <Text style={styles.meta}>{row.phone || '—'}</Text>
          <View style={styles.metrics}>
            <Metric label="Handled" value={String(row.ordersHandled)} />
            <Metric label="Active" value={String(row.activeOrders)} />
            <Metric label="Completed" value={String(row.ordersCompleted)} />
            <Metric label="Revenue" value={money(row.revenue)} />
          </View>
        </View>
      ))}
      {staff.length === 0 ? (
        <Text style={styles.empty}>{error || 'No waiter, kitchen, or manager accounts yet.'}</Text>
      ) : null}
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={[styles.stat, shadow]}>
      <Text style={styles.meta}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.meta}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 },
  stat: {
    width: '47%',
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.line,
  },
  statValue: { marginTop: 4, fontSize: 18, fontWeight: '800', color: colors.ink },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.line,
    gap: 2,
  },
  name: { fontWeight: '800', fontSize: 16, color: colors.ink },
  meta: { color: colors.muted },
  role: {
    alignSelf: 'flex-start',
    marginTop: 6,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    fontWeight: '700',
    color: colors.ink,
  },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  metric: { minWidth: '45%' },
  metricValue: { fontWeight: '800', color: colors.ink },
  empty: { color: colors.muted, paddingVertical: 12 },
});
