import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../../api/client';
import type { Order } from '../../api/types';
import { Button, Screen } from '../../components/ui';
import { money } from '../../lib/format';
import { colors, shadow } from '../../theme';
import { PageHeader } from './PageHeader';

function isCounterPayment(order: Order) {
  return order.paymentMethod === 'cash' || order.paymentMethod === 'cod';
}

function methodLabel(order: Order) {
  return order.paymentMethod === 'cod' ? 'Cash on delivery' : 'Cash';
}

export function CashierScreen() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api<{ orders: Order[] }>('/orders');
      setOrders((data.orders ?? []).filter(isCounterPayment));
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load payments');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
      const timer = setInterval(load, 10000);
      return () => clearInterval(timer);
    }, [load]),
  );

  const markPaid = async (orderId: string) => {
    setBusyId(orderId);
    try {
      await api(`/orders/${orderId}`, {
        method: 'PATCH',
        body: JSON.stringify({ paymentStatus: 'paid' }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not confirm the payment');
    } finally {
      setBusyId('');
    }
  };

  const pending = orders.filter(order => order.paymentStatus === 'pending' && order.status !== 'cancelled');
  const paid = orders.filter(order => order.paymentStatus === 'paid');

  return (
    <Screen
      bare
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        load().finally(() => setRefreshing(false));
      }}>
      <PageHeader
        title="Counter payments"
        description="Confirm cash and cash-on-delivery once the money is received. The waiter still marks the meal delivered."
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Text style={styles.section}>Waiting for payment ({pending.length})</Text>
      {pending.map(order => (
        <View key={order.id} style={[styles.card, shadow]}>
          <View style={styles.row}>
            <Text style={styles.number}>{order.orderNumber}</Text>
            <Text style={styles.badge}>{methodLabel(order)}</Text>
          </View>
          <Text style={styles.meta}>
            {order.customerName} · {order.type}
            {order.tableNumber ? ` · Table ${order.tableNumber}` : ''}
          </Text>
          {order.items.map(item => (
            <View key={item.id} style={styles.row}>
              <Text style={styles.item}>{item.quantity}x {item.name}</Text>
              <Text style={styles.meta}>{money(item.subtotal)}</Text>
            </View>
          ))}
          <View style={styles.totalRow}>
            <Text style={styles.total}>To collect</Text>
            <Text style={styles.total}>{money(order.total)}</Text>
          </View>
          <Button label="Mark as paid" loading={busyId === order.id} onPress={() => markPaid(order.id)} />
        </View>
      ))}
      {pending.length === 0 ? <Text style={styles.empty}>No cash payments waiting.</Text> : null}
      <Text style={styles.section}>Received</Text>
      {paid.slice(0, 12).map(order => (
        <View key={order.id} style={[styles.done, shadow]}>
          <View style={styles.copy}>
            <Text style={styles.number}>{order.orderNumber}</Text>
            <Text style={styles.meta}>{order.customerName} · {methodLabel(order)}</Text>
          </View>
          <View style={styles.end}>
            <Text style={styles.paid}>Paid</Text>
            <Text style={styles.total}>{money(order.total)}</Text>
          </View>
        </View>
      ))}
      {paid.length === 0 ? <Text style={styles.empty}>Confirmed cash payments show up here.</Text> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  error: { color: colors.red, marginBottom: 8 },
  section: { marginTop: 8, marginBottom: 10, fontSize: 18, fontWeight: '800', color: colors.ink },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.line,
    gap: 8,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  number: { fontWeight: '800', fontSize: 16, color: colors.ink },
  badge: {
    overflow: 'hidden',
    backgroundColor: colors.soft,
    color: colors.ink,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    fontWeight: '700',
    fontSize: 12,
  },
  meta: { color: colors.muted },
  item: { flex: 1, color: colors.ink },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: 8,
  },
  total: { fontWeight: '800', color: colors.ink },
  empty: { color: colors.muted, textAlign: 'center', paddingVertical: 16 },
  done: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.line,
  },
  copy: { flex: 1, gap: 4 },
  end: { alignItems: 'flex-end', gap: 4 },
  paid: {
    overflow: 'hidden',
    backgroundColor: colors.greenBg,
    color: colors.green,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    fontWeight: '800',
  },
});
