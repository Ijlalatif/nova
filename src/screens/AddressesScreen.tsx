import React, { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api } from '../api/client';
import type { Address } from '../api/types';
import { Button, EmptyState, Field, Screen } from '../components/ui';
import { BackButton } from '../navigation/AppNavigator';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../store/auth';
import { colors } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Addresses'>;

export function AddressesScreen({ navigation }: Props) {
  const { user } = useAuth();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [label, setLabel] = useState('Home');
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('');
  const [postcode, setPostcode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!user) {
      return;
    }
    try {
      const data = await api<{ addresses: Address[] }>('/customer?resource=addresses');
      setAddresses(data.addresses ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load addresses');
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const save = async () => {
    setBusy(true);
    setError('');
    try {
      await api('/customer', {
        method: 'POST',
        body: JSON.stringify({
          action: 'address',
          label: label.trim(),
          line1: line1.trim(),
          city: city.trim(),
          postcode: postcode.trim(),
          isDefault: addresses.length === 0,
        }),
      });
      setLine1('');
      setCity('');
      setPostcode('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save address');
    } finally {
      setBusy(false);
    }
  };

  const remove = (address: Address) => {
    Alert.alert('Remove address', address.label, [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await api(`/customer?addressId=${address.id}`, { method: 'DELETE' });
            await load();
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Could not remove address');
          }
        },
      },
    ]);
  };

  return (
    <Screen footer={user ? <Button label="Save address" onPress={save} loading={busy} /> : null}>
      <BackButton onPress={() => navigation.goBack()} />
      <Text style={styles.title}>Addresses</Text>
      {!user ? (
        <EmptyState title="Sign in required" body="Addresses are saved to your Savora account." action="Sign in" onAction={() => navigation.navigate('Login')} />
      ) : (
        <View>
          {error ? <Text style={styles.error}>{error}</Text> : null}
          {addresses.map(address => (
            <View key={address.id} style={styles.card}>
              <View style={styles.copy}>
                <Text style={styles.label}>
                  {address.label}
                  {address.isDefault ? ' · Default' : ''}
                </Text>
                <Text style={styles.body}>
                  {address.line1}
                  {address.line2 ? `, ${address.line2}` : ''}, {address.city} {address.postcode}
                </Text>
              </View>
              <Pressable onPress={() => remove(address)}>
                <Text style={styles.remove}>Remove</Text>
              </Pressable>
            </View>
          ))}
          <Field label="Label" value={label} onChangeText={setLabel} />
          <Field label="Street" value={line1} onChangeText={setLine1} />
          <Field label="City" value={city} onChangeText={setCity} />
          <Field label="Postcode" value={postcode} onChangeText={setPostcode} />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 32, fontWeight: '800', color: colors.ink, marginBottom: 16 },
  card: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.line,
  },
  copy: { flex: 1 },
  label: { fontWeight: '800', color: colors.ink },
  body: { marginTop: 4, color: colors.muted },
  remove: { color: colors.red, fontWeight: '700' },
  error: { color: colors.red, marginBottom: 10 },
});
