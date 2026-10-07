import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api } from '../api/client';
import type {
  AnalyticsSummary,
  Ingredient,
  Order,
  RestaurantTable,
} from '../api/types';
import { Button, EmptyState, Pill, Screen } from '../components/ui';
import { BackButton } from '../navigation/AppNavigator';
import type { RootStackParamList } from '../navigation/types';
import { labelize, money, when } from '../lib/format';
import { isManager, isStaff, nextStatus } from '../lib/roles';
import { useAuth } from '../store/auth';
import { colors, statusColor } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Staff'>;
type Board = 'orders' | 'tables' | 'stock' | 'insights';

const tableCycle = ['available', 'occupied', 'reserved', 'cleaning'] as const;

export function StaffScreen({ navigation }: Props) {
  const { user } = useAuth();
  const [board, setBoard] = useState<Board>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [stock, setStock] = useState<Ingredient[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    if (!user || !isStaff(user.role)) {
      return;
    }
    setError('');
    const tasks: Promise<void>[] = [
      api<{ orders: Order[] }>('/orders?status=pending,confirmed,preparing,ready,out-for-delivery')
        .then(data => setOrders(data.orders ?? []))
        .catch(err => {
          throw err;
        }),
    ];
    if (user.role !== 'kitchen') {
      tasks.push(
        api<{ tables: RestaurantTable[] }>('/meta?resource=tables')
          .then(data => setTables(data.tables ?? []))
          .catch(() => setTables([])),
      );
    }
    tasks.push(
      api<{ ingredients: Ingredient[] }>('/inventory')
        .then(data => setStock(data.ingredients ?? []))
        .catch(() => setStock([])),
    );
    if (isManager(user.role)) {
      tasks.push(
        api<{ analytics: AnalyticsSummary }>('/meta?resource=analytics')
          .then(data => setAnalytics(data.analytics))
          .catch(() => setAnalytics(null)),
      );
    }
    try {
      await Promise.all(tasks);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the board');
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      load();
      const timer = setInterval(load, 12000);
      return () => clearInterval(timer);
    }, [load]),
  );

  const advance = async (order: Order, status: string) => {
    setBusyId(order.id);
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

  const cycleTable = async (table: RestaurantTable) => {
    const index = tableCycle.indexOf(table.status);
    const status = tableCycle[(index + 1) % tableCycle.length];
    setBusyId(table.id);
    try {
      await api('/meta', {
        method: 'PATCH',
        body: JSON.stringify({ action: 'table', id: table.id, status }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update table');
    } finally {
      setBusyId('');
    }
  };

  const adjustStock = async (item: Ingredient, delta: number) => {
    const quantity = Math.max(0, Number(item.quantity) + delta);
    setBusyId(item.id);
    try {
      await api('/inventory', {
        method: 'PATCH',
        body: JSON.stringify({ id: item.id, quantity }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update stock');
    } finally {
      setBusyId('');
    }
  };

  if (!user || !isStaff(user.role)) {
    return (
      <Screen>
        <BackButton onPress={() => navigation.goBack()} />
        <EmptyState title="Staff only" body="Sign in with a restaurant account to run service from the phone." action="Sign in" onAction={() => navigation.navigate('Login')} />
      </Screen>
    );
  }

  const tabs: { id: Board; label: string }[] = [
    { id: 'orders', label: 'Orders' },
    ...(user.role === 'kitchen' ? [] : [{ id: 'tables' as const, label: 'Floor' }]),
    { id: 'stock', label: 'Stock' },
    ...(isManager(user.role) ? [{ id: 'insights' as const, label: 'Today' }] : []),
  ];

  return (
    <Screen onRefresh={load} refreshing={false}>
      <BackButton onPress={() => navigation.goBack()} />
      <Text style={styles.title}>Restaurant board</Text>
      <Text style={styles.sub}>Live with the website. Orders refresh every few seconds.</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={styles.pills}>
        {tabs.map(tab => (
          <Pill key={tab.id} label={tab.label} active={board === tab.id} onPress={() => setBoard(tab.id)} />
        ))}
      </View>
      {board === 'orders'
        ? orders.map(order => {
            const tone = statusColor[order.status] ?? statusColor.pending;
            const upcoming = nextStatus(order);
            return (
              <View key={order.id} style={styles.card}>
                <Pressable onPress={() => navigation.navigate('OrderDetail', { id: order.id })}>
                  <View style={styles.row}>
                    <Text style={styles.cardTitle}>{order.orderNumber}</Text>
                    <Text style={[styles.badge, { color: tone.fg, backgroundColor: tone.bg }]}>
                      {labelize(order.status)}
                    </Text>
                  </View>
                  <Text style={styles.meta}>
                    {labelize(order.type)} · {order.customerName} · {when(order.createdAt)}
                  </Text>
                  <Text style={styles.items}>
                    {order.items.map(item => `${item.quantity}× ${item.name}`).join(', ')}
                  </Text>
                </Pressable>
                {upcoming ? (
                  <Button
                    label={`Mark ${labelize(upcoming)}`}
                    onPress={() => advance(order, upcoming)}
                    loading={busyId === order.id}
                  />
                ) : null}
              </View>
            );
          })
        : null}
      {board === 'orders' && orders.length === 0 ? (
        <EmptyState title="Kitchen is clear" body="New website and app orders will land here." />
      ) : null}
      {board === 'tables' ? (
        <View style={styles.tables}>
          {tables.map(table => {
            const tone = statusColor[table.status] ?? statusColor.available;
            return (
              <Pressable key={table.id} style={[styles.table, { backgroundColor: tone.bg }]} onPress={() => cycleTable(table)}>
                <Text style={[styles.tableNo, { color: tone.fg }]}>{table.number}</Text>
                <Text style={{ color: tone.fg }}>{labelize(table.status)}</Text>
                <Text style={{ color: tone.fg }}>{table.seats} seats</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      {board === 'stock'
        ? stock.map(item => {
            const low = Number(item.quantity) < Number(item.minStock);
            return (
              <View key={item.id} style={styles.card}>
                <View style={styles.row}>
                  <Text style={styles.cardTitle}>{item.name}</Text>
                  <Text style={low ? styles.low : styles.ok}>
                    {item.quantity} {item.unit}
                  </Text>
                </View>
                <Text style={styles.meta}>Min {item.minStock} {item.supplier ? `· ${item.supplier}` : ''}</Text>
                {isManager(user.role) ? (
                  <View style={styles.stockBtns}>
                    <Button label="−1" variant="outline" onPress={() => adjustStock(item, -1)} loading={busyId === item.id} />
                    <Button label="+1" variant="outline" onPress={() => adjustStock(item, 1)} loading={busyId === item.id} />
                  </View>
                ) : null}
              </View>
            );
          })
        : null}
      {board === 'insights' && analytics ? (
        <View>
          <View style={styles.stats}>
            <Stat label="Revenue" value={money(analytics.revenue)} />
            <Stat label="Orders" value={String(analytics.orders)} />
            <Stat label="Guests" value={String(analytics.customers)} />
            <Stat label="Low stock" value={String(analytics.inventoryAlerts)} />
          </View>
          <Text style={styles.section}>Popular dishes</Text>
          {analytics.popularDishes.map(dish => (
            <View key={dish.name} style={styles.rowLine}>
              <Text style={styles.cardTitle}>{dish.name}</Text>
              <Text style={styles.meta}>{dish.count} · {money(dish.revenue)}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.meta}>{label}</Text>
      <Text style={styles.cardTitle}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 32, fontWeight: '800', color: colors.ink },
  sub: { marginTop: 6, marginBottom: 12, color: colors.muted },
  error: { color: colors.red, marginBottom: 8 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.line,
    gap: 8,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  cardTitle: { fontWeight: '800', color: colors.ink, flexShrink: 1 },
  badge: { overflow: 'hidden', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3, fontWeight: '800', fontSize: 12 },
  meta: { color: colors.muted },
  items: { color: colors.ink },
  tables: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  table: { width: 108, borderRadius: 16, padding: 12, minHeight: 96 },
  tableNo: { fontSize: 24, fontWeight: '800' },
  low: { color: colors.red, fontWeight: '800' },
  ok: { color: colors.green, fontWeight: '800' },
  stockBtns: { flexDirection: 'row', gap: 8 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stat: {
    width: '47%',
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.line,
  },
  section: { marginTop: 18, marginBottom: 8, fontSize: 18, fontWeight: '800', color: colors.ink },
  rowLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
});
