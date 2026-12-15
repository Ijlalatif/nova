import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { api } from '../api/client';
import type { Address, Order, OrderType, PaymentMethod, Quote } from '../api/types';
import { Button, Field, Notice, Pill, Screen } from '../components/ui';
import { BackButton } from '../navigation/AppNavigator';
import type { RootStackParamList } from '../navigation/types';
import { money } from '../lib/format';
import { useAuth } from '../store/auth';
import { useCart } from '../store/cart';
import { rememberOrder } from '../store/lastOrder';
import { selectedRestaurant } from '../store/restaurant';
import { colors } from '../theme';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

type Props = NativeStackScreenProps<RootStackParamList, 'Checkout'>;

const types: { id: OrderType; label: string }[] = [
  { id: 'dine-in', label: 'Dine-in' },
  { id: 'takeaway', label: 'Takeaway' },
  { id: 'delivery', label: 'Delivery' },
];

export function CheckoutScreen({ navigation }: Props) {
  const { user } = useAuth();
  const { lines, subtotal, clear } = useCart();
  const [type, setType] = useState<OrderType>('takeaway');
  const [name, setName] = useState(
    user ? `${user.firstName} ${user.lastName}`.trim() : '',
  );
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [tableNumber, setTableNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [coupon, setCoupon] = useState('');
  const [couponNote, setCouponNote] = useState('');
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addressId, setAddressId] = useState('');
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('');
  const [postcode, setPostcode] = useState('');
  const [payment, setPayment] = useState<PaymentMethod>('cash');
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (type === 'delivery') {
      setPayment(current => (current === 'cash' ? 'cod' : current));
    } else if (payment === 'cod') {
      setPayment('cash');
    }
  }, [payment, type]);

  useEffect(() => {
    if (!user) {
      return;
    }
    api<{ addresses: Address[] }>('/customer?resource=addresses')
      .then(data => {
        setAddresses(data.addresses ?? []);
        const preferred =
          data.addresses?.find(entry => entry.isDefault) ?? data.addresses?.[0];
        if (preferred) {
          setAddressId(preferred.id);
        }
      })
      .catch(() => undefined);
  }, [user]);

  useEffect(() => {
    if (lines.length === 0) {
      return;
    }
    let alive = true;
    api<Quote>('/checkout', {
      method: 'POST',
      body: JSON.stringify({
        action: 'quote',
        type,
        couponCode: coupon.trim() || undefined,
        items: lines.map(line => ({
          menuItemId: line.menuItemId,
          quantity: line.quantity,
          ...(line.sizeId ? { sizeId: line.sizeId } : {}),
          addonIds: line.addonIds,
        })),
      }),
    })
      .then(data => {
        if (alive) {
          setQuote(data);
        }
      })
      .catch(() => {
        if (alive) {
          setQuote(null);
        }
      });
    return () => {
      alive = false;
    };
  }, [lines, type, coupon]);

  const symbol = quote?.settings.currencySymbol || '$';
  const payments: { id: PaymentMethod; label: string }[] = [
    type === 'delivery'
      ? { id: 'cod', label: 'Cash on delivery' }
      : { id: 'cash', label: 'Pay with cash' },
  ];

  const place = async () => {
    setError('');
    if (lines.length === 0) {
      setError('Your bag is empty');
      return;
    }
    if (name.trim().length < 2 || !email.includes('@') || phone.trim().length < 10) {
      setError('Add your name, email, and a Pakistani phone number like +92 300 1234567');
      return;
    }
    if (type === 'dine-in' && !tableNumber.trim()) {
      setError('Add a table number for dine-in');
      return;
    }
    setBusy(true);
    try {
      let chosenAddress = addressId;
      let deliveryAddress: Omit<Address, 'id' | 'userId'> | undefined;
      if (type === 'delivery') {
        if (user && chosenAddress) {
          deliveryAddress = undefined;
        } else if (line1.trim().length >= 3 && city.trim() && postcode.trim()) {
          if (user) {
            const created = await api<{ address: Address }>('/customer', {
              method: 'POST',
              body: JSON.stringify({
                action: 'address',
                label: 'Home',
                line1: line1.trim(),
                city: city.trim(),
                postcode: postcode.trim(),
                isDefault: addresses.length === 0,
              }),
            });
            chosenAddress = created.address.id;
          } else {
            deliveryAddress = {
              label: 'Home',
              line1: line1.trim(),
              city: city.trim(),
              postcode: postcode.trim(),
              isDefault: false,
            };
          }
        } else {
          throw new Error('Add a delivery address');
        }
      }

      const data = await api<{ order: Order }>('/checkout', {
        method: 'POST',
        body: JSON.stringify({
          type,
          customerName: name.trim(),
          customerEmail: email.trim(),
          customerPhone: phone.trim(),
          items: lines.map(line => ({
            menuItemId: line.menuItemId,
            quantity: line.quantity,
            ...(line.sizeId ? { sizeId: line.sizeId } : {}),
            addonIds: line.addonIds,
            ...(line.notes ? { notes: line.notes } : {}),
          })),
          ...(type === 'dine-in' ? { tableNumber: tableNumber.trim() } : {}),
          ...(type === 'delivery' && chosenAddress ? { addressId: chosenAddress } : {}),
          ...(deliveryAddress ? { deliveryAddress } : {}),
          ...(notes.trim() ? { notes: notes.trim() } : {}),
          ...(coupon.trim() ? { couponCode: coupon.trim() } : {}),
          ...(selectedRestaurant().id ? { restaurantId: selectedRestaurant().id } : {}),
          paymentMethod: payment,
        }),
      });
      rememberOrder(data.order);
      clear();
      navigation.replace('OrderDetail', { id: data.order.id });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed');
    } finally {
      setBusy(false);
    }
  };

  const applyCoupon = async () => {
    setCouponNote('');
    if (!coupon.trim()) {
      return;
    }
    try {
      const data = await api<{ valid: boolean }>(
        `/meta?resource=validate-coupon&code=${encodeURIComponent(coupon.trim())}&subtotal=${subtotal}`,
      );
      setCouponNote(data.valid ? 'Coupon applied' : 'That coupon is not valid for this order');
    } catch (err) {
      setCouponNote(err instanceof Error ? err.message : 'Could not check coupon');
    }
  };

  return (
    <Screen
      footer={<Button label="Place order" onPress={place} loading={busy} />}>
      <BackButton onPress={() => navigation.goBack()} />
      <Text style={styles.title}>Checkout</Text>
      <Text style={styles.sub}>This order is saved to the same Savora system as the website.</Text>
      {error ? <Notice text={error} /> : null}
      <View style={styles.pills}>
        {types.map(entry => (
          <Pill
            key={entry.id}
            label={entry.label}
            active={type === entry.id}
            onPress={() => setType(entry.id)}
          />
        ))}
      </View>
      <Field label="Name" value={name} onChangeText={setName} />
      <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      <Field
        label="Phone"
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        placeholder="+92 300 1234567"
      />
      {type === 'dine-in' ? (
        <Field label="Table number" value={tableNumber} onChangeText={setTableNumber} />
      ) : null}
      {type === 'delivery' ? (
        <View>
          {addresses.length > 0 ? (
            <View style={styles.block}>
              <Text style={styles.label}>Saved addresses</Text>
              <View style={styles.pills}>
                <Pill
                  label="New address"
                  active={!addressId}
                  onPress={() => setAddressId('')}
                />
              </View>
              {addresses.map(address => (
                <Pressable
                  key={address.id}
                  onPress={() => setAddressId(address.id)}
                  style={[styles.address, addressId === address.id && styles.addressOn]}>
                  <Text style={styles.addressTitle}>{address.label}</Text>
                  <Text style={styles.addressBody}>
                    {address.line1}, {address.city} {address.postcode}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}
          {!addressId || !user ? (
            <View>
              <Field label="Street" value={line1} onChangeText={setLine1} />
              <Field label="City" value={city} onChangeText={setCity} />
              <Field label="Postcode" value={postcode} onChangeText={setPostcode} />
            </View>
          ) : null}
        </View>
      ) : null}
      <Text style={styles.label}>Notes</Text>
      <TextInput
        value={notes}
        onChangeText={setNotes}
        placeholder="Allergies, gate code, extra napkins"
        placeholderTextColor="#A39BB4"
        style={styles.notes}
        multiline
      />
      <View style={styles.couponRow}>
        <View style={styles.couponField}>
          <Field
            label="Coupon"
            value={coupon}
            onChangeText={setCoupon}
            autoCapitalize="characters"
            placeholder="WELCOME20"
          />
        </View>
        <View style={styles.couponBtn}>
          <Button label="Apply" variant="outline" onPress={applyCoupon} />
        </View>
      </View>
      {couponNote ? <Text style={styles.couponNote}>{couponNote}</Text> : null}
      <Text style={styles.label}>Payment</Text>
      <View style={styles.pills}>
        {payments.map(entry => (
          <Pill
            key={entry.id}
            label={entry.label}
            active={payment === entry.id}
            onPress={() => setPayment(entry.id)}
          />
        ))}
      </View>
      <View style={styles.summary}>
        <Row label="Subtotal" value={money(quote?.subtotal ?? subtotal, symbol)} />
        <Row label="Discount" value={money(quote?.discount ?? 0, symbol)} />
        <Row label="Tax" value={money(quote?.tax ?? 0, symbol)} />
        <Row label="Delivery" value={money(quote?.deliveryFee ?? 0, symbol)} />
        <Row label="Total" value={money(quote?.total ?? subtotal, symbol)} strong />
      </View>
    </Screen>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.rowLabel, strong && styles.strong]}>{label}</Text>
      <Text style={[styles.rowValue, strong && styles.strong]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 32, fontWeight: '800', color: colors.ink },
  sub: { marginTop: 6, marginBottom: 16, color: colors.muted, lineHeight: 20 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  block: { marginBottom: 12 },
  label: { fontWeight: '800', color: colors.ink, marginBottom: 8 },
  address: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 12,
    marginBottom: 8,
  },
  addressOn: { borderColor: colors.violet, backgroundColor: colors.soft },
  addressTitle: { fontWeight: '800', color: colors.ink },
  addressBody: { color: colors.muted, marginTop: 2 },
  notes: {
    minHeight: 80,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    padding: 12,
    marginBottom: 12,
    color: colors.ink,
    textAlignVertical: 'top',
  },
  couponRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  couponField: { flex: 1 },
  couponBtn: { marginBottom: 12 },
  couponNote: { marginTop: -4, marginBottom: 12, color: colors.violet, fontWeight: '700' },
  summary: {
    marginTop: 8,
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.line,
    gap: 8,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  rowLabel: { color: colors.muted },
  rowValue: { color: colors.ink, fontWeight: '700' },
  strong: { color: colors.ink, fontWeight: '800', fontSize: 16 },
});
