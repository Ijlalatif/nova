import React, { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api } from '../api/client';
import type { MenuItem } from '../api/types';
import { DishCard } from '../components/DishCard';
import { CardGrid, EmptyState, Screen } from '../components/ui';
import { BackButton } from '../navigation/AppNavigator';
import type { RootStackParamList } from '../navigation/types';
import { unitPrice } from '../lib/format';
import { useAuth } from '../store/auth';
import { useCart } from '../store/cart';
import { StyleSheet, Text } from 'react-native';
import { colors } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Favorites'>;

export function FavoritesScreen({ navigation }: Props) {
  const { user, favoriteIds } = useAuth();
  const { add } = useCart();
  const [items, setItems] = useState<MenuItem[]>([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!user) {
      return;
    }
    try {
      const data = await api<{ items: MenuItem[] }>('/menu?categories=0');
      const ids = new Set(favoriteIds);
      setItems((data.items ?? []).filter(item => ids.has(item.id)));
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load favorites');
    }
  }, [favoriteIds, user]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <Screen>
      <BackButton onPress={() => navigation.goBack()} />
      <Text style={styles.title}>Favorites</Text>
      {!user ? (
        <EmptyState
          title="Sign in to see favorites"
          body="Hearts you tap are stored on your Savora account."
          action="Sign in"
          onAction={() => navigation.navigate('Login')}
        />
      ) : error ? (
        <EmptyState title="Could not load favorites" body={error} action="Retry" onAction={load} />
      ) : items.length === 0 ? (
        <EmptyState title="No favorites yet" body="Open a dish and tap the heart. It stays in sync with your account." />
      ) : (
        <CardGrid>
          {items.map(item => (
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
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 32, fontWeight: '800', color: colors.ink, marginBottom: 16 },
});
