import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api } from '../api/client';
import { Button, EmptyState, Field, Notice, Screen } from '../components/ui';
import { BackButton } from '../navigation/AppNavigator';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../store/auth';
import { colors } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Profile'>;

export function ProfileScreen({ navigation }: Props) {
  const { user, refreshUser } = useAuth();
  const [firstName, setFirstName] = useState(user?.firstName ?? '');
  const [lastName, setLastName] = useState(user?.lastName ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    setError('');
    setSaved(false);
    try {
      await api('/customer', {
        method: 'PATCH',
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          phone: phone.trim(),
        }),
      });
      await refreshUser();
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update profile');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen footer={user ? <Button label="Save profile" onPress={save} loading={busy} /> : null}>
      <BackButton onPress={() => navigation.goBack()} />
      <Text style={styles.title}>Profile</Text>
      {!user ? (
        <EmptyState title="Sign in required" body="Profile changes update the same account used on the website." action="Sign in" onAction={() => navigation.navigate('Login')} />
      ) : (
        <>
          {error ? <Notice text={error} /> : null}
          {saved ? <Text style={styles.ok}>Saved. The website uses this profile too.</Text> : null}
          <Field label="First name" value={firstName} onChangeText={setFirstName} />
          <Field label="Last name" value={lastName} onChangeText={setLastName} />
          <Field label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          <Text style={styles.email}>{user.email}</Text>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 32, fontWeight: '800', color: colors.ink, marginBottom: 16 },
  ok: { color: colors.green, fontWeight: '700', marginBottom: 12 },
  email: { color: colors.muted },
});
