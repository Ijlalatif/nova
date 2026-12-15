import React, { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../api/client';
import type { MenuCategory, MenuItem } from '../api/types';
import { DishCard } from '../components/DishCard';
import {
  BrandHeader,
  CardGrid,
  EmptyState,
  Pill,
  Screen,
} from '../components/ui';
import { unitPrice } from '../lib/format';
import { useAppNav } from '../navigation/types';
import { useCart } from '../store/cart';
import { takeMenuCategory } from '../store/menuFilter';
import { selectedRestaurant } from '../store/restaurant';
import { colors } from '../theme';

export function MenuScreen() {
  const navigation = useAppNav();
  const { add } = useCart();
  const [items, setItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [categoryId, setCategoryId] = useState('all');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      const restaurant = selectedRestaurant();
      const restaurantQuery = restaurant.id ? `&restaurantId=${restaurant.id}` : '';
      const data = await api<{ items: MenuItem[]; categories?: MenuCategory[] }>(
        `/menu?categories=1${restaurantQuery}`,
      );
      setItems(data.items ?? []);
      setCategories(
        [...(data.categories ?? [])].sort((a, b) => a.sortOrder - b.sortOrder),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the menu');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      const chosen = takeMenuCategory();
      if (chosen !== 'all') {
        setCategoryId(chosen);
      }
      load();
    }, [load]),
  );

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    return items.filter(item => {
      const categoryOk = categoryId === 'all' || item.categoryId === categoryId;
      const text = `${item.name} ${item.description} ${item.tags.join(' ')}`.toLowerCase();
      return categoryOk && (!query || text.includes(query));
    });
  }, [items, categoryId, search]);

  return (
    <Screen
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        load().finally(() => setRefreshing(false));
      }}>
      <BrandHeader
        title="Menu"
        subtitle={
          selectedRestaurant().name
            ? selectedRestaurant().name
            : 'The same dishes as Savora on the web'
        }
      />
      <TextInput
        value={search}
        onChangeText={setSearch}
        placeholder="Search dishes"
        placeholderTextColor="#A39BB4"
        style={styles.search}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filters}>
        <Pill
          label="All"
          active={categoryId === 'all'}
          onPress={() => setCategoryId('all')}
        />
        {categories.map(category => (
          <Pill
            key={category.id}
            label={category.name}
            active={categoryId === category.id}
            onPress={() => setCategoryId(category.id)}
          />
        ))}
      </ScrollView>
      <View style={styles.list}>
        {error ? (
          <EmptyState title="Menu unavailable" body={error} action="Retry" onAction={load} />
        ) : visible.length === 0 ? (
          <EmptyState title="No dishes" body="Try another category or search." />
        ) : (
          <CardGrid>
            {visible.map(item => (
              <DishCard
                key={item.id}
                item={item}
                symbol="$"
                onPress={() => navigation.navigate('Dish', { id: item.id })}
                onAdd={() =>
                  add({
                    menuItemId: item.id,
                    name: item.name,
                    image: item.image,
                    quantity: 1,
                    sizeId: item.sizes[0]?.id,
                    sizeName: item.sizes[0]?.name,
                    addonIds: [],
                    addonSummary: '',
                    unitPrice: unitPrice(item, item.sizes[0]?.id, []),
                  })
                }
              />
            ))}
          </CardGrid>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: {
    minHeight: 52,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 16,
    color: colors.ink,
    fontSize: 16,
  },
  filters: { gap: 8, paddingVertical: 14 },
  list: { marginTop: 4 },
});
