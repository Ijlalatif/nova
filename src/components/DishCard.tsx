import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import type { MenuItem } from '../api/types';
import { imageUri, money, unitPrice } from '../lib/format';
import { colors, shadow } from '../theme';

export function DishCard({
  item,
  symbol,
  onPress,
  onAdd,
}: {
  item: MenuItem;
  symbol: string;
  onPress: () => void;
  onAdd: () => void;
}) {
  const [failed, setFailed] = useState(false);
  const uri = imageUri(item.image);
  const price = unitPrice(item, item.sizes[0]?.id, []);
  return (
    <Pressable onPress={onPress} style={[styles.card, shadow]}>
      <View style={styles.media}>
        {uri && !failed ? (
          <Image
            source={{ uri }}
            style={styles.image}
            onError={() => setFailed(true)}
          />
        ) : (
          <View style={styles.fallback}>
            <Text style={styles.fallbackText}>{item.name.slice(0, 1)}</Text>
          </View>
        )}
        {item.isPopular ? (
          <View style={[styles.tag, styles.tagLeft]}>
            <Text style={styles.tagText}>Popular</Text>
          </View>
        ) : null}
        {item.discountPercent ? (
          <View style={[styles.tag, styles.tagRight]}>
            <Text style={styles.tagText}>-{item.discountPercent}%</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.desc} numberOfLines={2}>
          {item.description}
        </Text>
        <View style={styles.metaRow}>
          <Text style={styles.meta}>{item.prepTimeMinutes} min</Text>
          <Text style={styles.star}>★ 4.8</Text>
        </View>
        <View style={styles.row}>
          <View>
            <Text style={styles.price}>{money(price, symbol)}</Text>
            {item.discountPercent ? (
              <Text style={styles.was}>{money(item.basePrice, symbol)}</Text>
            ) : null}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Add ${item.name}`}
            onPress={onAdd}
            style={styles.add}>
            <Text style={styles.addText}>+</Text>
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.line,
  },
  media: { height: 176, backgroundColor: colors.soft },
  image: { width: '100%', height: '100%' },
  fallback: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  fallbackText: { fontSize: 42, fontWeight: '800', color: colors.violet },
  tag: {
    position: 'absolute',
    top: 10,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  tagLeft: { left: 10, backgroundColor: colors.violet },
  tagRight: { right: 10, backgroundColor: colors.green },
  tagText: { color: colors.white, fontSize: 11, fontWeight: '800' },
  body: { padding: 14 },
  name: { fontSize: 16, fontWeight: '800', color: colors.ink },
  desc: { marginTop: 4, color: colors.muted, fontSize: 13, lineHeight: 18, minHeight: 36 },
  metaRow: {
    marginTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  meta: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  star: { color: colors.gold, fontSize: 12, fontWeight: '800' },
  row: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  price: { color: colors.violet, fontSize: 16, fontWeight: '800' },
  was: {
    color: colors.muted,
    fontSize: 12,
    textDecorationLine: 'line-through',
  },
  add: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.violet,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addText: { color: colors.white, fontSize: 22, fontWeight: '700', marginTop: -2 },
});
