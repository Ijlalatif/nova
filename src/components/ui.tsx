import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type TextInputProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, shadow } from '../theme';
import { useCart } from '../store/cart';
import { useAppNav } from '../navigation/types';

export function useResponsive() {
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  return {
    width,
    isTablet,
    pad: isTablet ? 28 : 16,
    maxWidth: 1120,
  };
}

export function Screen({
  children,
  footer,
  onRefresh,
  refreshing = false,
  bare = false,
}: {
  children: React.ReactNode;
  footer?: React.ReactNode;
  onRefresh?: () => void;
  refreshing?: boolean;
  bare?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { pad, maxWidth } = useResponsive();
  const contentStyle = {
    paddingTop: bare ? 8 : insets.top + 12,
    paddingBottom: footer ? 24 : insets.bottom + 28,
  };
  const footerStyle = {
    paddingBottom: Math.max(insets.bottom, 12),
    paddingHorizontal: pad,
  };
  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={contentStyle}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.violet}
            />
          ) : undefined
        }>
        <View style={[styles.frame, { paddingHorizontal: pad, maxWidth }]}>
          {children}
        </View>
      </ScrollView>
      {footer ? (
        <View
          style={[styles.footer, footerStyle]}>
          <View style={[styles.frame, { maxWidth }]}>{footer}</View>
        </View>
      ) : null}
    </View>
  );
}

export function BootScreen() {
  return (
    <View style={styles.boot}>
      <View style={styles.mark}>
        <Text style={styles.markText}>S</Text>
      </View>
      <Text style={styles.bootTitle}>Savora</Text>
      <Text style={styles.bootSub}>Taste the extraordinary</Text>
      <ActivityIndicator color={colors.white} style={styles.bootSpinner} />
    </View>
  );
}

export function BrandHeader({
  title,
  subtitle,
  action,
}: {
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <View style={styles.headerRow}>
      <View style={styles.headerCopy}>
        <View style={styles.brandRow}>
          <View style={styles.markSm}>
            <Text style={styles.markSmText}>S</Text>
          </View>
          <Text style={styles.brand}>Savora</Text>
        </View>
        {title ? <Text style={styles.headerTitle}>{title}</Text> : null}
        {subtitle ? <Text style={styles.headerSub}>{subtitle}</Text> : null}
      </View>
      {action ?? <CartButton />}
    </View>
  );
}

