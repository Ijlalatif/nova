import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BrandHeader, Button, Screen } from '../components/ui';
import { useAppNav } from '../navigation/types';
import { money } from '../lib/format';
import { isStaff, roleLabels } from '../lib/roles';
import { useAuth } from '../store/auth';
import { colors, shadow } from '../theme';

const links = [
  { mark: '♥', title: 'Favorites', body: 'Dishes you saved on Savora', route: 'Favorites' as const },
  { mark: '⌂', title: 'Addresses', body: 'Delivery locations', route: 'Addresses' as const },
  { mark: '✎', title: 'Profile', body: 'Name, phone, and account details', route: 'Profile' as const },
  { mark: '✉', title: 'Contact', body: 'Hours, phone, and a message', route: 'Contact' as const },
];

export function AccountScreen() {
  const navigation = useAppNav();
  const { user, logout } = useAuth();
  const menu = user && isStaff(user.role)
    ? [
        { mark: '◉', title: 'Restaurant board', body: 'Orders, tables, stock, and today', route: 'Staff' as const },
        ...links,
      ]
    : links;

  if (user && isStaff(user.role)) {
    return (
      <Screen>
        <View style={[styles.profile, shadow]}>
          <View style={styles.profileOrb} />
          <View style={styles.profileTop}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {user.firstName.slice(0, 1)}
                {user.lastName.slice(0, 1)}
              </Text>
            </View>
            <View style={styles.profileCopy}>
              <Text style={styles.name}>
                {user.firstName} {user.lastName}
              </Text>
              <Text style={styles.email}>{user.email}</Text>
              <View style={styles.rolePill}>
                <Text style={styles.roleText}>{roleLabels[user.role]}</Text>
              </View>
            </View>
          </View>
        </View>
        <Text style={styles.groupLabel}>This login</Text>
        <View style={[styles.group, shadow]}>
          <View style={styles.link}>
            <View style={styles.linkCopy}>
              <Text style={styles.linkTitle}>Signed in as {roleLabels[user.role]}</Text>
              <Text style={styles.linkBody}>
                Your tabs match this role on the website. Customer ordering stays on the customer account.
              </Text>
            </View>
          </View>
        </View>
        <View style={styles.logout}>
          <Button label="Sign out" variant="outline" onPress={() => logout()} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <BrandHeader subtitle="Same login as the website" action={<View />} />
      {user ? (
        <View style={[styles.profile, shadow]}>
          <View style={styles.profileOrb} />
          <View style={styles.profileTop}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {user.firstName.slice(0, 1)}
                {user.lastName.slice(0, 1)}
              </Text>
            </View>
            <View style={styles.profileCopy}>
              <Text style={styles.name}>
                {user.firstName} {user.lastName}
              </Text>
              <Text style={styles.email}>{user.email}</Text>
              <View style={styles.rolePill}>
                <Text style={styles.roleText}>{roleLabels[user.role]}</Text>
              </View>
            </View>
          </View>
          <View style={styles.wallet}>
            <Text style={styles.walletLabel}>Wallet balance</Text>
            <Text style={styles.walletValue}>{money(user.walletBalance ?? 0)}</Text>
          </View>
        </View>
      ) : (
        <View style={[styles.profile, shadow]}>
          <View style={styles.profileOrb} />
          <Text style={styles.welcomeKicker}>Savora</Text>
          <Text style={styles.welcomeTitle}>Your table is waiting</Text>
          <Text style={styles.welcomeBody}>
            Sign in with the same account as the website to see orders, favorites, and your wallet.
          </Text>
          <View style={styles.authRow}>
            <View style={styles.authBtn}>
              <Button label="Sign in" variant="light" onPress={() => navigation.navigate('Login')} />
            </View>
            <Pressable style={styles.joinBtn} onPress={() => navigation.navigate('Signup')}>
              <Text style={styles.joinText}>Create account</Text>
            </Pressable>
          </View>
        </View>
      )}

      <Text style={styles.groupLabel}>{user ? 'Your Savora' : 'Explore'}</Text>
      <View style={[styles.group, shadow]}>
        {menu.map((link, index) => (
          <Pressable
            key={link.route}
            style={[styles.link, index > 0 && styles.linkBorder]}
            onPress={() => navigation.navigate(link.route)}>
            <View style={styles.linkMark}>
              <Text style={styles.linkMarkText}>{link.mark}</Text>
            </View>
            <View style={styles.linkCopy}>
              <Text style={styles.linkTitle}>{link.title}</Text>
              <Text style={styles.linkBody}>{link.body}</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        ))}
      </View>
      {user ? (
        <View style={styles.logout}>
          <Button label="Sign out" variant="outline" onPress={() => logout()} />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  profile: {
    backgroundColor: colors.violetDeep,
    borderRadius: 28,
    padding: 20,
    overflow: 'hidden',
  },
  profileOrb: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(255,255,255,0.08)',
    top: -50,
    right: -30,
  },
  profileTop: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 22,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.violet, fontWeight: '800', fontSize: 22 },
  profileCopy: { flex: 1 },
  name: { fontSize: 22, fontWeight: '800', color: colors.white },
  email: { marginTop: 2, color: '#DDD6FE', fontSize: 14 },
  rolePill: {
    alignSelf: 'flex-start',
    marginTop: 8,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  roleText: { color: colors.white, fontWeight: '700', fontSize: 12 },
  wallet: {
    marginTop: 18,
    backgroundColor: colors.white,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  walletLabel: { color: colors.muted, fontWeight: '700' },
  walletValue: { color: colors.violet, fontSize: 22, fontWeight: '800' },
  welcomeKicker: { color: '#DDD6FE', fontWeight: '700', fontSize: 12, letterSpacing: 0.6 },
  welcomeTitle: { marginTop: 8, color: colors.white, fontSize: 28, lineHeight: 34, fontWeight: '800' },
  welcomeBody: { marginTop: 8, color: '#EDE9FE', lineHeight: 21 },
  authRow: { flexDirection: 'row', gap: 10, marginTop: 18, alignItems: 'center' },
  authBtn: { flex: 1 },
  joinBtn: {
    flex: 1,
    minHeight: 50,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  joinText: { color: colors.white, fontWeight: '700', fontSize: 15 },
  groupLabel: {
    marginTop: 22,
    marginBottom: 10,
    color: colors.muted,
    fontWeight: '800',
    fontSize: 13,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  group: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  linkBorder: { borderTopWidth: 1, borderTopColor: colors.line },
  linkMark: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkMarkText: { color: colors.violet, fontWeight: '800', fontSize: 16 },
  linkCopy: { flex: 1 },
  linkTitle: { fontWeight: '800', fontSize: 16, color: colors.ink },
  linkBody: { marginTop: 2, color: colors.muted, fontSize: 13 },
  chevron: { color: '#B7AEC8', fontSize: 22, fontWeight: '600' },
  logout: { marginTop: 16 },
});
