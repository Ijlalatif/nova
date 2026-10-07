import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { roleLabels } from '../lib/roles';
import { useAuth } from '../store/auth';
import { colors, shadow } from '../theme';

export function RolePortal({
  pages,
}: {
  pages: { id: string; label: string; element: React.ReactNode }[];
}) {
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [pageId, setPageId] = useState(pages[0]?.id);
  const current = pages.find(page => page.id === pageId) ?? pages[0];

  const choose = (id: string) => {
    setPageId(id);
    setOpen(false);
  };

  return (
    <View style={styles.root}>
      <View style={[styles.bar, { paddingTop: insets.top + 8 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open menu"
          onPress={() => setOpen(true)}
          style={styles.hamburger}
          hitSlop={8}>
          <View style={styles.hamBar} />
          <View style={styles.hamBar} />
          <View style={styles.hamBar} />
        </Pressable>
        <View style={styles.brandCopy}>
          <Text style={styles.brand}>Savora</Text>
          <Text style={styles.page} numberOfLines={1}>
            {current?.label}
          </Text>
        </View>
      </View>
      <View style={styles.body}>{current?.element}</View>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.overlay}>
          <View style={[styles.drawer, shadow, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }]}>
            <View style={styles.drawerHead}>
              <View style={styles.mark}>
                <Text style={styles.markText}>S</Text>
              </View>
              <Text style={styles.drawerBrand}>Savora</Text>
              <Pressable accessibilityLabel="Close menu" onPress={() => setOpen(false)} hitSlop={8}>
                <Text style={styles.close}>✕</Text>
              </Pressable>
            </View>
            <ScrollView style={styles.menu} contentContainerStyle={styles.menuContent}>
              {pages.map(page => {
                const on = page.id === current?.id;
                return (
                  <Pressable
                    key={page.id}
                    onPress={() => choose(page.id)}
                    style={[styles.link, on && styles.linkOn]}>
                    <Text style={[styles.linkText, on && styles.linkTextOn]}>{page.label}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <View style={styles.footer}>
              <Text style={styles.who}>
                {user?.firstName} {user?.lastName}
              </Text>
              <Text style={styles.role}>{user ? roleLabels[user.role] : ''}</Text>
              <Pressable
                onPress={() => {
                  setOpen(false);
                  logout();
                }}
                style={styles.signOut}>
                <Text style={styles.signOutText}>Sign out</Text>
              </Pressable>
            </View>
          </View>
          <Pressable style={styles.backdrop} onPress={() => setOpen(false)} />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  hamburger: { width: 36, height: 36, justifyContent: 'center', gap: 5 },
  hamBar: { height: 2, borderRadius: 2, backgroundColor: colors.ink, width: 22 },
  brandCopy: { flex: 1 },
  brand: { fontWeight: '800', color: colors.ink, fontSize: 16 },
  page: { color: colors.muted, fontSize: 12 },
  body: { flex: 1 },
  overlay: { flex: 1, flexDirection: 'row' },
  drawer: {
    width: 280,
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
  },
  backdrop: { flex: 1, backgroundColor: 'rgba(20, 17, 28, 0.45)' },
  drawerHead: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  mark: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.violet,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markText: { color: colors.white, fontWeight: '800' },
  drawerBrand: { flex: 1, fontWeight: '800', fontSize: 18, color: colors.ink },
  close: { fontSize: 18, color: colors.muted, fontWeight: '700' },
  menu: { flex: 1 },
  menuContent: { gap: 4, paddingBottom: 12 },
  link: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 12 },
  linkOn: { backgroundColor: colors.soft },
  linkText: { color: colors.muted, fontWeight: '700', fontSize: 15 },
  linkTextOn: { color: colors.violet },
  footer: {
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: 12,
    gap: 2,
  },
  who: { fontWeight: '800', color: colors.ink },
  role: { color: colors.muted, fontSize: 12, marginBottom: 8 },
  signOut: { paddingVertical: 8 },
  signOutText: { color: colors.violet, fontWeight: '800' },
});
