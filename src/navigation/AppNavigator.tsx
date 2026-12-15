import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { createBottomTabNavigator, type BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { colors, shadow } from '../theme';
import type { RootStackParamList, TabParamList } from './types';
import { useAuth } from '../store/auth';
import { KitchenScreen } from '../screens/work/KitchenScreen';
import { TablesScreen } from '../screens/work/TablesScreen';
import { OverviewScreen } from '../screens/work/OverviewScreen';
import { ManageMenuScreen } from '../screens/work/ManageMenuScreen';
import { ActiveOrdersScreen } from '../screens/work/ActiveOrdersScreen';
import {
  AdminOrdersScreen,
  CouponsScreen,
  InventoryScreen,
  PaymentsScreen,
  ReportsScreen,
  SettingsScreen,
  UsersScreen,
} from '../screens/work/DeskScreens';
import { CashierScreen } from '../screens/work/CashierScreen';
import { StaffPerformanceScreen } from '../screens/work/StaffPerformanceScreen';
import { RestaurantsScreen } from '../screens/work/RestaurantsScreen';
import { RolePortal } from './Portal';
import { HomeScreen } from '../screens/HomeScreen';
import { MenuScreen } from '../screens/MenuScreen';
import { OrdersScreen } from '../screens/OrdersScreen';
import { AccountScreen } from '../screens/AccountScreen';
import { DishScreen } from '../screens/DishScreen';
import { CartScreen } from '../screens/CartScreen';
import { CheckoutScreen } from '../screens/CheckoutScreen';
import { OrderDetailScreen } from '../screens/OrderDetailScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { SignupScreen } from '../screens/SignupScreen';
import { ForgotPasswordScreen } from '../screens/ForgotPasswordScreen';
import { FavoritesScreen } from '../screens/FavoritesScreen';
import { AddressesScreen } from '../screens/AddressesScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { ContactScreen } from '../screens/ContactScreen';
import { StaffScreen } from '../screens/StaffScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tabs = createBottomTabNavigator<TabParamList>();

function TabIcon({
  name,
  color,
}: {
  name: string;
  color: string;
}) {
  if (name === 'Home' || name === 'Overview' || name === 'Board') {
    return (
      <View style={styles.icon}>
        <View
          style={[
            styles.roof,
            { borderBottomColor: color },
          ]}
        />
        <View style={[styles.house, { borderColor: color }]} />
      </View>
    );
  }
  if (name === 'Menu' || name === 'Tables') {
    return (
      <View style={styles.icon}>
        <View style={[styles.bar, { backgroundColor: color }]} />
        <View style={[styles.bar, styles.barShort, { backgroundColor: color }]} />
        <View style={[styles.bar, { backgroundColor: color }]} />
      </View>
    );
  }
  if (name === 'Orders' || name === 'Active' || name === 'Pending' || name === 'Done') {
    return (
      <View style={[styles.receipt, { borderColor: color }]}>
        <View style={[styles.line, { backgroundColor: color }]} />
        <View style={[styles.line, { backgroundColor: color }]} />
      </View>
    );
  }
  return (
    <View style={styles.icon}>
      <View style={[styles.head, { borderColor: color }]} />
      <View style={[styles.shoulders, { borderColor: color }]} />
    </View>
  );
}

function SavoraTabBar({ state, descriptors, navigation, insets }: BottomTabBarProps) {
  return (
    <View style={[styles.tabWrap, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={[styles.tabBar, shadow]}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };
          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={focused ? { selected: true } : {}}
              onPress={onPress}
              style={[styles.tab, focused && styles.tabOn]}>
              <TabIcon
                name={route.name as keyof TabParamList}
                color={focused ? colors.white : colors.muted}
              />
              <Text style={[styles.tabLabel, focused && styles.tabLabelOn]} numberOfLines={1}>
                {descriptors[route.key]?.options.title ?? route.name}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const tabOptions = {
  headerShown: false,
  sceneStyle: { backgroundColor: colors.bg },
} as const;

function CustomerTabs() {
  return (
    <Tabs.Navigator tabBar={SavoraTabBar} screenOptions={tabOptions}>
      <Tabs.Screen name="Home" component={HomeScreen} options={{ title: 'Home' }} />
      <Tabs.Screen name="Menu" component={MenuScreen} options={{ title: 'Menu' }} />
      <Tabs.Screen name="Orders" component={OrdersScreen} options={{ title: 'Orders' }} />
      <Tabs.Screen name="Account" component={AccountScreen} options={{ title: 'Account' }} />
    </Tabs.Navigator>
  );
}

function WaiterPortal() {
  return (
    <RolePortal
      pages={[
        { id: 'active', label: 'Active Orders', element: <ActiveOrdersScreen variant="active" /> },
        { id: 'pending', label: 'Pending', element: <ActiveOrdersScreen variant="pending" /> },
        { id: 'completed', label: 'Completed', element: <ActiveOrdersScreen variant="completed" /> },
        { id: 'tables', label: 'Tables', element: <TablesScreen /> },
      ]}
    />
  );
}

function KitchenPortal() {
  return (
    <RolePortal pages={[{ id: 'kitchen', label: 'Kitchen Display', element: <KitchenScreen /> }]} />
  );
}

function CashierPortal() {
  return (
    <RolePortal pages={[{ id: 'counter', label: 'Payments', element: <CashierScreen /> }]} />
  );
}

function AdminPortal() {
  const { user } = useAuth();
  const role = user?.role;
  if (role === 'superadmin') {
    return (
      <RolePortal
        pages={[
          { id: 'restaurants', label: 'Restaurants', element: <RestaurantsScreen /> },
          { id: 'overview', label: 'Overview', element: <OverviewScreen /> },
          { id: 'orders', label: 'Orders', element: <AdminOrdersScreen /> },
          { id: 'users', label: 'User management', element: <UsersScreen /> },
          { id: 'menu', label: 'Menu', element: <ManageMenuScreen /> },
          { id: 'reports', label: 'Reports', element: <ReportsScreen /> },
        ]}
      />
    );
  }
  const desk = [
    { id: 'overview', label: 'Overview', element: <OverviewScreen /> },
    { id: 'orders', label: 'Orders', element: <AdminOrdersScreen /> },
    { id: 'staff', label: 'Staff', element: <StaffPerformanceScreen /> },
    ...(role === 'admin' ? [{ id: 'users', label: 'Users', element: <UsersScreen /> }] : []),
    { id: 'menu', label: 'Menu', element: <ManageMenuScreen /> },
    { id: 'inventory', label: 'Inventory', element: <InventoryScreen /> },
    { id: 'coupons', label: 'Coupons', element: <CouponsScreen /> },
    { id: 'payments', label: 'Payments', element: <PaymentsScreen /> },
    { id: 'counter', label: 'Counter', element: <CashierScreen /> },
    { id: 'reports', label: 'Reports', element: <ReportsScreen /> },
    { id: 'settings', label: 'Settings', element: <SettingsScreen /> },
  ];
  return <RolePortal pages={desk} />;
}

function RoleTabs() {
  const { user } = useAuth();
  const role = user?.role;
  if (role === 'kitchen') {
    return <KitchenPortal />;
  }
  if (role === 'cashier') {
    return <CashierPortal />;
  }
  if (role === 'waiter') {
    return <WaiterPortal />;
  }
  if (role === 'manager' || role === 'admin' || role === 'superadmin') {
    return <AdminPortal />;
  }
  return <CustomerTabs />;
}

export function AppNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.bg },
      }}>
      <Stack.Screen name="Tabs" component={RoleTabs} />
      <Stack.Screen name="Dish" component={DishScreen} />
      <Stack.Screen name="Cart" component={CartScreen} />
      <Stack.Screen name="Checkout" component={CheckoutScreen} />
      <Stack.Screen name="OrderDetail" component={OrderDetailScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Signup" component={SignupScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <Stack.Screen name="Favorites" component={FavoritesScreen} />
      <Stack.Screen name="Addresses" component={AddressesScreen} />
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="Contact" component={ContactScreen} />
      <Stack.Screen name="Staff" component={StaffScreen} />
      <Stack.Screen name="Inventory" component={InventoryScreen} />
      <Stack.Screen name="Coupons" component={CouponsScreen} />
      <Stack.Screen name="Payments" component={PaymentsScreen} />
      <Stack.Screen name="Reports" component={ReportsScreen} />
      <Stack.Screen name="Users" component={UsersScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
    </Stack.Navigator>
  );
}

export function BackButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.back}>
      <Text style={styles.backChevron}>‹</Text>
      <Text style={styles.backText}>Back</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tabWrap: {
    backgroundColor: colors.bg,
    paddingHorizontal: 16,
    paddingTop: 6,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 6,
    borderWidth: 1,
    borderColor: colors.line,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    borderRadius: 18,
    paddingVertical: 8,
  },
  tabOn: { backgroundColor: colors.violet },
  tabLabel: { fontSize: 11, fontWeight: '700', color: colors.muted },
  tabLabelOn: { color: colors.white },
  icon: { width: 22, height: 22, alignItems: 'center' },
  roof: {
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderBottomWidth: 7,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  house: {
    width: 14,
    height: 9,
    borderWidth: 1.8,
    borderTopWidth: 0,
    marginTop: -1,
  },
  bar: { width: 16, height: 2, borderRadius: 2, marginVertical: 1.5 },
  barShort: { width: 11, alignSelf: 'flex-start' },
  receipt: {
    width: 14,
    height: 16,
    borderWidth: 1.6,
    borderRadius: 3,
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: 2,
  },
  line: { height: 1.6, borderRadius: 1 },
  head: { width: 8, height: 8, borderRadius: 4, borderWidth: 1.6 },
  shoulders: {
    width: 14,
    height: 7,
    marginTop: 2,
    borderWidth: 1.6,
    borderBottomWidth: 0,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  back: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginBottom: 12,
    backgroundColor: colors.surface,
    borderRadius: 999,
    paddingVertical: 6,
    paddingLeft: 8,
    paddingRight: 12,
    borderWidth: 1,
    borderColor: colors.line,
  },
  backChevron: { color: colors.violet, fontSize: 22, fontWeight: '700', marginTop: -2 },
  backText: { color: colors.ink, fontWeight: '700', fontSize: 14 },
});
