import React, { useCallback, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../../api/client';
import type { MenuCategory, MenuItem } from '../../api/types';
import { Button, Field, Screen } from '../../components/ui';
import { imageUri, money } from '../../lib/format';
import { colors, shadow } from '../../theme';
import { PageHeader } from './PageHeader';

const emptyForm = {
  name: '',
  description: '',
  image: '',
  basePrice: '999',
  categoryId: '',
  prepTimeMinutes: '15',
  isAvailable: true,
  isPopular: false,
  isFeatured: false,
  tags: '',
};

export function ManageMenuScreen() {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api<{ items: MenuItem[]; categories?: MenuCategory[] }>('/menu?all=1&categories=1');
      setItems(data.items ?? []);
      setCategories(data.categories ?? []);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the menu');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyForm, categoryId: categories[0]?.id ?? '' });
    setOpen(true);
  };

  const openEdit = (item: MenuItem) => {
    setEditing(item);
    setForm({
      name: item.name,
      description: item.description,
      image: item.image,
      basePrice: String(item.basePrice),
      categoryId: item.categoryId,
      prepTimeMinutes: String(item.prepTimeMinutes),
      isAvailable: item.isAvailable,
      isPopular: item.isPopular,
      isFeatured: item.isFeatured,
      tags: item.tags.join(', '),
    });
    setOpen(true);
  };

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const payload = {
        name: form.name,
        description: form.description,
        image: form.image,
        basePrice: Number(form.basePrice),
        categoryId: form.categoryId,
        prepTimeMinutes: Number(form.prepTimeMinutes),
        isAvailable: form.isAvailable,
        isPopular: form.isPopular,
        isFeatured: form.isFeatured,
        tags: form.tags.split(',').map(tag => tag.trim()).filter(Boolean),
        sizes: editing?.sizes ?? [],
        addons: editing?.addons ?? [],
      };
      await api(editing ? `/menu/${editing.id}` : '/menu', {
        method: editing ? 'PATCH' : 'POST',
        body: JSON.stringify(payload),
      });
      setOpen(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const remove = (id: string) => {
    Alert.alert('Delete this menu item?', '', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api(`/menu/${id}`, { method: 'DELETE' });
            await load();
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Delete failed');
          }
        },
      },
    ]);
  };

  const toggleAvailability = async (item: MenuItem, isAvailable: boolean) => {
    try {
      await api(`/menu/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isAvailable }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update availability');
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
        title="Menu Management"
        description="Create, edit, and manage dishes"
        action={<Button label="Add Item" onPress={openCreate} />}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {items.map(item => {
        const uri = imageUri(item.image);
        return (
          <View key={item.id} style={[styles.card, shadow]}>
            {uri ? <Image source={{ uri }} style={styles.photo} /> : <View style={styles.photo} />}
            <View style={styles.copy}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.price}>{money(item.basePrice)}</Text>
              <View style={styles.badges}>
                {item.isPopular ? <Text style={styles.badge}>Popular</Text> : null}
                {item.isFeatured ? <Text style={[styles.badge, styles.badgeOn]}>Featured</Text> : null}
              </View>
              <View style={styles.switchRow}>
                <Switch
                  value={item.isAvailable}
                  onValueChange={value => toggleAvailability(item, value)}
                />
                <Text style={styles.meta}>{item.isAvailable ? 'Available' : 'Unavailable'}</Text>
              </View>
              <View style={styles.tools}>
                <Pressable onPress={() => openEdit(item)}>
                  <Text style={styles.tool}>Edit</Text>
                </Pressable>
                <Pressable onPress={() => remove(item.id)}>
                  <Text style={styles.danger}>Delete</Text>
                </Pressable>
              </View>
            </View>
          </View>
        );
      })}
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <ScrollView contentContainerStyle={styles.modal} keyboardShouldPersistTaps="handled">
          <Text style={styles.modalTitle}>{editing ? 'Edit Menu Item' : 'New Menu Item'}</Text>
          <Field label="Name" value={form.name} onChangeText={name => setForm({ ...form, name })} />
          <Field
            label="Description"
            value={form.description}
            onChangeText={description => setForm({ ...form, description })}
            multiline
          />
          <Field label="Image URL" value={form.image} onChangeText={image => setForm({ ...form, image })} autoCapitalize="none" />
          <Field
            label="Price (cents)"
            value={form.basePrice}
            keyboardType="number-pad"
            onChangeText={basePrice => setForm({ ...form, basePrice })}
          />
          <Field
            label="Prep (min)"
            value={form.prepTimeMinutes}
            keyboardType="number-pad"
            onChangeText={prepTimeMinutes => setForm({ ...form, prepTimeMinutes })}
          />
          <Text style={styles.fieldLabel}>Category</Text>
          <View style={styles.badges}>
            {categories.map(category => (
              <Pressable key={category.id} onPress={() => setForm({ ...form, categoryId: category.id })}>
                <Text style={[styles.badge, form.categoryId === category.id && styles.badgeOn]}>
                  {category.name}
                </Text>
              </Pressable>
            ))}
          </View>
          <Field label="Tags (comma separated)" value={form.tags} onChangeText={tags => setForm({ ...form, tags })} />
          <Flag label="Available" value={form.isAvailable} onChange={isAvailable => setForm({ ...form, isAvailable })} />
          <Flag label="Popular" value={form.isPopular} onChange={isPopular => setForm({ ...form, isPopular })} />
          <Flag label="Featured" value={form.isFeatured} onChange={isFeatured => setForm({ ...form, isFeatured })} />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Button label={saving ? 'Saving...' : 'Save'} loading={saving} onPress={save} />
          <View style={styles.cancel}>
            <Button label="Cancel" variant="outline" onPress={() => setOpen(false)} />
          </View>
        </ScrollView>
      </Modal>
    </Screen>
  );
}

function Flag({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  return (
    <View style={styles.switchRow}>
      <Switch value={value} onValueChange={onChange} />
      <Text style={styles.meta}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  error: { color: colors.red, marginBottom: 8 },
  card: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.line,
  },
  photo: { width: 80, height: 80, borderRadius: 14, backgroundColor: colors.soft },
  copy: { flex: 1, gap: 4 },
  name: { fontWeight: '800', color: colors.ink, fontSize: 16 },
  price: { color: colors.violet, fontWeight: '800' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  badge: {
    overflow: 'hidden',
    backgroundColor: colors.soft,
    color: colors.ink,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    fontSize: 12,
    fontWeight: '700',
  },
  badgeOn: { backgroundColor: colors.violet, color: colors.white },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  meta: { color: colors.muted },
  tools: { flexDirection: 'row', gap: 16, marginTop: 4 },
  tool: { color: colors.violet, fontWeight: '800' },
  danger: { color: colors.red, fontWeight: '800' },
  modal: { padding: 20, paddingBottom: 40, backgroundColor: colors.bg },
  modalTitle: { fontSize: 22, fontWeight: '800', color: colors.ink, marginBottom: 12 },
  fieldLabel: { marginBottom: 6, fontWeight: '700', color: colors.ink },
  cancel: { marginTop: 8 },
});
