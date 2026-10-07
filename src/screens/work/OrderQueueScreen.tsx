import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../../api/client';
import type { Order, OrderStatus } from '../../api/types';
import { Button, EmptyState, Screen } from '../../components/ui';
import { useAppNav } from '../../navigation/types';
import { labelize, money, when } from '../../lib/format';
import { colors, shadow, statusColor } from '../../theme';

const waiterActions: Partial<Record<OrderStatus, OrderStatus[]>> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['ready'],
  ready: ['completed'],
  'out-for-delivery': ['delivered'],
  delivered: ['completed'],
};

const kitchenActions: Partial<Record<OrderStatus, OrderStatus[]>> = {
  confirmed: ['preparing'],
  preparing: ['ready'],
  ready: ['completed'],
};

export function OrderQueueScreen({
  title,
  subtitle,
  statuses,
  mode,
  headerExtra,
}: {
  title: string;
  subtitle: string;
  statuses?: string;
  mode: 'waiter' | 'kitchen' | 'view';
  headerExtra?: React.ReactNode;
}) {
  const navigation = useAppNav();
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      const query = statuses ? `?status=${statuses}` : '';
      const data = await api<{ orders: Order[] }>(`/orders${query}`);
      setOrders(data.orders ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load orders');
    }
  }, [statuses]);

  useFocusEffect(
    useCallback(() => {
      load();
      const timer = setInterval(load, 12000);
      return () => clearInterval(timer);
    }, [load]),
  );

  const update = async (order: Order, status: OrderStatus) => {
    setBusyId(order.id + status);
    try {
      await api(`/orders/${order.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, note: 'Updated from the Savora app' }),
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
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        load().finally(() => setRefreshing(false));
      }}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.sub}>{subtitle}</Text>
      {headerExtra}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {orders.length === 0 && !error ? (
        <EmptyState title="Nothing here" body="Orders for this view will show up as they come in." />
      ) : (
        orders.map(order => {
          const tone = statusColor[order.status] ?? statusColor.pending;
          const actions =
            mode === 'kitchen'
              ? kitchenActions[order.status] ?? []
              : mode === 'waiter'
                ? waiterActions[order.status] ?? []
                : [];
          return (
            <View key={order.id} style={[styles.card, shadow]}>
              <Pressable onPress={() => navigation.navigate('OrderDetail', { id: order.id })}>
                <View style={styles.row}>
                  <Text style={styles.number}>{order.orderNumber}</Text>
                  <Text style={[styles.badge, { color: tone.fg, backgroundColor: tone.bg }]}>
                    {labelize(order.status)}
                  </Text>
                </View>
                <Text style={styles.meta}>
                  {labelize(order.type)}
                  {order.tableNumber ? ` · Table ${order.tableNumber}` : ''} · {order.customerName}
                </Text>
                <Text style={styles.meta}>{when(order.createdAt)}</Text>
                <Text style={styles.items}>
                  {order.items.map(item => `${item.quantity}× ${item.name}`).join(', ')}
                </Text>
                <Text style={styles.total}>{money(order.total)}</Text>
              </Pressable>
              {actions.length > 0 ? (
                <View style={styles.actions}>
                  {actions.map(status => (
                    <View key={status} style={styles.action}>
                      <Button
                        label={labelize(status)}
                        variant={status === 'cancelled' ? 'outline' : 'primary'}
                        loading={busyId === order.id + status}
                        onPress={() => update(order, status)}
                      />
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          );
        })
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 30, fontWeight: '800', color: colors.ink },
  sub: { marginTop: 4, marginBottom: 14, color: colors.muted, lineHeight: 20 },
  error: { color: colors.red, marginBottom: 8 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.line,
    gap: 6,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  number: { fontWeight: '800', fontSize: 16, color: colors.ink },
  badge: { overflow: 'hidden', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3, fontWeight: '800', fontSize: 12 },
  meta: { color: colors.muted },
  items: { color: colors.ink, lineHeight: 20 },
  total: { color: colors.violet, fontWeight: '800', fontSize: 16 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  action: { minWidth: 120, flexGrow: 1 },
});
