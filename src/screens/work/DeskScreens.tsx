import React, { useCallback, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../../api/client';
import type {
  AnalyticsSummary,
  Coupon,
  Ingredient,
  Order,
  RestaurantSettings,
  StaffUser,
  UserRole,
} from '../../api/types';
import { Meter, VBars } from '../../components/charts';
import { Button, EmptyState, Field, Screen } from '../../components/ui';
import { labelize, money } from '../../lib/format';
import { roleLabels } from '../../lib/roles';
import { useAuth } from '../../store/auth';
import { colors, shadow, statusColor } from '../../theme';
import { PageHeader } from './PageHeader';

const roles: UserRole[] = ['customer', 'waiter', 'kitchen', 'cashier', 'manager', 'admin', 'superadmin'];

export function AdminOrdersScreen() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const load = useCallback(async () => {
    const data = await api<{ orders: Order[] }>('/orders');
    setOrders(data.orders ?? []);
  }, []);
  useFocusEffect(useCallback(() => { load().catch(() => undefined); }, [load]));
  return (
    <Screen
      bare
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        load().finally(() => setRefreshing(false));
      }}>
      <PageHeader title="All Orders" description="Complete order management" />
      {orders.map(order => {
        const tone = statusColor[order.status] ?? statusColor.pending;
        return (
          <View key={order.id} style={[styles.card, shadow]}>
            <View style={styles.row}>
              <Text style={styles.name}>{order.orderNumber}</Text>
              <Text style={styles.name}>{money(order.total)}</Text>
            </View>
            <Text style={styles.meta}>{order.customerName}</Text>
            <Text style={styles.meta}>{labelize(order.type)}</Text>
            <View style={styles.row}>
              <Text style={[styles.badge, { color: tone.fg, backgroundColor: tone.bg }]}>{order.status}</Text>
              <Text style={styles.meta}>
                {labelize(order.paymentMethod)} · {order.paymentStatus}
              </Text>
            </View>
          </View>
        );
      })}
    </Screen>
  );
}

const emptyIngredient = {
  name: '',
  unit: 'kg',
  quantity: '0',
  minStock: '0',
  expiryDate: '',
  supplier: '',
};

export function InventoryScreen() {
  const [items, setItems] = useState<Ingredient[]>([]);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Ingredient | null>(null);
  const [form, setForm] = useState(emptyIngredient);

  const load = useCallback(async () => {
    try {
      const data = await api<{ ingredients: Ingredient[] }>('/inventory');
      setItems(data.ingredients ?? []);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load inventory');
    }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const save = async () => {
    const payload = {
      name: form.name,
      unit: form.unit,
      quantity: Number(form.quantity),
      minStock: Number(form.minStock),
      expiryDate: form.expiryDate || undefined,
      supplier: form.supplier || undefined,
    };
    try {
      await api(editing ? '/inventory' : '/inventory', {
        method: editing ? 'PATCH' : 'POST',
        body: JSON.stringify(editing ? { id: editing.id, ...payload } : payload),
      });
      setOpen(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    }
  };

  const remove = (id: string) => {
    Alert.alert('Delete ingredient?', '', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api(`/inventory?id=${id}`, { method: 'DELETE' });
            await load();
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Delete failed');
          }
        },
      },
    ]);
  };

  return (
    <Screen bare>
      <PageHeader
        title="Inventory Management"
        description="Track stock levels and expiry dates"
        action={
          <Button
            label="Add Ingredient"
            onPress={() => {
              setEditing(null);
              setForm(emptyIngredient);
              setOpen(true);
            }}
          />
        }
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {items.map(item => {
        const low = Number(item.quantity) <= Number(item.minStock);
        const ratio = Math.min(1, Number(item.quantity) / Math.max(Number(item.minStock) * 2, 1));
        return (
          <View key={item.id} style={[styles.card, shadow, low && styles.lowCard]}>
            <View style={styles.row}>
              <Text style={styles.name}>{item.name}</Text>
              {low ? <Text style={styles.lowBadge}>Low Stock</Text> : null}
            </View>
            <Text style={styles.qty}>
              {item.quantity} <Text style={styles.meta}>{item.unit}</Text>
            </Text>
            <Meter ratio={ratio} color={low ? colors.red : colors.violet} />
            <View style={styles.row}>
              <Text style={styles.meta}>Min: {item.minStock} {item.unit}</Text>
              {item.expiryDate ? <Text style={styles.meta}>Expires: {item.expiryDate}</Text> : null}
            </View>
            {item.supplier ? <Text style={styles.meta}>Supplier: {item.supplier}</Text> : null}
            <View style={styles.tools}>
              <Pressable
                onPress={() => {
                  setEditing(item);
                  setForm({
                    name: item.name,
                    unit: item.unit,
                    quantity: String(item.quantity),
                    minStock: String(item.minStock),
                    expiryDate: item.expiryDate ?? '',
                    supplier: item.supplier ?? '',
                  });
                  setOpen(true);
                }}>
                <Text style={styles.tool}>Edit</Text>
              </Pressable>
              <Pressable onPress={() => remove(item.id)}>
                <Text style={styles.danger}>Delete</Text>
              </Pressable>
            </View>
          </View>
        );
      })}
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <ScrollView contentContainerStyle={styles.modal} keyboardShouldPersistTaps="handled">
          <Text style={styles.modalTitle}>{editing ? 'Edit Ingredient' : 'New Ingredient'}</Text>
          <Field label="Name" value={form.name} onChangeText={name => setForm({ ...form, name })} />
          <Field label="Qty" value={form.quantity} keyboardType="decimal-pad" onChangeText={quantity => setForm({ ...form, quantity })} />
          <Field label="Min" value={form.minStock} keyboardType="decimal-pad" onChangeText={minStock => setForm({ ...form, minStock })} />
          <Field label="Unit" value={form.unit} onChangeText={unit => setForm({ ...form, unit })} />
          <Field label="Expiry" value={form.expiryDate} placeholder="YYYY-MM-DD" onChangeText={expiryDate => setForm({ ...form, expiryDate })} />
          <Field label="Supplier" value={form.supplier} onChangeText={supplier => setForm({ ...form, supplier })} />
          <Button label="Save" onPress={save} />
          <View style={styles.gap}>
            <Button label="Cancel" variant="outline" onPress={() => setOpen(false)} />
          </View>
        </ScrollView>
      </Modal>
    </Screen>
  );
}

