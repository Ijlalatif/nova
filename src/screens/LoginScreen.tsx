import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, Field, Notice, Screen } from '../components/ui';
import { BackButton } from '../navigation/AppNavigator';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../store/auth';
import { colors } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError('');
    setBusy(true);
    try {
      await login(email, password);
      navigation.goBack();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen footer={<Button label="Sign in" onPress={submit} loading={busy} />}>
      <BackButton onPress={() => navigation.goBack()} />
      <Text style={styles.title}>Sign in</Text>
      <Text style={styles.sub}>Use the same email and password as the Savora website.</Text>
      {error ? <Notice text={error} /> : null}
      <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry />
      <Button
        label="Fill demo customer"
        variant="ghost"
        onPress={() => {
          setEmail('customer@demo.com');
          setPassword('Demo1234!');
        }}
      />
      <Button label="Forgot password" variant="ghost" onPress={() => navigation.navigate('ForgotPassword')} />
      <Button label="Create an account" variant="outline" onPress={() => navigation.replace('Signup')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 32, fontWeight: '800', color: colors.ink },
  sub: { marginTop: 6, marginBottom: 16, color: colors.muted, lineHeight: 20 },
});
