import React, { useCallback, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api, siteJson } from '../api/client';
import type { MenuCategory, MenuItem, Restaurant, RestaurantSettings } from '../api/types';
import { DishCard } from '../components/DishCard';
import {
  BrandHeader,
  Button,
  CardGrid,
  EmptyState,
  Screen,
  SectionTitle,
  useResponsive,
} from '../components/ui';
import { useAppNav } from '../navigation/types';
import {
  fallbackSettings,
  imageUri,
  testimonials,
  unitPrice,
} from '../lib/format';
import { useCart } from '../store/cart';
import { chooseMenuCategory } from '../store/menuFilter';
import { chooseRestaurant } from '../store/restaurant';
import { colors, shadow } from '../theme';

export function HomeScreen() {
  const navigation = useAppNav();
  const { add } = useCart();
  const { isTablet } = useResponsive();
  const [items, setItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [settings, setSettings] = useState(fallbackSettings);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      const [featured, config] = await Promise.all([
        api<{ items: MenuItem[]; categories?: MenuCategory[] }>(
          '/menu?categories=1&featured=1',
        ),
        api<{ settings: RestaurantSettings }>('/meta?resource=settings').catch(
          () => ({ settings: fallbackSettings }),
        ),
      ]);
      let nextItems = featured.items ?? [];
      let nextCategories = featured.categories ?? [];
      if (nextItems.length === 0) {
        const all = await api<{ items: MenuItem[]; categories?: MenuCategory[] }>(
          '/menu?categories=1',
        );
        nextItems = (all.items ?? [])
          .filter(item => item.isPopular)
          .concat(all.items ?? [])
          .filter(
            (item, index, list) =>
              list.findIndex(entry => entry.id === item.id) === index,
          )
          .slice(0, 6);
        nextCategories = all.categories ?? nextCategories;
      }
      setItems(nextItems);
      setCategories(
        [...nextCategories].sort((a, b) => a.sortOrder - b.sortOrder),
      );
      setSettings({ ...fallbackSettings, ...config.settings });
      const places = await siteJson<{ restaurants?: Restaurant[] }>('/api/restaurants').catch(() => ({
        restaurants: [] as Restaurant[],
      }));
      setRestaurants((places.restaurants ?? []).filter(place => place.isActive !== false));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load Savora');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const symbol = settings.currencySymbol || '$';

  return (
    <Screen
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        load().finally(() => setRefreshing(false));
      }}>
      <BrandHeader subtitle={settings.tagline} />
      <View style={[styles.hero, isTablet && styles.heroWide]}>
        <View style={styles.orbA} />
        <View style={styles.orbB} />
        <View style={styles.heroCopy}>
          <View style={styles.eyebrow}>
            <Text style={styles.eyebrowText}>Premium Dining Experience</Text>
          </View>
          <Text style={styles.heroTitle}>
            Taste the{'\n'}
            <Text style={styles.heroAccent}>Extraordinary</Text>
          </Text>
          <Text style={styles.heroBody}>
            {settings.tagline}. Order dine-in, takeaway, or delivery with the same menu and live tracking as the website.
          </Text>
          <View style={styles.heroActions}>
            <View style={styles.heroBtn}>
              <Button
                label="Explore menu"
                onPress={() => navigation.navigate('Tabs', { screen: 'Menu' })}
              />
            </View>
            <View style={styles.heroBtn}>
              <Button
                label="Create account"
                variant="outline"
                onPress={() => navigation.navigate('Signup')}
              />
            </View>
          </View>
          <View style={styles.modes}>
            {['Dine-in', 'Takeaway', 'Delivery'].map(mode => (
              <View key={mode} style={styles.mode}>
                <Text style={styles.modeText}>{mode}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>
      {error ? <EmptyState title="Menu unavailable" body={error} action="Retry" onAction={load} /> : null}
      {restaurants.length > 0 ? (
        <>
          <SectionTitle title="Restaurants" />
          <Text style={styles.placeHint}>Pick a restaurant, then order dine-in, takeaway, or delivery.</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.places}>
            {restaurants.map(place => (
              <Pressable
                key={place.id}
                style={[styles.place, shadow]}
                onPress={() => {
                  chooseRestaurant(place.id, place.name);
                  navigation.navigate('Tabs', { screen: 'Menu' });
                }}>
                <Text style={styles.placeName}>{place.name}</Text>
                <Text style={styles.placeMeta}>
                  {[place.cuisine, place.city].filter(Boolean).join(' · ') || place.address}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </>
      ) : null}
      <SectionTitle
        title="Featured dishes"
        action="View all"
        onAction={() => navigation.navigate('Tabs', { screen: 'Menu' })}
      />
      {items.length === 0 && !error ? (
        <EmptyState
          title="Menu is syncing"
          body="Connect the restaurant and the dishes from the website will show up here."
        />
      ) : (
        <CardGrid>
          {items.map(item => (
            <DishCard
              key={item.id}
              item={item}
              symbol={symbol}
              onPress={() => navigation.navigate('Dish', { id: item.id })}
              onAdd={() =>
                add({
                  menuItemId: item.id,
                  name: item.name,
                  image: item.image,
                  sizeId: item.sizes[0]?.id,
                  sizeName: item.sizes[0]?.name,
                  addonIds: [],
                  addonSummary: '',
                  unitPrice: unitPrice(item, item.sizes[0]?.id, []),
                  quantity: 1,
                })
              }
            />
          ))}
        </CardGrid>
      )}
      <SectionTitle title="Categories" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cats}>
        {categories.map(category => {
          const uri = imageUri(category.image);
          return (
            <Pressable
              key={category.id}
              onPress={() => {
                chooseMenuCategory(category.id);
                navigation.navigate('Tabs', { screen: 'Menu' });
              }}
              style={styles.cat}>
              <View style={[styles.catImageWrap, shadow]}>
                {uri ? (
                  <Image source={{ uri }} style={styles.catImage} />
                ) : (
                  <View style={styles.catImage} />
                )}
              </View>
              <Text style={styles.catName} numberOfLines={1}>
                {category.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <SectionTitle title="What our guests say" />
      <CardGrid min={260}>
        {testimonials.map(quote => (
          <View key={quote.name} style={[styles.quote, shadow]}>
            <Text style={styles.stars}>★★★★★</Text>
            <Text style={styles.quoteText}>{quote.text}</Text>
            <Text style={styles.quoteName}>{quote.name}</Text>
            <Text style={styles.quoteRole}>{quote.role}</Text>
          </View>
        ))}
      </CardGrid>
      <SectionTitle title="Visit Savora" />
      <View style={[styles.visit, shadow]}>
        <View style={styles.visitBanner}>
          <Text style={styles.visitKicker}>Open daily</Text>
          <Text style={styles.visitTitle}>Come taste the extraordinary</Text>
          <Text style={styles.visitHours}>{settings.openingHours}</Text>
        </View>
        <View style={styles.visitBody}>
          <View style={styles.visitGrid}>
            <VisitTile label="Phone" value={settings.phone} />
            <VisitTile label="Email" value={settings.email} />
          </View>
          <View style={styles.addressTile}>
            <Text style={styles.tileLabel}>Address</Text>
            <Text style={styles.tileValue}>{settings.address}</Text>
          </View>
          <Button
            label="Contact the restaurant"
            onPress={() => navigation.navigate('Contact')}
          />
        </View>
      </View>
    </Screen>
  );
}

function VisitTile({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.tile}>
      <Text style={styles.tileLabel}>{label}</Text>
      <Text style={styles.tileValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: 28,
    backgroundColor: colors.surface,
    padding: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.line,
  },
  heroWide: { padding: 36 },
  orbA: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: '#EDE9FE',
    top: -70,
    right: -40,
  },
  orbB: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#E0E7FF',
    bottom: -60,
    left: -30,
  },
  heroCopy: { maxWidth: 640 },
  eyebrow: {
    alignSelf: 'flex-start',
    backgroundColor: colors.soft,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#DDD6FE',
  },
  eyebrowText: { color: colors.violetDeep, fontWeight: '700', fontSize: 12 },
  heroTitle: {
    marginTop: 14,
    color: colors.ink,
    fontSize: 40,
    lineHeight: 46,
    fontWeight: '800',
  },
  heroAccent: { color: colors.violet },
  heroBody: { marginTop: 12, color: colors.muted, fontSize: 16, lineHeight: 23 },
  heroActions: { marginTop: 18, flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  placeHint: { color: colors.muted, marginTop: -6, marginBottom: 10 },
  places: { gap: 10, paddingBottom: 4 },
  place: {
    width: 220,
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.line,
  },
  placeName: { fontWeight: '800', fontSize: 16, color: colors.ink },
  placeMeta: { marginTop: 4, color: colors.muted },
  heroBtn: { minWidth: 150 },
  modes: { marginTop: 16, flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  mode: {
    backgroundColor: colors.bg,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  modeText: { color: colors.ink, fontWeight: '700', fontSize: 12 },
  cats: { gap: 14, paddingRight: 8, paddingVertical: 4 },
  cat: { width: 84, alignItems: 'center' },
  catImageWrap: {
    width: 76,
    height: 76,
    borderRadius: 38,
    overflow: 'hidden',
    backgroundColor: colors.soft,
    borderWidth: 2,
    borderColor: colors.white,
  },
  catImage: { width: '100%', height: '100%', backgroundColor: colors.soft },
  catName: { marginTop: 8, fontWeight: '700', color: colors.ink, fontSize: 12, textAlign: 'center' },
  quote: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.line,
  },
  stars: { color: colors.gold, letterSpacing: 2, fontSize: 14, marginBottom: 8 },
  quoteText: { color: colors.muted, lineHeight: 22, fontSize: 15 },
  quoteName: { marginTop: 14, fontWeight: '800', color: colors.ink },
  quoteRole: { color: colors.muted, fontSize: 12, marginTop: 2 },
  visit: {
    backgroundColor: colors.surface,
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.line,
  },
  visitBanner: {
    backgroundColor: colors.violetDeep,
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 20,
  },
  visitKicker: {
    alignSelf: 'flex-start',
    color: '#DDD6FE',
    fontWeight: '700',
    fontSize: 12,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  visitTitle: {
    marginTop: 8,
    color: colors.white,
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '800',
  },
  visitHours: { marginTop: 8, color: '#EDE9FE', fontSize: 14, fontWeight: '600' },
  visitBody: { padding: 16, gap: 12 },
  visitGrid: { flexDirection: 'row', gap: 12 },
  tile: {
    flex: 1,
    backgroundColor: colors.soft,
    borderRadius: 18,
    padding: 14,
    minHeight: 88,
  },
  addressTile: {
    backgroundColor: colors.bg,
    borderRadius: 18,
    padding: 14,
  },
  tileLabel: {
    color: colors.violet,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  tileValue: { marginTop: 6, color: colors.ink, fontWeight: '700', lineHeight: 20 },
});