export function CouponsScreen() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try {
      const data = await api<{ coupons: Coupon[] }>('/meta?resource=coupons');
      setCoupons(data.coupons ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load coupons');
    }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  return (
    <Screen bare>
      <PageHeader title="Coupons" description="Manage discount codes and promotions" />
      {error ? <EmptyState title="Coupons unavailable" body={error} /> : null}
      {coupons.map(coupon => (
        <View key={coupon.id} style={[styles.card, shadow]}>
          <View style={styles.row}>
            <Text style={styles.code}>{coupon.code}</Text>
            <Text style={[styles.badge, coupon.isActive ? styles.active : styles.inactive]}>
              {coupon.isActive ? 'Active' : 'Inactive'}
            </Text>
          </View>
          <Text style={styles.meta}>{coupon.description}</Text>
          <View style={styles.row}>
            <Text style={styles.name}>
              {coupon.discountType === 'percentage' ? `${coupon.discountValue}%` : money(coupon.discountValue)} off
            </Text>
            <Text style={styles.meta}>Used {coupon.usedCount}/{coupon.maxUses}</Text>
          </View>
        </View>
      ))}
    </Screen>
  );
}

export function PaymentsScreen() {
  const [orders, setOrders] = useState<Order[]>([]);
  const load = useCallback(async () => {
    const data = await api<{ orders: Order[] }>('/orders');
    setOrders(data.orders ?? []);
  }, []);
  useFocusEffect(useCallback(() => { load().catch(() => undefined); }, [load]));
  const paid = orders.filter(order => order.paymentStatus === 'paid');
  const revenue = paid.reduce((sum, order) => sum + order.total, 0);
  return (
    <Screen bare>
      <PageHeader title="Payments" description="Payment tracking and transaction history" />
      <View style={styles.banner}>
        <Text style={styles.meta}>Total Revenue</Text>
        <Text style={styles.bannerValue}>{money(revenue)}</Text>
        <Text style={styles.meta}>{paid.length} paid transactions</Text>
      </View>
      {orders.map(order => (
        <View key={order.id} style={[styles.card, shadow]}>
          <View style={styles.row}>
            <View>
              <Text style={styles.name}>{order.orderNumber}</Text>
              <Text style={styles.meta}>{labelize(order.paymentMethod)}</Text>
            </View>
            <View style={styles.end}>
              <Text style={[styles.badge, order.paymentStatus === 'paid' ? styles.active : styles.inactive]}>
                {order.paymentStatus}
              </Text>
              <Text style={styles.name}>{money(order.total)}</Text>
            </View>
          </View>
        </View>
      ))}
    </Screen>
  );
}

