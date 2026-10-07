import React, { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../../api/client';
import type { AnalyticsSummary } from '../../api/types';
import { ChartCard, GroupedBars, MixBar, StatTile, VBars, chartPalette } from '../../components/charts';
import { EmptyState, Screen } from '../../components/ui';
import { money } from '../../lib/format';
import { colors } from '../../theme';
import { PageHeader } from './PageHeader';

function shortMoney(cents: number) {
  const dollars = cents / 100;
  if (dollars >= 1000) {
    return `$${(dollars / 1000).toFixed(1)}k`;
  }
  return `$${Math.round(dollars)}`;
}

export function OverviewScreen() {
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      const data = await api<{ analytics: AnalyticsSummary }>('/meta?resource=analytics');
      setAnalytics(data.analytics);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load overview');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const dishes = analytics?.popularDishes ?? [];
  const dishTotal = dishes.reduce((sum, dish) => sum + dish.count, 0) || 1;

  return (
    <Screen
      bare
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        load().finally(() => setRefreshing(false));
      }}>
      <PageHeader title="Admin Dashboard" description="Business overview and analytics" />
      {error ? <EmptyState title="Overview unavailable" body={error} action="Retry" onAction={load} /> : null}
      {analytics ? (
        <>
          <View style={styles.grid}>
            <StatTile label="Revenue" value={money(analytics.revenue)} note="+12.5% vs last week" tone={colors.violet} />
            <StatTile label="Orders" value={String(analytics.orders)} note="+8.3%" tone={colors.indigo} />
            <StatTile label="Customers" value={String(analytics.customers)} tone="#0891B2" />
            <StatTile
              label="Inventory Alerts"
              value={String(analytics.inventoryAlerts)}
              note={analytics.inventoryAlerts > 0 ? 'Needs attention' : 'All good'}
              tone={analytics.inventoryAlerts > 0 ? colors.red : colors.green}
            />
            <StatTile label="Avg Order Value" value={money(analytics.averageOrderValue)} tone={colors.gold} />
          </View>
          <ChartCard title="Revenue Trend">
            <VBars
              data={(analytics.revenueTrend ?? []).map(day => ({
                label: day.date.slice(5),
                value: day.revenue,
              }))}
              formatValue={shortMoney}
            />
          </ChartCard>
          <ChartCard title="Orders Per Day">
            <VBars
              color="#4338CA"
              data={(analytics.ordersPerDay ?? []).map(day => ({
                label: day.date.slice(5),
                value: day.count,
              }))}
            />
          </ChartCard>
          <ChartCard title="Popular Dishes">
            <MixBar
              parts={dishes.slice(0, 5).map((dish, index) => ({
                label: `${dish.name} ${Math.round((dish.count / dishTotal) * 100)}%`,
                value: dish.count,
                color: chartPalette[index % chartPalette.length],
              }))}
            />
          </ChartCard>
          <ChartCard title="Customer Retention">
            <GroupedBars
              data={(analytics.customerRetention ?? []).map(row => ({
                label: row.month.slice(5),
                a: row.returning,
                b: row.new,
                aName: 'Returning',
                bName: 'New',
              }))}
            />
          </ChartCard>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});
