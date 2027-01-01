// LAYAR MASUK / BUAT AKUN — tampilan mengikuti monogatari_2.apk ("Simpan progresmu").
// Setelah berhasil: profil & progres dari server digabung, lalu kembali ke layar sebelumnya.
// v7 (kolom tertutup keyboard):
//   - ScreenTemplate sekarang menghindari keyboard → tombol & kolom tetap di atas keyboard.
//   - Saat keyboard terbuka, ilustrasi disembunyikan supaya kolom yang diisi tetap terlihat.
//   - Saat sebuah kolom disentuh, layar menggulir ke kolom itu (khusus Password di bawah).
//   - Tombol Enter di keyboard pindah ke kolom berikutnya; di kolom Password langsung mengirim.
//   - Indikator kekuatan password saat membuat akun.

import { Button, Icon, Surface, Text } from '@/components/atoms';
import { TopBar } from '@/components/molecules';
import { ScreenTemplate } from '@/components/templates';
import { ENV } from '@/config/env';
import { useAuth } from '@/hooks/useAuth';
import { useKeyboardVisible } from '@/hooks/useKeyboardVisible';
import { useApp } from '@/store/AppStore';
import { colors, fonts, radius } from '@/theme/index';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, TextInput, View, type ScrollViewInstance, type TextInputInstance } from 'react-native';

const studyWoman = require('../../assets/img/study_woman.webp');

type Mode = 'login' | 'register';
type Field = 'name' | 'email' | 'password';

