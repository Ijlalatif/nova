import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api } from '../api/client';
import { Button, Field, Notice, Screen } from '../components/ui';
import { BackButton } from '../navigation/AppNavigator';
import type { RootStackParamList } from '../navigation/types';
import { colors } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'ForgotPassword'>;

export function ForgotPasswordScreen({ navigation }: Props) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError('');
    setMessage('');
    setBusy(true);
    try {
      const data = await api<{ message?: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim() }),
      });
      setMessage(data.message ?? 'If an account exists, a reset link has been sent');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send reset email');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen footer={<Button label="Send reset email" onPress={submit} loading={busy} />}>
      <BackButton onPress={() => navigation.goBack()} />
      <Text style={styles.title}>Reset password</Text>
      <Text style={styles.sub}>
        We’ll email a recovery link. Finish the reset on the Savora website, then sign in here.
      </Text>
      {error ? <Notice text={error} /> : null}
      {message ? <Text style={styles.ok}>{message}</Text> : null}
      <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 32, fontWeight: '800', color: colors.ink },
  sub: { marginTop: 6, marginBottom: 16, color: colors.muted, lineHeight: 20 },
  ok: { color: colors.green, fontWeight: '700', marginBottom: 12 },
});