export function ReportsScreen() {
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const load = useCallback(async () => {
    const data = await api<{ analytics: AnalyticsSummary }>('/meta?resource=analytics');
    setAnalytics(data.analytics);
  }, []);
  useFocusEffect(useCallback(() => { load().catch(() => undefined); }, [load]));
  return (
    <Screen bare>
      <PageHeader title="Reports" description="Sales reports and business insights" />
      {!analytics ? <Text style={styles.meta}>Loading...</Text> : null}
      <View style={[styles.card, shadow]}>
        <Text style={styles.name}>Revenue by Day</Text>
        <VBars
          data={(analytics?.revenueTrend ?? []).map(day => ({
            label: day.date.slice(5),
            value: day.revenue,
          }))}
          formatValue={cents => money(cents)}
        />
      </View>
      <View style={[styles.card, shadow]}>
        <Text style={styles.section}>Top Dishes by Revenue</Text>
        {(analytics?.popularDishes ?? []).map((dish, index) => (
          <View key={dish.name} style={styles.dish}>
            <View style={styles.rank}>
              <Text style={styles.rankText}>{index + 1}</Text>
            </View>
            <Text style={styles.dishName}>{dish.name}</Text>
            <View style={styles.end}>
              <Text style={styles.name}>{money(dish.revenue)}</Text>
              <Text style={styles.meta}>{dish.count} orders</Text>
            </View>
          </View>
        ))}
      </View>
    </Screen>
  );
}

const emptyUser = {
  email: '',
  password: 'Demo1234!',
  firstName: '',
  lastName: '',
  role: 'waiter' as UserRole,
};

