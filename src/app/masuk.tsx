// LAYAR MASUK / BUAT AKUN — tampilan mengikuti monogatari_2.apk ("Simpan progresmu").
// Setelah berhasil: profil & progres dari server digabung, lalu kembali ke layar sebelumnya.

import { Button, Surface, Text } from '@/components/atoms';
import { TopBar } from '@/components/molecules';
import { ScreenTemplate } from '@/components/templates';
import { ENV } from '@/config/env';
import { useAuth } from '@/hooks/useAuth';
import { useApp } from '@/store/AppStore';
import { colors, fonts, radius } from '@/theme/index';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, TextInput, View } from 'react-native';

const studyWoman = require('../../assets/img/study_woman.webp');

type Mode = 'login' | 'register';

export default function MasukScreen() {
  const auth = useAuth();
  const { state, offerTrial } = useApp();
  const params = useLocalSearchParams<{ mode?: string; next?: string }>();
  const fromOnboarding = params.next === 'onb';
  const [mode, setMode] = useState<Mode>(params.mode === 'daftar' ? 'register' : 'login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  // dari sambutan onboarding: lanjut ke pilih target (alur APK); selain itu kembali ke layar sebelumnya
  const close = () => {
    if (fromOnboarding) return router.replace({ pathname: '/onboarding', params: { step: 'target' } });
    return router.canGoBack() ? router.back() : router.replace('/');
  };

  const submit = async () => {
    const ok = mode === 'login' ? await auth.login(email, password) : await auth.register(name, email, password);
    // v6: akun baru berhasil dibuat → pop up free trial 7 hari tampil di Beranda
    if (ok && mode === 'register') offerTrial();
    if (ok) close();
  };

  const field = (key: 'name' | 'email' | 'password') =>
    auth.fieldErrors[key] ? <Text variant="small" tone="danger">{auth.fieldErrors[key]}</Text> : null;
  const err = (key: 'name' | 'email' | 'password') => (auth.fieldErrors[key] ? styles.inputErr : null);

  const cardCount = Object.keys(state.cards).length;
  const register = mode === 'register';
  const switchMode = () => {
    setMode(register ? 'login' : 'register');
    auth.clearErrors();
  };

  return (
    <ScreenTemplate header={<TopBar title={register ? 'Buat akun' : 'Masuk'} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}>
      <View style={styles.hero}>
        <Image source={studyWoman} style={styles.pic} resizeMode="contain" accessibilityIgnoresInvertColors />
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="h1">{register ? 'Simpan progresmu' : 'Selamat datang lagi'}</Text>
          <Text tone="muted">
            {register ? 'Dengan akun, kartu dan progres belajarmu aman walau ganti HP.' : 'Masuk untuk melanjutkan progres dari akunmu.'}
          </Text>
        </View>
      </View>

      {ENV.offlineOnly ? (
        <Surface tone="warning">
          <Text variant="small" tone="warning">
            Aplikasi sedang dalam mode offline (EXPO_PUBLIC_OFFLINE_ONLY=true), jadi belum bisa masuk akun.
          </Text>
        </Surface>
      ) : null}

      {register ? (
        <View style={styles.fld}>
          <Text variant="bodyBold" style={styles.lbl}>Nama</Text>
          <TextInput value={name} onChangeText={setName} placeholder="Nama panggilan" placeholderTextColor={colors.placeholder} style={[styles.input, err('name')]} autoComplete="name" accessibilityLabel="Nama" />
          {field('name')}
        </View>
      ) : null}

      <View style={styles.fld}>
        <Text variant="bodyBold" style={styles.lbl}>Email</Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="nama@email.com"
          placeholderTextColor={colors.placeholder}
          style={[styles.input, err('email')]}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          accessibilityLabel="Email"
        />
        {field('email')}
      </View>

      <View style={styles.fld}>
        <Text variant="bodyBold" style={styles.lbl}>Password</Text>
        <View>
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder={register ? 'Minimal 8 karakter' : 'Password'}
            placeholderTextColor={colors.placeholder}
            style={[styles.input, styles.inputPass, err('password')]}
            secureTextEntry={!showPass}
            autoCapitalize="none"
            autoComplete={register ? 'new-password' : 'current-password'}
            accessibilityLabel="Password"
            onSubmitEditing={() => void submit()}
          />
          <Pressable onPress={() => setShowPass((v) => !v)} style={styles.eye} accessibilityRole="button" accessibilityLabel={showPass ? 'Sembunyikan password' : 'Lihat password'} hitSlop={8}>
            <Text variant="small" tone="blue" style={{ fontFamily: fonts.bold }}>{showPass ? 'Sembunyi' : 'Lihat'}</Text>
          </Pressable>
        </View>
        {field('password')}
      </View>

      {auth.error ? (
        <Surface tone="danger">
          <Text variant="small" tone="danger">{auth.error}</Text>
        </Surface>
      ) : null}

      <Button title={register ? 'Buat akun' : 'Masuk'} loading={auth.busy} disabled={ENV.offlineOnly} onPress={() => void submit()} />

      <View style={styles.switch}>
        <Text variant="small" tone="faint">{register ? 'Sudah punya akun?' : 'Belum punya akun?'} </Text>
        <Pressable onPress={switchMode} accessibilityRole="button" hitSlop={8}>
          <Text variant="body" tone="blue" style={{ fontFamily: fonts.bold }}>{register ? 'Masuk' : 'Buat akun'}</Text>
        </Pressable>
      </View>

      <Button title="Coba dulu tanpa akun" kind="secondary" onPress={close} />
      <Text variant="small" tone="faint" align="center">
        {cardCount > 0
          ? `Progres di perangkat ini (${cardCount} kartu) akan digabung ke akunmu setelah masuk.`
          : 'Bisa buat akun nanti di Pengaturan. Selama belum punya akun, data hanya tersimpan di HP ini.'}
      </Text>
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  pic: { width: 92, height: 110 },
  fld: { gap: 6 },
  lbl: { fontSize: 14 },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.line2,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 16,
    fontFamily: fonts.medium,
    color: colors.ink,
  },
  inputPass: { paddingRight: 84 },
  inputErr: { borderColor: colors.danger, backgroundColor: '#FFFBFA' },
  eye: { position: 'absolute', right: 14, top: 0, bottom: 0, justifyContent: 'center' },
  switch: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
});