import { Button, Surface, Text } from '@/components/atoms';
import { TopBar } from '@/components/molecules';
import { ScreenTemplate } from '@/components/templates';
import { ENV } from '@/config/env';
import { useAuth } from '@/hooks/useAuth';
import { useApp } from '@/store/AppStore';
import { colors, fonts, radius } from '@/theme/index';
import { router } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';

type Mode = 'login' | 'register';

export default function MasukScreen() {
  const auth = useAuth();
  const { state } = useApp();
  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const submit = async () => {
    const ok = mode === 'login' ? await auth.login(email, password) : await auth.register(name, email, password);
    if (ok) close();
  };

  const field = (key: 'name' | 'email' | 'password') =>
    auth.fieldErrors[key] ? <Text variant="small" tone="red">{auth.fieldErrors[key]}</Text> : null;

  const cardCount = Object.keys(state.cards).length;

  return (
    <ScreenTemplate
      header={<TopBar title={mode === 'login' ? 'Masuk' : 'Daftar'} onBack={close} backIcon="close" />}
      footer={
        <Button
          title={mode === 'login' ? 'Masuk' : 'Buat akun'}
          loading={auth.busy}
          disabled={ENV.offlineOnly}
          onPress={() => void submit()}
        />
      }>
      {ENV.offlineOnly ? (
        <Surface tone="warning">
          <Text variant="small" tone="warning">
            Aplikasi sedang dalam mode offline (EXPO_PUBLIC_OFFLINE_ONLY=true), jadi belum bisa masuk akun.
          </Text>
        </Surface>
      ) : null}

      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button title="Masuk" size="sm" kind={mode === 'login' ? 'dark' : 'secondary'} fullWidth={false} onPress={() => { setMode('login'); auth.clearErrors(); }} />
        <Button title="Daftar" size="sm" kind={mode === 'register' ? 'dark' : 'secondary'} fullWidth={false} onPress={() => { setMode('register'); auth.clearErrors(); }} />
      </View>

      {mode === 'register' ? (
        <View style={{ gap: 4 }}>
          <Text variant="label">Nama</Text>
          <TextInput value={name} onChangeText={setName} placeholder="Nama lengkap" placeholderTextColor={colors.placeholder} style={input} autoComplete="name" accessibilityLabel="Nama" />
          {field('name')}
        </View>
      ) : null}

      <View style={{ gap: 4 }}>
        <Text variant="label">Email</Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="nama@contoh.id"
          placeholderTextColor={colors.placeholder}
          style={input}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          accessibilityLabel="Email"
        />
        {field('email')}
      </View>

      <View style={{ gap: 4 }}>
        <Text variant="label">Kata sandi</Text>
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder={mode === 'register' ? 'Minimal 8 karakter' : 'Kata sandi'}
          placeholderTextColor={colors.placeholder}
          style={input}
          secureTextEntry
          autoCapitalize="none"
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          accessibilityLabel="Kata sandi"
          onSubmitEditing={() => void submit()}
        />
        {field('password')}
      </View>

      {auth.error ? (
        <Surface tone="warning">
          <Text variant="small" tone="warning">{auth.error}</Text>
        </Surface>
      ) : null}

      {cardCount > 0 ? (
        <Surface tone="info">
          <Text variant="small">Progres di perangkat ini ({cardCount} kartu) akan digabung ke akunmu.</Text>
        </Surface>
      ) : null}
    </ScreenTemplate>
  );
}

const input = {
  backgroundColor: colors.surface,
  borderWidth: 1.5,
  borderColor: colors.line,
  borderRadius: radius.md,
  paddingHorizontal: 14,
  paddingVertical: 12,
  fontSize: 16,
  fontFamily: fonts.medium,
  color: colors.ink,
} as const;