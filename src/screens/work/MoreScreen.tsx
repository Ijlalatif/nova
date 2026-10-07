import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '../../components/ui';
import { useAppNav } from '../../navigation/types';
import { isManager } from '../../lib/roles';
import { useAuth } from '../../store/auth';
import { colors, shadow } from '../../theme';

export function MoreScreen() {
  const navigation = useAppNav();
  const { user, logout } = useAuth();
  const admin = user?.role === 'admin' || user?.role === 'superadmin';
  const links = [
    { title: 'Inventory', body: 'Stock levels and low items', route: 'Inventory' as const },
    { title: 'Coupons', body: 'Discount codes used on the website', route: 'Coupons' as const },
    { title: 'Payments', body: 'Paid and pending transactions', route: 'Payments' as const },
    { title: 'Reports', body: 'Revenue and orders by day', route: 'Reports' as const },
    ...(admin ? [{ title: 'Users', body: 'Staff and customer accounts', route: 'Users' as const }] : []),
    ...(isManager(user?.role) ? [{ title: 'Settings', body: 'Restaurant details from the website', route: 'Settings' as const }] : []),
  ];

  return (
    <Screen>
      <Text style={styles.title}>More</Text>
      <Text style={styles.sub}>The rest of the admin tools, with the same data as the website.</Text>
      <View style={[styles.group, shadow]}>
        {links.map((link, index) => (
          <Pressable
            key={link.route}
            style={[styles.row, index > 0 && styles.border]}
            onPress={() => navigation.navigate(link.route)}>
            <View style={styles.copy}>
              <Text style={styles.name}>{link.title}</Text>
              <Text style={styles.body}>{link.body}</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        ))}
      </View>
      <Pressable style={styles.signOut} onPress={() => logout()}>
        <Text style={styles.signOutText}>Sign out</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 30, fontWeight: '800', color: colors.ink },
  sub: { marginTop: 4, marginBottom: 14, color: colors.muted, lineHeight: 20 },
  group: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
  },
  row: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  border: { borderTopWidth: 1, borderTopColor: colors.line },
  copy: { flex: 1 },
  name: { fontWeight: '800', color: colors.ink, fontSize: 16 },
  body: { marginTop: 2, color: colors.muted },
  chevron: { color: '#B7AEC8', fontSize: 22 },
  signOut: { marginTop: 18, alignItems: 'center', padding: 12 },
  signOutText: { color: colors.red, fontWeight: '800' },
});
