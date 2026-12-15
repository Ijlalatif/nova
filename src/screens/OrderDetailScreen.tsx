import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api } from '../api/client';
import type { Order } from '../api/types';
import { Button, Screen } from '../components/ui';
import { BackButton } from '../navigation/AppNavigator';
import type { RootStackParamList } from '../navigation/types';
import { labelize, money, when } from '../lib/format';
import { isStaff, nextStatus } from '../lib/roles';
import { useAuth } from '../store/auth';
import { useCart } from '../store/cart';
import { rememberedOrder } from '../store/lastOrder';
import { colors, statusColor } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'OrderDetail'>;

export function OrderDetailScreen({ route, navigation }: Props) {
  const { user } = useAuth();
  const { add } = useCart();
  const [order, setOrder] = useState<Order | null>(
    rememberedOrder(route.params.id),
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!user) {
      return;
    }
    try {
      const data = await api<{ order: Order }>(`/orders/${route.params.id}`);
      setOrder(data.order);
      setError('');
    } catch (err) {
      if (!rememberedOrder(route.params.id)) {
        setError(err instanceof Error ? err.message : 'Order not found');
      }
    }
  }, [route.params.id, user]);

  useFocusEffect(
    useCallback(() => {
      load();
      const timer = setInterval(load, 12000);
      return () => clearInterval(timer);
    }, [load]),
  );

  const advance = async (status: string) => {
    if (!order) {
      return;
    }
    setBusy(true);
    try {
      const data = await api<{ order: Order }>(`/orders/${order.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, note: `Updated from the Savora app` }),
      });
      setOrder(data.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update order');
    } finally {
      setBusy(false);
    }
  };

  const tone = statusColor[order?.status ?? 'pending'] ?? statusColor.pending;
  const upcoming = order ? nextStatus(order) : null;

  return (
    <Screen>
      <BackButton onPress={() => navigation.goBack()} />
      {!order ? (
        <Text style={styles.muted}>{error || 'Loading order…'}</Text>
      ) : (
        <View>
          <Text style={styles.kicker}>Order {order.orderNumber}</Text>
          <Text style={styles.title}>{labelize(order.type)}</Text>
          <View style={[styles.pill, { backgroundColor: tone.bg }]}>
            <Text style={[styles.pillText, { color: tone.fg }]}>
              {labelize(order.status)}
            </Text>
          </View>
          <Text style={styles.meta}>
            {order.customerName} · {when(order.createdAt)}
          </Text>
          {order.tableNumber ? (
            <Text style={styles.meta}>Table {order.tableNumber}</Text>
          ) : null}
          {order.deliveryAddress ? (
            <Text style={styles.meta}>
              {order.deliveryAddress.line1}, {order.deliveryAddress.city}
            </Text>
          ) : null}
          <View style={styles.card}>
            {order.items.map(item => (
              <View key={item.id} style={styles.item}>
                <Text style={styles.itemName}>
                  {item.quantity}× {item.name}
                </Text>
                <Text style={styles.itemPrice}>{money(item.subtotal)}</Text>
              </View>
            ))}
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.total}>{money(order.total)}</Text>
            </View>
            <Text style={styles.pay}>
              {labelize(order.paymentMethod)} · {labelize(order.paymentStatus)}
            </Text>
            {order.paymentStatus === 'pending' &&
            (order.paymentMethod === 'cash' || order.paymentMethod === 'cod') ? (
              <Text style={styles.muted}>
                Pay at the counter. The cashier confirms it once the cash is received.
              </Text>
            ) : null}
          </View>
          <Text style={styles.section}>Timeline</Text>
          {(order.timeline ?? []).map(event => (
            <View key={`${event.status}-${event.timestamp}`} style={styles.event}>
              <View style={styles.dot} />
              <View style={styles.eventCopy}>
                <Text style={styles.eventTitle}>{labelize(event.status)}</Text>
                <Text style={styles.muted}>{when(event.timestamp)}</Text>
                {event.note ? <Text style={styles.note}>{event.note}</Text> : null}
              </View>
            </View>
          ))}
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <View style={styles.actions}>
            <Button
              label="Order again"
              variant="outline"
              onPress={() => {
                order.items.forEach(item =>
                  add({
                    menuItemId: item.menuItemId,
                    name: item.name,
                    image: '',
                    quantity: item.quantity,
                    addonIds: [],
                    addonSummary: item.addons.map(addon => addon.name).join(', '),
                    unitPrice: item.unitPrice,
                  }),
                );
                navigation.navigate('Cart');
              }}
            />
            {user && isStaff(user.role) && upcoming ? (
              <Button
                label={`Mark ${labelize(upcoming)}`}
                onPress={() => advance(upcoming)}
                loading={busy}
              />
            ) : null}
            {user && isStaff(user.role) && (order.status === 'pending' || order.status === 'confirmed') ? (
              <Button label="Cancel order" variant="ghost" onPress={() => advance('cancelled')} />
            ) : null}
          </View>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  kicker: { color: colors.violet, fontWeight: '800' },
  title: { marginTop: 4, fontSize: 32, fontWeight: '800', color: colors.ink },
  pill: {
    alignSelf: 'flex-start',
    marginTop: 10,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pillText: { fontWeight: '800' },
  meta: { marginTop: 8, color: colors.muted },
  card: {
    marginTop: 16,
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.line,
    gap: 8,
  },
  item: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  itemName: { flex: 1, color: colors.ink, fontWeight: '700' },
  itemPrice: { color: colors.ink, fontWeight: '700' },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  totalLabel: { fontWeight: '800', color: colors.ink },
  total: { fontWeight: '800', color: colors.violet, fontSize: 18 },
  pay: { color: colors.muted },
  section: { marginTop: 22, marginBottom: 10, fontSize: 20, fontWeight: '800', color: colors.ink },
  event: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.violet,
    marginTop: 4,
  },
  eventCopy: { flex: 1 },
  eventTitle: { fontWeight: '800', color: colors.ink },
  note: { color: colors.ink, marginTop: 2 },
  muted: { color: colors.muted },
  error: { color: colors.red, marginTop: 8 },
  actions: { marginTop: 12, gap: 10 },
});
