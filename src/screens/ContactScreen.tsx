import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, TextInput } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api } from '../api/client';
import type { RestaurantSettings } from '../api/types';
import { Button, Field, Notice, Screen } from '../components/ui';
import { BackButton } from '../navigation/AppNavigator';
import type { RootStackParamList } from '../navigation/types';
import { fallbackSettings } from '../lib/format';
import { useAuth } from '../store/auth';
import { colors } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Contact'>;

export function ContactScreen({ navigation }: Props) {
  const { user } = useAuth();
  const [settings, setSettings] = useState(fallbackSettings);
  const [name, setName] = useState(user ? `${user.firstName} ${user.lastName}` : '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api<{ settings: RestaurantSettings }>('/meta?resource=settings');
      setSettings({ ...fallbackSettings, ...data.settings });
    } catch {
      setSettings(fallbackSettings);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const send = async () => {
    setBusy(true);
    setError('');
    setSent(false);
    try {
      await api('/meta', {
        method: 'POST',
        body: JSON.stringify({
          action: 'contact',
          name: name.trim(),
          email: email.trim(),
          subject: subject.trim(),
          message: message.trim(),
        }),
      });
      setSent(true);
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send message');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen footer={<Button label="Send message" onPress={send} loading={busy} />}>
      <BackButton onPress={() => navigation.goBack()} />
      <Text style={styles.title}>Contact</Text>
      <Text style={styles.line}>{settings.phone}</Text>
      <Text style={styles.line}>{settings.email}</Text>
      <Text style={styles.line}>{settings.address}</Text>
      <Text style={styles.line}>{settings.openingHours}</Text>
      {error ? <Notice text={error} /> : null}
      {sent ? <Text style={styles.ok}>Message sent to the restaurant.</Text> : null}
      <Field label="Name" value={name} onChangeText={setName} />
      <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      <Field label="Subject" value={subject} onChangeText={setSubject} />
      <Text style={styles.label}>Message</Text>
      <TextInput
        value={message}
        onChangeText={setMessage}
        multiline
        placeholder="How can we help?"
        placeholderTextColor="#A39BB4"
        style={styles.box}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 32, fontWeight: '800', color: colors.ink, marginBottom: 8 },
  line: { color: colors.muted, marginBottom: 4 },
  ok: { color: colors.green, fontWeight: '700', marginVertical: 10 },
  label: { marginTop: 4, marginBottom: 6, fontWeight: '800', color: colors.ink },
  box: {
    minHeight: 120,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    padding: 12,
    color: colors.ink,
    textAlignVertical: 'top',
  },
});
