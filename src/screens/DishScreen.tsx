import React, { useCallback, useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api } from '../api/client';
import type { MenuItem } from '../api/types';
import {
  Button,
  Pill,
  QtyStepper,
  Screen,
} from '../components/ui';
import { BackButton } from '../navigation/AppNavigator';
import type { RootStackParamList } from '../navigation/types';
import { imageUri, money, unitPrice } from '../lib/format';
import { useAuth } from '../store/auth';
import { useCart } from '../store/cart';
import { colors, shadow } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Dish'>;

export function DishScreen({ route, navigation }: Props) {
  const { user, favoriteIds, toggleFavorite } = useAuth();
  const { add } = useCart();
  const [item, setItem] = useState<MenuItem | null>(null);
  const [error, setError] = useState('');
  const [sizeId, setSizeId] = useState<string | undefined>();
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const [qty, setQty] = useState(1);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      const data = await api<{ item: MenuItem }>(`/menu/${route.params.id}`);
      setItem(data.item);
      setSizeId(current => current ?? data.item.sizes[0]?.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Dish not found');
    }
  }, [route.params.id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const price = item ? unitPrice(item, sizeId, addonIds) : 0;
  const loved = item ? favoriteIds.includes(item.id) : false;
  const uri = imageUri(item?.image);

  const onFavorite = async () => {
    if (!user) {
      navigation.navigate('Login');
      return;
    }
    if (!item) {
      return;
    }
    try {
      await toggleFavorite(item.id);
    } catch (err) {
      Alert.alert('Favorite', err instanceof Error ? err.message : 'Could not update');
    }
  };

  return (
    <Screen
      footer={
        item ? (
          <Button
            label={`Add ${qty} · ${money(price * qty)}`}
            onPress={() => {
              const size = item.sizes.find(entry => entry.id === sizeId);
              const addons = item.addons.filter(entry => addonIds.includes(entry.id));
              add({
                menuItemId: item.id,
                name: item.name,
                image: item.image,
                quantity: qty,
                sizeId: size?.id,
                sizeName: size?.name,
                addonIds,
                addonSummary: addons.map(entry => entry.name).join(', '),
                unitPrice: price,
              });
              navigation.navigate('Cart');
            }}
          />
        ) : null
      }>
      <BackButton onPress={() => navigation.goBack()} />
      {!item ? (
        <Text style={styles.error}>{error || 'Loading dish…'}</Text>
      ) : (
        <View>
          <View style={[styles.media, shadow]}>
            {uri && !failed ? (
              <Image source={{ uri }} style={styles.image} onError={() => setFailed(true)} />
            ) : (
              <View style={styles.imageFallback}>
                <Text style={styles.letter}>{item.name.slice(0, 1)}</Text>
              </View>
            )}
          </View>
          <View style={styles.titleRow}>
            <View style={styles.titleCopy}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.price}>{money(price)}</Text>
            </View>
            <Pressable onPress={onFavorite} style={styles.heart}>
              <Text style={[styles.heartText, loved && styles.heartOn]}>
                {loved ? '♥' : '♡'}
              </Text>
            </Pressable>
          </View>
          <Text style={styles.desc}>{item.description}</Text>
          <Text style={styles.meta}>
            {item.prepTimeMinutes} min
            {item.tags.length ? ` · ${item.tags.join(' · ')}` : ''}
          </Text>
          {item.sizes.length > 0 ? (
            <View style={styles.block}>
              <Text style={styles.label}>Size</Text>
              <View style={styles.pills}>
                {item.sizes.map(size => (
                  <Pill
                    key={size.id}
                    label={`${size.name}${size.priceModifier ? ` +${money(size.priceModifier)}` : ''}`}
                    active={sizeId === size.id}
                    onPress={() => setSizeId(size.id)}
                  />
                ))}
              </View>
            </View>
          ) : null}
          {item.addons.length > 0 ? (
            <View style={styles.block}>
              <Text style={styles.label}>Add-ons</Text>
              <View style={styles.pills}>
                {item.addons.map(addon => {
                  const active = addonIds.includes(addon.id);
                  return (
                    <Pill
                      key={addon.id}
                      label={`${addon.name} +${money(addon.price)}`}
                      active={active}
                      onPress={() =>
                        setAddonIds(current =>
                          active
                            ? current.filter(id => id !== addon.id)
                            : [...current, addon.id],
                        )
                      }
                    />
                  );
                })}
              </View>
            </View>
          ) : null}
          <View style={styles.qtyRow}>
            <Text style={styles.label}>Quantity</Text>
            <QtyStepper value={qty} onChange={next => setQty(Math.max(1, Math.min(99, next)))} />
          </View>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  media: {
    height: 280,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: colors.soft,
  },
  image: { width: '100%', height: '100%' },
  imageFallback: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  letter: { fontSize: 72, fontWeight: '800', color: colors.violet },
  titleRow: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  titleCopy: { flex: 1 },
  name: { fontSize: 28, fontWeight: '800', color: colors.ink },
  price: { marginTop: 4, color: colors.violet, fontSize: 20, fontWeight: '800' },
  heart: {
    width: 46,
    height: 46,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heartText: { fontSize: 22, color: colors.muted },
  heartOn: { color: colors.red },
  desc: { marginTop: 10, color: colors.muted, fontSize: 16, lineHeight: 23 },
  meta: { marginTop: 8, color: colors.ink, fontWeight: '600' },
  block: { marginTop: 18 },
  label: { fontWeight: '800', color: colors.ink, marginBottom: 8 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  qtyRow: {
    marginTop: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  error: { color: colors.muted, marginTop: 20 },
});
