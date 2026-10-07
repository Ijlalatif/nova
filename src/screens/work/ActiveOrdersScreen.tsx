import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../../api/client';
import type { Order, OrderStatus } from '../../api/types';
import { Button, EmptyState, Screen } from '../../components/ui';
import { labelize, money } from '../../lib/format';
import { colors, shadow, statusColor } from '../../theme';
import { PageHeader } from './PageHeader';

const actions: Partial<Record<OrderStatus, OrderStatus[]>> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['ready'],
  ready: ['completed'],
};

const copy = {
  active: {
    title: 'Active Orders',
    description: 'Manage and update order statuses in real-time',
    statuses: 'pending,confirmed,preparing,ready',
  },
  pending: {
    title: 'Pending',
    description: 'Orders waiting to be confirmed',
    statuses: 'pending',
  },
  completed: {
    title: 'Completed Orders',
    description: 'Recently completed orders',
    statuses: 'completed,delivered',
  },
} as const;

export function ActiveOrdersScreen({
  variant,
}: {
  variant: 'active' | 'pending' | 'completed';
}) {
  const page = copy[variant];
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      const data = await api<{ orders: Order[] }>(`/orders?status=${page.statuses}`);
      setOrders(data.orders ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load orders');
    }
  }, [page.statuses]);

  useFocusEffect(
    useCallback(() => {
      load();
      if (variant === 'completed') {
        return undefined;
      }
      const timer = setInterval(load, 10000);
      return () => clearInterval(timer);
    }, [load, variant]),
  );

  const updateStatus = async (orderId: string, status: OrderStatus) => {
    setBusyId(orderId + status);
    try {
      await api(`/orders/${orderId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update order');
    } finally {
      setBusyId('');
    }
  };

  return (
    <Screen
      bare
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        load().finally(() => setRefreshing(false));
      }}>
      <PageHeader title={page.title} description={page.description} />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {variant === 'completed'
        ? orders.map(order => {
            const tone = statusColor[order.status] ?? statusColor.completed;
            return (
              <View key={order.id} style={[styles.done, shadow]}>
                <View style={styles.doneCopy}>
                  <Text style={styles.number}>{order.orderNumber}</Text>
                  <Text style={styles.meta}>{new Date(order.createdAt).toLocaleString()}</Text>
                </View>
                <View style={styles.doneRight}>
                  <Text style={[styles.badge, { color: tone.fg, backgroundColor: tone.bg }]}>
                    {order.status}
                  </Text>
                  <Text style={styles.total}>{money(order.total)}</Text>
                </View>
              </View>
            );
          })
        : orders.map(order => {
            const tone = statusColor[order.status] ?? statusColor.pending;
            return (
              <View
                key={order.id}
                style={[
                  styles.card,
                  shadow,
                  order.priority === 'high' && styles.high,
                ]}>
                <View style={styles.row}>
                  <Text style={styles.number}>{order.orderNumber}</Text>
                  <Text style={[styles.badge, { color: tone.fg, backgroundColor: tone.bg }]}>
                    {order.status}
                  </Text>
                </View>
                <Text style={styles.meta}>
                  {labelize(order.type)}
                  {order.tableNumber ? `   Table ${order.tableNumber}` : ''}
                  {'   '}
                  {new Date(order.createdAt).toLocaleTimeString()}
                </Text>
                {order.items.map(item => (
                  <View key={item.id} style={styles.item}>
                    <Text style={styles.itemName}>
                      {item.quantity}x {item.name}
                    </Text>
                    <Text style={styles.meta}>{money(item.subtotal)}</Text>
                  </View>
                ))}
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Total</Text>
                  <Text style={styles.total}>{money(order.total)}</Text>
                </View>
                <View style={styles.actions}>
                  {(actions[order.status] ?? []).map(status => (
                    <View key={status} style={styles.action}>
                      <Button
                        label={status}
                        variant={status === 'cancelled' ? 'outline' : 'primary'}
                        loading={busyId === order.id + status}
                        onPress={() => updateStatus(order.id, status)}
                      />
                    </View>
                  ))}
                </View>
              </View>
            );
          })}
      {orders.length === 0 && !error ? (
        <EmptyState
          title={variant === 'completed' ? 'No completed orders' : 'No active orders right now'}
          body={
            variant === 'pending'
              ? 'New tickets show up here until they are confirmed.'
              : 'Tickets from the website appear here as they come in.'
          }
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  error: { color: colors.red, marginBottom: 8 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.line,
    gap: 8,
  },
  high: { borderColor: '#F59E0B', borderWidth: 2 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  number: { fontSize: 18, fontWeight: '800', color: colors.ink },
  badge: {
    overflow: 'hidden',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    fontWeight: '800',
    fontSize: 12,
  },
  meta: { color: colors.muted },
  item: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  itemName: { flex: 1, color: colors.ink },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: 8,
  },
  totalLabel: { fontWeight: '800', color: colors.ink },
  total: { fontWeight: '800', color: colors.ink },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  action: { minWidth: 110, flexGrow: 1 },
  done: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.line,
  },
  doneCopy: { flex: 1, gap: 4 },
  doneRight: { alignItems: 'flex-end', gap: 6 },
});
