import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { siteJson } from '../../api/client';
import type { Restaurant, StaffUser } from '../../api/types';
import { Button, Field, Screen } from '../../components/ui';
import { colors, shadow } from '../../theme';
import { PageHeader } from './PageHeader';

const emptyForm = {
  name: '',
  cuisine: '',
  city: '',
  address: '',
  phone: '',
  description: '',
};

const emptyAdmin = {
  firstName: '',
  lastName: '',
  email: '',
  password: 'Demo1234!',
};

export function RestaurantsScreen() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [admins, setAdmins] = useState<StaffUser[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [adminFor, setAdminFor] = useState<string | null>(null);
  const [adminForm, setAdminForm] = useState(emptyAdmin);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await siteJson<{ restaurants?: Restaurant[]; error?: string }>('/api/restaurants');
      setRestaurants(data.restaurants ?? []);
      setError(data.error && !(data.restaurants ?? []).length ? data.error : '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load restaurants');
    }
    try {
      const people = await siteJson<{ users?: StaffUser[] }>('/api/users');
      setAdmins((people.users ?? []).filter(person => person.role === 'admin'));
    } catch {
      setAdmins([]);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const create = async () => {
    setBusy(true);
    setError('');
    try {
      await siteJson('/api/restaurants', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setForm(emptyForm);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add the restaurant');
    } finally {
      setBusy(false);
    }
  };

  const createAdmin = async (restaurantId: string) => {
    setBusy(true);
    setError('');
    try {
      await siteJson('/api/v1/users', {
        method: 'POST',
        body: JSON.stringify({ ...adminForm, role: 'admin', restaurantId }),
      });
      setAdminFor(null);
      setAdminForm(emptyAdmin);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the admin');
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (restaurant: Restaurant) => {
    try {
      await siteJson('/api/restaurants', {
        method: 'PATCH',
        body: JSON.stringify({ id: restaurant.id, isActive: !restaurant.isActive }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update the restaurant');
    }
  };

  return (
    <Screen bare>
      <PageHeader
        title="Restaurants"
        description="Add restaurants and give each one an admin. That admin runs the restaurant’s menu, staff, and orders."
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={[styles.form, shadow]}>
        <Field label="Restaurant name" value={form.name} onChangeText={name => setForm({ ...form, name })} />
        <Field label="Cuisine" value={form.cuisine} placeholder="Pakistani, Chinese..." onChangeText={cuisine => setForm({ ...form, cuisine })} />
        <Field label="City" value={form.city} onChangeText={city => setForm({ ...form, city })} />
        <Field label="Phone" value={form.phone} onChangeText={phone => setForm({ ...form, phone })} />
        <Field label="Address" value={form.address} onChangeText={address => setForm({ ...form, address })} />
        <Field label="Short description" value={form.description} onChangeText={description => setForm({ ...form, description })} />
        <Button label="Add restaurant" loading={busy} onPress={create} />
      </View>
      {restaurants.map(restaurant => {
        const owners = admins.filter(admin => admin.restaurantId === restaurant.id);
        return (
          <View key={restaurant.id} style={[styles.card, shadow]}>
            <View style={styles.row}>
              <View style={styles.copy}>
                <Text style={styles.name}>{restaurant.name}</Text>
                <Text style={styles.meta}>
                  {[restaurant.cuisine, restaurant.city, restaurant.address].filter(Boolean).join(' · ')}
                </Text>
              </View>
              <Text style={restaurant.isActive ? styles.open : styles.hidden}>
                {restaurant.isActive ? 'Open' : 'Hidden'}
              </Text>
            </View>
            <Pressable onPress={() => toggle(restaurant)}>
              <Text style={styles.link}>{restaurant.isActive ? 'Hide' : 'Show'}</Text>
            </Pressable>
            <Text style={styles.admins}>Admins</Text>
            {owners.length === 0 ? <Text style={styles.meta}>No admin yet.</Text> : null}
            {owners.map(admin => (
              <Text key={admin.id} style={styles.meta}>
                {admin.firstName} {admin.lastName} — {admin.email}
              </Text>
            ))}
            {adminFor === restaurant.id ? (
              <View style={styles.adminForm}>
                <Field label="First name" value={adminForm.firstName} onChangeText={firstName => setAdminForm({ ...adminForm, firstName })} />
                <Field label="Last name" value={adminForm.lastName} onChangeText={lastName => setAdminForm({ ...adminForm, lastName })} />
                <Field label="Email" value={adminForm.email} autoCapitalize="none" onChangeText={email => setAdminForm({ ...adminForm, email })} />
                <Field label="Password" value={adminForm.password} onChangeText={password => setAdminForm({ ...adminForm, password })} />
                <Button label="Create admin" loading={busy} onPress={() => createAdmin(restaurant.id)} />
                <Button label="Cancel" variant="ghost" onPress={() => setAdminFor(null)} />
              </View>
            ) : (
              <Button label="Add admin" variant="outline" onPress={() => setAdminFor(restaurant.id)} />
            )}
          </View>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  error: { color: colors.red, marginBottom: 8 },
  form: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.line,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.line,
    gap: 6,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  copy: { flex: 1 },
  name: { fontSize: 18, fontWeight: '800', color: colors.ink },
  meta: { color: colors.muted },
  open: { color: colors.green, fontWeight: '800' },
  hidden: { color: colors.muted, fontWeight: '800' },
  link: { color: colors.violet, fontWeight: '800' },
  admins: { marginTop: 8, fontWeight: '800', color: colors.ink },
  adminForm: { marginTop: 8, gap: 4 },
});