/** Skor 0–4: panjang ≥ 8, ada angka, ada huruf besar/simbol, panjang ≥ 12. */
function passwordScore(p: string): number {
  if (!p) return 0;
  let s = 0;
  if (p.length >= 8) s++;
  if (/\d/.test(p)) s++;
  if (/[A-Z]/.test(p) || /[^A-Za-z0-9]/.test(p)) s++;
  if (p.length >= 12) s++;
  return s;
}
const STRENGTH = [
  { label: 'Terlalu pendek', color: colors.danger },
  { label: 'Lemah', color: colors.danger },
  { label: 'Sedang', color: colors.orange },
  { label: 'Cukup kuat', color: colors.green },
  { label: 'Kuat', color: colors.green },
];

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
  const [focused, setFocused] = useState<Field | null>(null);
  const keyboard = useKeyboardVisible();

  const scrollRef = useRef<ScrollViewInstance>(null);
  const emailRef = useRef<TextInputInstance>(null);
  const passRef = useRef<TextInputInstance>(null);
  const fieldY = useRef<Record<Field, number>>({ name: 0, email: 0, password: 0 });

  // setelah keyboard muncul & ilustrasi hilang, gulir supaya kolom yang disentuh terlihat
  const scrollToField = (f: Field) => {
    setFocused(f);
    setTimeout(() => scrollRef.current?.scrollTo({ y: Math.max(0, fieldY.current[f] - 12), animated: true }), 280);
  };

  // dari sambutan onboarding: lanjut ke sumber belajar (alur APK); selain itu kembali ke layar sebelumnya
  const close = () => {
    if (fromOnboarding) return router.replace({ pathname: '/onboarding', params: { step: 'target' } });
    return router.canGoBack() ? router.back() : router.replace('/');
  };

  const submit = async () => {
    const ok = mode === 'login' ? await auth.login(email, password) : await auth.register(name, email, password);
    // akun baru berhasil dibuat → pop up free trial 7 hari tampil di Beranda
    if (ok && mode === 'register') offerTrial();
    if (ok) close();
  };

  const fieldError = (key: Field) =>
    auth.fieldErrors[key] ? <Text variant="small" tone="danger">{auth.fieldErrors[key]}</Text> : null;
  const inputStyle = (key: Field) => [
    styles.input,
    focused === key && styles.inputFocus,
    auth.fieldErrors[key] ? styles.inputErr : null,
  ];

  const cardCount = Object.keys(state.cards).length;
  const register = mode === 'register';
  const score = passwordScore(password);
  const switchMode = () => {
    setMode(register ? 'login' : 'register');
    auth.clearErrors();
  };

  return (
    <ScreenTemplate
      scrollRef={scrollRef}
      header={<TopBar title={register ? 'Buat akun' : 'Masuk'} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}>
      {keyboard ? null : (
        <View style={styles.hero}>
          <Image source={studyWoman} style={styles.pic} resizeMode="contain" accessibilityIgnoresInvertColors />
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="h1">{register ? 'Simpan progresmu' : 'Selamat datang lagi'}</Text>
            <Text tone="muted">
              {register ? 'Dengan akun, kartu dan progres belajarmu aman walau ganti HP.' : 'Masuk untuk melanjutkan progres dari akunmu.'}
            </Text>
          </View>
        </View>
      )}

      {ENV.offlineOnly ? (
        <Surface tone="warning">
          <Text variant="small" tone="warning">
            Aplikasi sedang dalam mode offline (EXPO_PUBLIC_OFFLINE_ONLY=true), jadi belum bisa masuk akun.
          </Text>
        </Surface>
      ) : null}

      {register ? (
        <View style={styles.fld} onLayout={(e) => (fieldY.current.name = e.nativeEvent.layout.y)}>
          <Text variant="bodyBold" style={styles.lbl}>Nama</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Nama panggilan"
            placeholderTextColor={colors.placeholder}
            style={inputStyle('name')}
            autoComplete="name"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => emailRef.current?.focus()}
            onFocus={() => scrollToField('name')}
            onBlur={() => setFocused(null)}
            accessibilityLabel="Nama"
          />
          {fieldError('name')}
        </View>
      ) : null}

      <View style={styles.fld} onLayout={(e) => (fieldY.current.email = e.nativeEvent.layout.y)}>
        <Text variant="bodyBold" style={styles.lbl}>Email</Text>
        <TextInput
          ref={emailRef}
          value={email}
          onChangeText={setEmail}
          placeholder="nama@email.com"
          placeholderTextColor={colors.placeholder}
          style={inputStyle('email')}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passRef.current?.focus()}
          onFocus={() => scrollToField('email')}
          onBlur={() => setFocused(null)}
          accessibilityLabel="Email"
        />
        {fieldError('email')}
      </View>

      <View style={styles.fld} onLayout={(e) => (fieldY.current.password = e.nativeEvent.layout.y)}>
        <Text variant="bodyBold" style={styles.lbl}>Password</Text>
        <View>
          <TextInput
            ref={passRef}
            value={password}
            onChangeText={setPassword}
            placeholder={register ? 'Minimal 8 karakter' : 'Password'}
            placeholderTextColor={colors.placeholder}
            style={[...inputStyle('password'), styles.inputPass]}
            secureTextEntry={!showPass}
            autoCapitalize="none"
            autoComplete={register ? 'new-password' : 'current-password'}
            returnKeyType="done"
            onFocus={() => scrollToField('password')}
            onBlur={() => setFocused(null)}
            onSubmitEditing={() => void submit()}
            accessibilityLabel="Password"
          />
          <Pressable
            onPress={() => setShowPass((v) => !v)}
            style={styles.eye}
            accessibilityRole="button"
            accessibilityLabel={showPass ? 'Sembunyikan password' : 'Lihat password'}
            hitSlop={8}>
            <Icon name={showPass ? 'eye-off-outline' : 'eye-outline'} size={17} color={colors.blue} />
            <Text variant="small" tone="blue" style={{ fontFamily: fonts.bold }}>{showPass ? 'Sembunyi' : 'Lihat'}</Text>
          </Pressable>
        </View>
        {register && password.length > 0 ? (
          <View style={styles.strength} accessibilityLabel={`Kekuatan password: ${STRENGTH[score].label}`}>
            <View style={styles.bars}>
              {[1, 2, 3, 4].map((i) => (
                <View key={i} style={[styles.bar, { backgroundColor: i <= score ? STRENGTH[score].color : colors.line }]} />
              ))}
            </View>
            <Text variant="small" style={{ color: STRENGTH[score].color, fontFamily: fonts.bold }}>{STRENGTH[score].label}</Text>
          </View>
        ) : null}
        {fieldError('password')}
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
  inputFocus: { borderColor: colors.red, backgroundColor: '#FFFFFF' },
  inputPass: { paddingRight: 104 },
  inputErr: { borderColor: colors.danger, backgroundColor: '#FFFBFA' },
  eye: { position: 'absolute', right: 14, top: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: 5 },
  strength: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bars: { flex: 1, flexDirection: 'row', gap: 4 },
  bar: { flex: 1, height: 5, borderRadius: 3 },
  switch: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
});