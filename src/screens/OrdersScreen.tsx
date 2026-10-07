import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../api/client';
import type { Order } from '../api/types';
import { BrandHeader, Button, EmptyState, Screen } from '../components/ui';
import { useAppNav } from '../navigation/types';
import { labelize, money, when } from '../lib/format';
import { isStaff } from '../lib/roles';
import { useAuth } from '../store/auth';
import { colors, shadow, statusColor } from '../theme';

export function OrdersScreen() {
  const navigation = useAppNav();
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user) {
      setOrders([]);
      return;
    }
    setError('');
    try {
      const data = await api<{ orders: Order[] }>('/orders');
      setOrders(data.orders ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load orders');
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      load();
      const timer = setInterval(load, 15000);
      return () => clearInterval(timer);
    }, [load]),
  );

  return (
    <Screen
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        load().finally(() => setRefreshing(false));
      }}>
      <BrandHeader
        title="Orders"
        subtitle={
          user && isStaff(user.role)
            ? 'Every open ticket, synced with the website'
            : 'Track the same orders you placed on Savora'
        }
        action={<View />}
      />
      {!user ? (
        <EmptyState
          title="Sign in to see orders"
          body="Use the same account as the website. New orders placed here show up there too."
          action="Sign in"
          onAction={() => navigation.navigate('Login')}
        />
      ) : error ? (
        <EmptyState title="Orders unavailable" body={error} action="Retry" onAction={load} />
      ) : orders.length === 0 ? (
        <EmptyState
          title="No orders yet"
          body="When you check out, the order appears here and on the restaurant dashboard."
          action="Browse menu"
          onAction={() => navigation.navigate('Tabs', { screen: 'Menu' })}
        />
      ) : (
        orders.map(order => {
          const tone = statusColor[order.status] ?? statusColor.pending;
          return (
            <Pressable
              key={order.id}
              onPress={() => navigation.navigate('OrderDetail', { id: order.id })}
              style={[styles.card, shadow, styles.cardAccent, { borderLeftColor: tone.fg }]}>
              <View style={styles.top}>
                <Text style={styles.number}>{order.orderNumber}</Text>
                <View style={[styles.pill, { backgroundColor: tone.bg }]}>
                  <Text style={[styles.pillText, { color: tone.fg }]}>
                    {labelize(order.status)}
                  </Text>
                </View>
              </View>
              <Text style={styles.meta}>
                {labelize(order.type)} · {when(order.createdAt)}
              </Text>
              <Text style={styles.items} numberOfLines={2}>
                {order.items.map(item => `${item.quantity}× ${item.name}`).join(', ')}
              </Text>
              <Text style={styles.total}>{money(order.total)}</Text>
            </Pressable>
          );
        })
      )}
      {user && isStaff(user.role) ? (
        <View style={styles.staff}>
          <Button label="Staff board" variant="outline" onPress={() => navigation.navigate('Staff')} />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.line,
  },
  cardAccent: { borderLeftWidth: 4 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  number: { fontWeight: '800', fontSize: 16, color: colors.ink },
  pill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  pillText: { fontSize: 12, fontWeight: '800' },
  meta: { marginTop: 6, color: colors.muted },
  items: { marginTop: 8, color: colors.ink, lineHeight: 20 },
  total: { marginTop: 8, color: colors.violet, fontWeight: '800', fontSize: 16 },
  staff: { marginTop: 8 },
});