export function CartButton() {
  const { count } = useCart();
  const navigation = useAppNav();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Open cart"
      onPress={() => navigation.navigate('Cart')}
      style={styles.cartBtn}>
      <BagIcon />
      {count > 0 ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{count > 99 ? '99' : count}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  loading,
}: {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'outline' | 'ghost' | 'light';
  disabled?: boolean;
  loading?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' && styles.buttonPrimary,
        variant === 'outline' && styles.buttonOutline,
        variant === 'ghost' && styles.buttonGhost,
        variant === 'light' && styles.buttonLight,
        (disabled || loading) && styles.disabled,
        pressed && styles.pressed,
      ]}>
      {loading ? (
        <ActivityIndicator
          color={variant === 'primary' ? colors.white : colors.violet}
        />
      ) : (
        <Text
          style={[
            styles.buttonText,
            variant === 'outline' && styles.buttonTextDark,
            variant === 'ghost' && styles.buttonTextViolet,
            variant === 'light' && styles.buttonTextDark,
          ]}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

export function Field({
  label,
  error,
  ...input
}: TextInputProps & { label: string; error?: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        placeholderTextColor="#A39BB4"
        {...input}
        style={[styles.input, input.style, error ? styles.inputError : null]}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

export function Pill({
  label,
  active,
  onPress,
  color,
  background,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
  color?: string;
  background?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.pill,
        active && styles.pillActive,
        background ? { backgroundColor: background } : null,
      ]}>
      <Text
        style={[
          styles.pillText,
          active && styles.pillTextActive,
          color ? { color } : null,
        ]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function SectionTitle({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action ? (
        <Pressable onPress={onAction}>
          <Text style={styles.sectionAction}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function EmptyState({
  title,
  body,
  action,
  onAction,
}: {
  title: string;
  body: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyBody}>{body}</Text>
      {action ? (
        <Button label={action} onPress={onAction} variant="outline" />
      ) : null}
    </View>
  );
}

export function Notice({ text }: { text: string }) {
  return (
    <View style={styles.notice}>
      <Text style={styles.noticeText}>{text}</Text>
    </View>
  );
}

export function CardGrid({
  children,
  min = 280,
}: {
  children: React.ReactNode;
  min?: number;
}) {
  const [width, setWidth] = useState(0);
  const gap = 14;
  const columns =
    width > 0 ? Math.max(1, Math.floor((width + gap) / (min + gap))) : 1;
  const itemWidth = width > 0 ? (width - gap * (columns - 1)) / columns : '100%';
  return (
    <View
      style={styles.grid}
      onLayout={event => setWidth(event.nativeEvent.layout.width)}>
      {React.Children.map(children, child => (
        <View style={{ width: itemWidth }}>{child}</View>
      ))}
    </View>
  );
}

export function QtyStepper({
  value,
  onChange,
}: {
  value: number;
  onChange: (next: number) => void;
}) {
  return (
    <View style={styles.stepper}>
      <Pressable onPress={() => onChange(value - 1)} style={styles.step}>
        <Text style={styles.stepText}>−</Text>
      </Pressable>
      <Text style={styles.stepValue}>{value}</Text>
      <Pressable onPress={() => onChange(value + 1)} style={styles.step}>
        <Text style={styles.stepText}>+</Text>
      </Pressable>
    </View>
  );
}

function BagIcon() {
  return (
    <View style={styles.bag}>
      <View style={styles.bagHandle} />
      <View style={styles.bagBody} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  frame: { width: '100%', alignSelf: 'center' },
  footer: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: 12,
  },
  boot: {
    flex: 1,
    backgroundColor: colors.violetDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mark: {
    width: 72,
    height: 72,
    borderRadius: 22,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markText: { color: colors.violet, fontSize: 34, fontWeight: '800' },
  bootTitle: {
    marginTop: 16,
    color: colors.white,
    fontSize: 36,
    fontWeight: '800',
  },
  bootSub: { marginTop: 6, color: '#DDD6FE', fontSize: 16 },
  bootSpinner: { marginTop: 28 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 18,
  },
  headerCopy: { flex: 1 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  markSm: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: colors.violet,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markSmText: { color: colors.white, fontWeight: '800' },
  brand: { fontSize: 18, fontWeight: '800', color: colors.ink },
  headerTitle: {
    marginTop: 14,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '800',
    color: colors.ink,
  },
  headerSub: { marginTop: 6, color: colors.muted, fontSize: 15, lineHeight: 21 },
  cartBtn: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.line,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.violet,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: { color: colors.white, fontSize: 10, fontWeight: '800' },
  bag: { width: 18, height: 18, alignItems: 'center' },
  bagHandle: {
    width: 8,
    height: 5,
    borderWidth: 1.6,
    borderColor: colors.ink,
    borderBottomWidth: 0,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
  },
  bagBody: {
    width: 16,
    height: 11,
    marginTop: -1,
    borderWidth: 1.6,
    borderColor: colors.ink,
    borderRadius: 3,
  },
  button: {
    minHeight: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  buttonPrimary: { backgroundColor: colors.violet },
  buttonOutline: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  buttonGhost: { backgroundColor: 'transparent' },
  buttonLight: { backgroundColor: colors.white },
  buttonText: { color: colors.white, fontSize: 16, fontWeight: '700' },
  buttonTextDark: { color: colors.ink },
  buttonTextViolet: { color: colors.violet },
  disabled: { opacity: 0.55 },
  pressed: { opacity: 0.85 },
  field: { marginBottom: 12 },
  fieldLabel: {
    marginBottom: 6,
    color: colors.ink,
    fontSize: 13,
    fontWeight: '700',
  },
  input: {
    minHeight: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    color: colors.ink,
    fontSize: 16,
  },
  inputError: { borderColor: colors.red },
  error: { marginTop: 4, color: colors.red, fontSize: 12 },
  pill: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  pillActive: { backgroundColor: colors.violet, borderColor: colors.violet },
  pillText: { color: colors.ink, fontWeight: '700', fontSize: 13 },
  pillTextActive: { color: colors.white },
  sectionRow: {
    marginTop: 26,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: { fontSize: 22, fontWeight: '800', color: colors.ink, letterSpacing: -0.3 },
  sectionAction: { color: colors.violet, fontWeight: '700' },
  empty: {
    marginTop: 12,
    padding: 22,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    gap: 8,
  },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: colors.ink },
  emptyBody: { color: colors.muted, lineHeight: 20, marginBottom: 8 },
  notice: {
    backgroundColor: colors.redBg,
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  noticeText: { color: colors.red, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  step: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  stepText: { fontSize: 20, color: colors.violet, fontWeight: '700' },
  stepValue: { minWidth: 22, textAlign: 'center', fontWeight: '800', color: colors.ink },
});

export { shadow };