export function UsersScreen() {
  const { user: actor } = useAuth();
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyUser);

  const load = useCallback(async () => {
    try {
      const data = await api<{ users: StaffUser[] }>('/users');
      setUsers(data.users ?? []);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load users');
    }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const updateRole = async (userId: string, role: UserRole) => {
    try {
      await api('/users', { method: 'PATCH', body: JSON.stringify({ userId, role }) });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const createUser = async () => {
    try {
      await api('/users', { method: 'POST', body: JSON.stringify(form) });
      setOpen(false);
      setForm(emptyUser);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Create failed');
    }
  };

  const remove = (id: string) => {
    Alert.alert('Delete this user?', '', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api(`/users?id=${id}`, { method: 'DELETE' });
            await load();
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Delete failed');
          }
        },
      },
    ]);
  };

  const creatable = roles.filter(role =>
    actor?.role === 'superadmin' ? role !== 'superadmin' : role !== 'superadmin' && role !== 'admin',
  );

  return (
    <Screen bare>
      <PageHeader
        title="User Management"
        description="Assign roles the same way as the website"
        action={<Button label="Add Staff User" onPress={() => setOpen(true)} />}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {users.map(person => (
        <View key={person.id} style={[styles.card, shadow]}>
          <View style={styles.row}>
            <View style={styles.copy}>
              <Text style={styles.name}>{person.firstName} {person.lastName}</Text>
              <Text style={styles.meta}>{person.email}</Text>
            </View>
            <Text style={styles.wallet}>${(person.walletBalance / 100).toFixed(2)}</Text>
          </View>
          <View style={styles.badges}>
            {(creatable.includes(person.role) ? creatable : [person.role, ...creatable]).map(role => (
              <Pressable key={role} onPress={() => updateRole(person.id, role)}>
                <Text style={[styles.badge, person.role === role && styles.badgeOn]}>{roleLabels[role]}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable onPress={() => remove(person.id)}>
            <Text style={styles.danger}>Delete</Text>
          </Pressable>
        </View>
      ))}
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <ScrollView contentContainerStyle={styles.modal} keyboardShouldPersistTaps="handled">
          <Text style={styles.modalTitle}>Create user</Text>
          <Field label="First name" value={form.firstName} onChangeText={firstName => setForm({ ...form, firstName })} />
          <Field label="Last name" value={form.lastName} onChangeText={lastName => setForm({ ...form, lastName })} />
          <Field label="Email" value={form.email} autoCapitalize="none" onChangeText={email => setForm({ ...form, email })} />
          <Field label="Password" value={form.password} onChangeText={password => setForm({ ...form, password })} />
          <Text style={styles.fieldLabel}>Role</Text>
          <View style={styles.badges}>
            {creatable.map(role => (
              <Pressable key={role} onPress={() => setForm({ ...form, role })}>
                <Text style={[styles.badge, form.role === role && styles.badgeOn]}>{roleLabels[role]}</Text>
              </Pressable>
            ))}
          </View>
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Button label="Create" onPress={createUser} />
          <View style={styles.gap}>
            <Button label="Cancel" variant="outline" onPress={() => setOpen(false)} />
          </View>
        </ScrollView>
      </Modal>
    </Screen>
  );
}

export function SettingsScreen() {
  const [settings, setSettings] = useState<RestaurantSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const data = await api<{ settings: RestaurantSettings }>('/meta?resource=settings');
    setSettings(data.settings);
  }, []);
  useFocusEffect(useCallback(() => { load().catch(() => undefined); }, [load]));

  const save = async () => {
    if (!settings) {
      return;
    }
    setSaving(true);
    setError('');
    try {
      const data = await api<{ settings: RestaurantSettings }>('/meta', {
        method: 'PATCH',
        body: JSON.stringify({ action: 'settings', ...settings }),
      });
      setSettings(data.settings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const set = (key: keyof RestaurantSettings, value: string) => {
    if (!settings) {
      return;
    }
    if (key === 'taxRate' || key === 'deliveryFee' || key === 'freeDeliveryThreshold') {
      setSettings({ ...settings, [key]: Number(value) });
      return;
    }
    setSettings({ ...settings, [key]: value });
  };

  return (
    <Screen bare>
      <PageHeader
        title="Settings"
        description="Restaurant configuration"
        action={<Button label={saving ? 'Saving...' : 'Save Changes'} loading={saving} onPress={save} />}
      />
      {!settings ? <Text style={styles.meta}>Loading...</Text> : null}
      {settings ? (
        <View style={[styles.card, shadow]}>
          <Field label="Restaurant Name" value={settings.name} onChangeText={value => set('name', value)} />
          <Field label="Email" value={settings.email} autoCapitalize="none" onChangeText={value => set('email', value)} />
          <Field label="Support Email" value={settings.supportEmail} autoCapitalize="none" onChangeText={value => set('supportEmail', value)} />
          <Field label="Phone" value={settings.phone} onChangeText={value => set('phone', value)} />
          <Field label="Address" value={settings.address} onChangeText={value => set('address', value)} />
          <Field label="Opening Hours" value={settings.openingHours} onChangeText={value => set('openingHours', value)} />
          <Field label="Tax Rate (e.g. 0.08)" value={String(settings.taxRate)} keyboardType="decimal-pad" onChangeText={value => set('taxRate', value)} />
          <Field label="Delivery Fee (cents)" value={String(settings.deliveryFee)} keyboardType="number-pad" onChangeText={value => set('deliveryFee', value)} />
          <Field label="Free Delivery Threshold (cents)" value={String(settings.freeDeliveryThreshold)} keyboardType="number-pad" onChangeText={value => set('freeDeliveryThreshold', value)} />
          {error ? <Text style={styles.error}>{error}</Text> : null}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  error: { color: colors.red, marginBottom: 8 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.line,
    gap: 6,
  },
  lowCard: { borderColor: '#FCA5A5' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  copy: { flex: 1 },
  name: { fontWeight: '800', color: colors.ink },
  code: { fontWeight: '800', color: colors.ink, fontSize: 18, letterSpacing: 0.4 },
  meta: { color: colors.muted },
  qty: { fontSize: 28, fontWeight: '800', color: colors.ink },
  badge: {
    overflow: 'hidden',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    fontWeight: '700',
    fontSize: 12,
    backgroundColor: colors.soft,
    color: colors.ink,
  },
  badgeOn: { backgroundColor: colors.violet, color: colors.white },
  active: { backgroundColor: colors.greenBg, color: colors.green },
  inactive: { backgroundColor: colors.soft, color: colors.muted },
  lowBadge: {
    overflow: 'hidden',
    backgroundColor: colors.redBg,
    color: colors.red,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    fontWeight: '800',
    fontSize: 12,
  },
  tools: { flexDirection: 'row', gap: 16 },
  tool: { color: colors.violet, fontWeight: '800' },
  danger: { color: colors.red, fontWeight: '800' },
  banner: {
    backgroundColor: colors.soft,
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
  },
  bannerValue: { fontSize: 32, fontWeight: '800', color: colors.ink, marginVertical: 4 },
  end: { alignItems: 'flex-end', gap: 4 },
  section: { fontWeight: '800', color: colors.ink, fontSize: 16, marginBottom: 8 },
  dish: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  dishName: { flex: 1, fontWeight: '700', color: colors.ink },
  rank: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: { color: colors.violet, fontWeight: '800' },
  wallet: {
    overflow: 'hidden',
    backgroundColor: colors.soft,
    color: colors.ink,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
    fontWeight: '800',
  },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  modal: { padding: 20, paddingBottom: 48, backgroundColor: colors.bg },
  modalTitle: { fontSize: 22, fontWeight: '800', color: colors.ink, marginBottom: 12 },
  fieldLabel: { fontWeight: '700', color: colors.ink, marginBottom: 6 },
  gap: { marginTop: 8 },
});
