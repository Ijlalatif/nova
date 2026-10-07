import React, { useCallback, useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../../api/client';
import type { Order, OrderStatus } from '../../api/types';
import { Button, Screen } from '../../components/ui';
import { labelize } from '../../lib/format';
import { colors, shadow } from '../../theme';
import { PageHeader } from './PageHeader';

const columns: { status: OrderStatus; label: string; color: string; next?: OrderStatus; action?: string }[] = [
  { status: 'confirmed', label: 'New', color: '#3B82F6', next: 'preparing', action: 'Start' },
  { status: 'preparing', label: 'Preparing', color: '#F97316', next: 'ready', action: 'Ready' },
  { status: 'ready', label: 'Ready', color: '#10B981', next: 'completed', action: 'Done' },
  { status: 'completed', label: 'Completed', color: '#9CA3AF' },
];

function elapsed(createdAt: string) {
  const mins = Math.floor((Date.now() - new Date(createdAt).getTime()) / 60000);
  return `${mins}m`;
}

export function KitchenScreen() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [sound, setSound] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api<{ orders: Order[] }>('/orders?status=confirmed,preparing,ready,completed');
      setOrders(data.orders ?? []);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the kitchen');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
      const timer = setInterval(load, 15000);
      return () => clearInterval(timer);
    }, [load]),
  );

  const updateStatus = async (orderId: string, status: OrderStatus) => {
    setBusyId(orderId);
    try {
      await api(`/orders/${orderId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update ticket');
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
      <PageHeader
        title="Kitchen Display"
        description="Live order queue, the same columns as the website"
        action={
          <View style={styles.sound}>
            <Text style={styles.soundLabel}>Sound</Text>
            <Switch value={sound} onValueChange={setSound} />
          </View>
        }
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {columns.map(column => {
        const tickets = orders
          .filter(order => order.status === column.status)
          .slice(0, column.status === 'completed' ? 8 : 50);
        return (
          <View key={column.status} style={styles.column}>
            <View style={[styles.columnHead, { borderBottomColor: column.color }]}>
              <Text style={styles.columnTitle}>{column.label}</Text>
              <Text style={styles.count}>{tickets.length}</Text>
            </View>
            {tickets.map(order => (
              <View
                key={order.id}
                style={[styles.card, shadow, order.priority === 'high' && styles.high]}>
                <View style={styles.row}>
                  <Text style={styles.number}>{order.orderNumber}</Text>
                  <Text style={styles.elapsed}>{elapsed(order.createdAt)}</Text>
                </View>
                <Text style={styles.meta}>
                  {labelize(order.type)}
                  {order.tableNumber ? ` · T${order.tableNumber}` : ''}
                </Text>
                {order.items.map(item => (
                  <Text key={item.id} style={styles.item}>
                    {item.quantity}x {item.name}
                  </Text>
                ))}
                {order.notes ? <Text style={styles.note}>Note: {order.notes}</Text> : null}
                {column.next && column.action ? (
                  <Button
                    label={column.action}
                    variant={column.status === 'ready' ? 'outline' : 'primary'}
                    loading={busyId === order.id}
                    onPress={() => updateStatus(order.id, column.next as OrderStatus)}
                  />
                ) : null}
              </View>
            ))}
          </View>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  sound: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  soundLabel: { fontWeight: '700', color: colors.ink },
  error: { color: colors.red, marginBottom: 8 },
  column: { marginBottom: 18 },
  columnHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderBottomWidth: 2,
    paddingBottom: 8,
    marginBottom: 10,
  },
  columnTitle: { fontWeight: '800', color: colors.ink, fontSize: 16 },
  count: {
    backgroundColor: colors.soft,
    color: colors.violet,
    overflow: 'hidden',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    fontWeight: '800',
    fontSize: 12,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.line,
    gap: 4,
  },
  high: { borderColor: colors.red, borderWidth: 2 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  number: { fontSize: 18, fontWeight: '800', color: colors.ink },
  elapsed: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    color: colors.ink,
    fontWeight: '700',
    overflow: 'hidden',
  },
  meta: { color: colors.muted, fontSize: 12 },
  item: { color: colors.ink, fontWeight: '700' },
  note: { color: colors.amber, fontSize: 12 },
});
