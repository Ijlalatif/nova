import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Button, EmptyState, QtyStepper, Screen } from '../components/ui';
import { BackButton } from '../navigation/AppNavigator';
import { imageUri, money } from '../lib/format';
import { useCart } from '../store/cart';
import { colors, shadow } from '../theme';

export function CartScreen({
  navigation,
}: {
  navigation: { goBack: () => void; navigate: (name: 'Checkout') => void };
}) {
  const { lines, setQty, remove, subtotal } = useCart();
  return (
    <Screen
      footer={
        lines.length ? (
          <View style={styles.footer}>
            <View>
              <Text style={styles.footerLabel}>Subtotal</Text>
              <Text style={styles.footerPrice}>{money(subtotal)}</Text>
            </View>
            <View style={styles.footerBtn}>
              <Button label="Checkout" onPress={() => navigation.navigate('Checkout')} />
            </View>
          </View>
        ) : null
      }>
      <BackButton onPress={() => navigation.goBack()} />
      <Text style={styles.title}>Your bag</Text>
      <Text style={styles.sub}>Tax, delivery, and coupons are confirmed at checkout.</Text>
      {lines.length === 0 ? (
        <EmptyState
          title="Your bag is empty"
          body="Add a dish from the menu. It uses the same prices as the website."
          action="Browse menu"
          onAction={() => navigation.goBack()}
        />
      ) : (
        lines.map(line => {
          const uri = imageUri(line.image);
          return (
            <View key={line.key} style={[styles.line, shadow]}>
              {uri ? <Image source={{ uri }} style={styles.thumb} /> : <View style={styles.thumb} />}
              <View style={styles.copy}>
                <Text style={styles.name}>{line.name}</Text>
                <Text style={styles.meta}>
                  {[line.sizeName, line.addonSummary].filter(Boolean).join(' · ') || 'Regular'}
                </Text>
                <Text style={styles.price}>{money(line.unitPrice * line.quantity)}</Text>
                <View style={styles.actions}>
                  <QtyStepper
                    value={line.quantity}
                    onChange={next => setQty(line.key, next)}
                  />
                  <Pressable onPress={() => remove(line.key)}>
                    <Text style={styles.remove}>Remove</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          );
        })
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 32, fontWeight: '800', color: colors.ink },
  sub: { marginTop: 6, marginBottom: 16, color: colors.muted },
  line: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.line,
  },
  thumb: { width: 84, height: 84, borderRadius: 16, backgroundColor: colors.soft },
  copy: { flex: 1 },
  name: { fontWeight: '800', fontSize: 16, color: colors.ink },
  meta: { marginTop: 2, color: colors.muted, fontSize: 13 },
  price: { marginTop: 6, color: colors.violet, fontWeight: '800' },
  actions: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  remove: { color: colors.red, fontWeight: '700' },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  footerLabel: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  footerPrice: { color: colors.ink, fontSize: 20, fontWeight: '800' },
  footerBtn: { flex: 1 },
});
