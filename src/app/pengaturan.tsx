// LAYAR PENGATURAN (dibuka dari ⚙ di Beranda) — tampilan mengikuti monogatari_2.apk:
// AKUN · LANGGANAN · PROFIL (target ujian, tanggal ujian, target harian) ·
// TAHAP BANTUAN · DATA · TENTANG.
// Isinya sama dengan layar Profil versi sebelumnya; hanya tampilannya yang berubah.
// Versi DEMO (EXPO_PUBLIC_DEMO=true) punya bagian tambahan ALAT DEMO: info build, cek OTA update,
// premium mode uji, dan reset data. Di versi production bagian ini tidak ada.
// v5: bagian SERVER → layar "Tes koneksi backend" (muncul jika server dipakai, atau di versi demo).
// v5.5: bagian SUARA → layar "Suara Jepang" (pilih suara Jepang di HP & kecepatan).
// v6: target hanya JFT-Basic · kolom Asal LPK · status Premium/trial dari isPremium ·
//     Alat demo: isi ulang energi.

import { Button, Chip, Surface, Text } from '@/components/atoms';
import { TopBar } from '@/components/molecules';
import { SyncStatusCard } from '@/components/organisms';
import { ScreenTemplate } from '@/components/templates';
import { ENV } from '@/config/env';
import { PREMIUM_PLANS, rupiah } from '@/config/pricing';
import { useAuth } from '@/hooks/useAuth';
import { useContent } from '@/hooks/useContent';
import { useSync } from '@/hooks/useSync';
import { useToast } from '@/hooks/useToast';
import { appInfo, checkUpdateNow } from '@/lib/appInfo';
import { formatTanggal, isValidDayKey } from '@/lib/date';
import { SPEEDS, useJapaneseVoices } from '@/lib/speech';
import { useApp } from '@/store/AppStore';
import { energyLeft, energyMax, helpLevel, isPremium, onTrial, premiumUntil } from '@/store/selectors';
import type { DailyMinutes, HelpLevel } from '@/store/types';
import { colors, fonts, radius, space } from '@/theme/index';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Image, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

const studyNihongo = require('../../assets/img/study_nihongo.webp');

/** Konfirmasi yang bekerja di Android & web. */
function confirm(title: string, message: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onYes();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Batal', style: 'cancel' },
    { text: 'Ya', style: 'destructive', onPress: onYes },
  ]);
}

const HELP_OPTIONS: { value: 'auto' | HelpLevel; label: string }[] = [
  { value: 'auto', label: 'Otomatis' },
  { value: 1, label: 'Tahap 1' },
  { value: 2, label: 'Tahap 2' },
  { value: 3, label: 'Tahap 3' },
];

export default function PengaturanScreen() {
  const { state, updateProfile, resetAll, refillEnergy } = useApp();
  const { content } = useContent();
  const sync = useSync();
  const auth = useAuth();
  const toast = useToast();
  const { profile } = state;
  const [examDate, setExamDate] = useState(profile.examDate ?? '');
  const [lpk, setLpk] = useState(profile.lpk ?? '');
  const premium = isPremium(state);
  const trialing = onTrial(state);
  const until = premiumUntil(state);
  const energy = energyLeft(state);
  const [checking, setChecking] = useState(false);
  const info = appInfo();
  const jaVoice = useJapaneseVoices();
  const dateOk = examDate === '' || isValidDayKey(examDate);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const saveDate = () => {
    if (!dateOk) return;
    updateProfile({ examDate: examDate === '' ? null : examDate });
    toast(examDate ? `Tanggal ujian disimpan: ${formatTanggal(examDate)}` : 'Tanggal ujian dikosongkan');
  };

  const logout = () => {
    const warn =
      sync.pending > 0
        ? `Masih ada ${sync.pending} perubahan yang belum terkirim. Jika sedang offline, perubahan itu akan hilang.`
        : 'Data belajar di perangkat ini akan dihapus. Progres di server tetap aman.';
    confirm('Keluar dari akun?', warn, () => void auth.logout());
  };

  const checkUpdate = async () => {
    setChecking(true);
    const res = await checkUpdateNow();
    setChecking(false);
    if (res === 'none') toast('Sudah versi terbaru.');
    else if (res === 'disabled') toast('OTA update tidak aktif di mode development / web.');
    else if (res === 'error') toast('Gagal mengecek update. Periksa koneksi internet.');
    // 'reloading' → aplikasi dimuat ulang dengan versi baru
  };

  return (
    <ScreenTemplate header={<TopBar title="Pengaturan" onBack={close} />} gap={space.sm + 2}>
      <Text variant="label" style={styles.ch}>AKUN</Text>
      <SyncStatusCard
        authStatus={state.auth.status}
        user={auth.user}
        pending={sync.pending}
        syncing={sync.syncing}
        lastSyncedAt={sync.lastSyncedAt}
        lastError={sync.lastError}
        offlineMode={ENV.offlineOnly}
        onSync={() => void sync.syncNow()}
        onLogin={(mode) => router.push({ pathname: '/masuk', params: { mode } })}
        onLogout={logout}
        logoutBusy={auth.busy}
      />

      <Text variant="label" style={styles.ch}>LANGGANAN</Text>
      <Pressable
        onPress={() => router.push('/premium')}
        accessibilityRole="button"
        style={({ pressed }) => [styles.linkCard, pressed && { transform: [{ scale: 0.985 }] }]}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="bodyBold">{premium ? (trialing ? '✨ Trial Premium aktif' : '✨ Premium aktif') : 'Gratis'}</Text>
          <Text variant="small" tone="muted">
            {premium
              ? until
                ? `Sampai ${formatTanggal(until.slice(0, 10))} · energi tanpa batas`
                : 'Energi tanpa batas & semua Simulasi Tes'
              : `⚡ ${Number.isFinite(energy) ? energy : 0}/${energyMax(state)} energi hari ini · Premium mulai ${rupiah(PREMIUM_PLANS[0].price)}/bln`}
          </Text>
        </View>
        <Text variant="h3" tone="faint">›</Text>
      </Pressable>

      <Text variant="label" style={styles.ch}>PROFIL</Text>
      <Surface gap={8}>
        <Text variant="small" tone="muted">Target</Text>
        <View style={styles.chips}>
          <Chip label="JFT-Basic" selected onPress={() => updateProfile({ exam: 'JFT' })} />
        </View>
        <Text variant="small" tone="faint">Materi dan Simulasi Tes disiapkan untuk JFT-Basic.</Text>

        <Text variant="small" tone="muted" style={styles.mt}>Asal LPK (opsional)</Text>
        <TextInput
          value={lpk}
          onChangeText={setLpk}
          onEndEditing={() => updateProfile({ lpk: lpk.trim() ? lpk.trim() : null })}
          onBlur={() => updateProfile({ lpk: lpk.trim() ? lpk.trim() : null })}
          placeholder="Contoh: LPK Sakura Bandung"
          placeholderTextColor={colors.placeholder}
          maxLength={80}
          autoCapitalize="words"
          accessibilityLabel="Asal LPK, opsional"
          style={styles.input}
        />

        <Text variant="small" tone="muted" style={styles.mt}>Tanggal ujian</Text>
        <TextInput
          value={examDate}
          onChangeText={setExamDate}
          placeholder="TTTT-BB-HH, contoh 2027-03-14"
          placeholderTextColor={colors.placeholder}
          keyboardType="numbers-and-punctuation"
          maxLength={10}
          accessibilityLabel="Tanggal ujian"
          style={[styles.input, !dateOk && styles.inputErr]}
        />
        {!dateOk ? <Text variant="small" tone="danger">Format tanggal: TTTT-BB-HH</Text> : null}
        <Pressable onPress={saveDate} accessibilityRole="button" hitSlop={8} style={{ alignSelf: 'flex-start' }}>
          <Text variant="small" tone="blue" style={{ fontFamily: fonts.bold }}>Simpan tanggal</Text>
        </Pressable>

        <Text variant="small" tone="muted" style={styles.mt}>Target belajar harian</Text>
        <View style={styles.chips}>
          {([10, 15, 20] as DailyMinutes[]).map((m) => (
            <Chip key={m} label={`${m} menit`} selected={profile.dailyMinutes === m} onPress={() => updateProfile({ dailyMinutes: m })} />
          ))}
        </View>
      </Surface>

      <Text variant="label" style={styles.ch}>TAHAP BANTUAN (ROMAJI & ARTI DI FLASHCARD DAN LATIHAN)</Text>
      <View style={styles.chips}>
        {HELP_OPTIONS.map((o) => (
          <Chip key={String(o.value)} label={o.label} selected={profile.helpMode === o.value} onPress={() => updateProfile({ helpMode: o.value })} />
        ))}
      </View>
      <Text variant="small" tone="faint" align="center">
        Otomatis: Tahap 1 di 4 minggu pertama (romaji + arti), Tahap 2 sampai bulan ke-3 (arti saja), Tahap 3 setelahnya (tanpa
        keduanya). Sekarang: Tahap {helpLevel(state)}.
      </Text>

      <Text variant="label" style={styles.ch}>DATA</Text>
      {state.auth.status === 'guest' ? (
        <Button
          title="Hapus semua data & mulai ulang"
          kind="dangerGhost"
          onPress={() => confirm('Hapus semua data?', 'Progres, kartu, dan riwayat di perangkat ini akan dihapus.', () => void resetAll())}
        />
      ) : (
        <Text variant="small" tone="muted">Data tersimpan di akunmu. Untuk menghapus data di HP ini, pilih Keluar di bagian Akun.</Text>
      )}

      <Text variant="label" style={styles.ch}>SUARA</Text>
      <Pressable
        onPress={() => router.push('/audio-tes')}
        accessibilityRole="button"
        style={({ pressed }) => [styles.linkCard, pressed && { transform: [{ scale: 0.985 }] }]}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="bodyBold">🔊 Suara Jepang</Text>
          <Text variant="small" tone={jaVoice.loading || jaVoice.active ? 'muted' : 'danger'}>
            {jaVoice.loading
              ? 'Memeriksa suara HP…'
              : jaVoice.active
                ? `${jaVoice.settings.voiceId ? jaVoice.active.name : `Otomatis · ${jaVoice.active.name}`} · ${SPEEDS[jaVoice.settings.speed].label}`
                : 'Belum ada suara Jepang — ketuk untuk memasang'}
          </Text>
        </View>
        <Text variant="h3" tone="faint">›</Text>
      </Pressable>

      {!ENV.offlineOnly || ENV.demo ? (
        <>
          <Text variant="label" style={styles.ch}>SERVER</Text>
          <Pressable
            onPress={() => router.push('/backend-tes')}
            accessibilityRole="button"
            style={({ pressed }) => [styles.linkCard, pressed && { transform: [{ scale: 0.985 }] }]}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="bodyBold">🔌 Tes koneksi backend</Text>
              <Text variant="small" tone="muted">
                {ENV.offlineOnly ? 'Mode offline: server tidak dipanggil' : ENV.apiUrl}
              </Text>
            </View>
            <Text variant="h3" tone="faint">›</Text>
          </Pressable>
        </>
      ) : null}

      {ENV.demo ? (
        <>
          <Text variant="label" style={styles.ch}>ALAT DEMO</Text>
          <Surface gap={8} style={styles.demoBox}>
            <Text variant="small">
              <Text variant="small" style={{ fontFamily: fonts.bold }}>Versi {info.version} · {info.variant}</Text>
              {'\n'}Kanal: {info.channel} · Sumber: {info.source}
            </Text>
            <Text variant="small">
              {ENV.skipWait ? '⏩ Mode demo: penahanan "mode kembali" dilewati. Flashcard tetap wajib dulu dan energi tetap berlaku; isi ulang energi dengan tombol di bawah.' : 'Aturan waktu belajar aktif seperti versi production.'}
            </Text>
            <Text variant="small" tone="muted">
              Update OTA diunduh otomatis saat aplikasi dibuka dan dipakai saat dibuka berikutnya. Tekan tombol di bawah untuk langsung
              memakai versi terbaru.
            </Text>
            <Button title="Cek update sekarang" kind="secondary" loading={checking} onPress={() => void checkUpdate()} />
            <Button
              title={`Isi ulang energi +2 (sekarang ${Number.isFinite(energy) ? energy : '∞'})`}
              kind="secondary"
              onPress={() => {
                refillEnergy(2);
                toast('Energi +2 untuk hari ini');
              }}
            />
            <Button
              title={profile.premium ? 'Matikan premium (mode uji)' : 'Aktifkan premium (mode uji)'}
              kind="secondary"
              onPress={() => {
                updateProfile({ premium: !profile.premium });
                toast(profile.premium ? 'Premium dimatikan' : 'Premium aktif (mode uji)');
              }}
            />
            <Button
              title="Reset data demo"
              kind="dangerGhost"
              onPress={() => confirm('Reset data demo?', 'Semua progres di HP ini dihapus dan aplikasi kembali ke onboarding.', () => void resetAll())}
            />
          </Surface>
        </>
      ) : null}

      <Text variant="label" style={styles.ch}>TENTANG</Text>
      <Text variant="small" tone="faint" align="center">
        Monogatari {info.version}{ENV.demo ? ' (Demo)' : ''} · konten {content.version === 0 ? 'bawaan' : `versi ${content.version}`}. Penjadwalan memakai FSRS lewat
        library ts-fsrs (open-spaced-repetition, lisensi MIT). Data kata: JMdict (EDRDG), lisensi CC BY-SA 4.0. Soal simulasi meniru
        format ujian, bukan soal resmi.
      </Text>
      <Surface row gap={12}>
        <Image source={studyNihongo} style={styles.pic} resizeMode="contain" accessibilityIgnoresInvertColors />
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="bodyBold">Ilustrasi: いらすとや (Irasutoya)</Text>
          <Text variant="small" tone="muted">
            Gambar oleh Takashi Mifune, irasutoya.com. Dipakai non-komersial sesuai ketentuan penggunaan Irasutoya. Huruf antarmuka:
            Plus Jakarta Sans (SIL Open Font License).
          </Text>
        </View>
      </Surface>
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  ch: { marginTop: 10 },
  mt: { marginTop: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  linkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    padding: 15,
  },
  input: {
    borderWidth: 1.5,
    borderColor: colors.line2,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.ink,
    backgroundColor: '#FFFFFF',
  },
  inputErr: { borderColor: colors.danger },
  pic: { width: 56, height: 56 },
  demoBox: { backgroundColor: '#EEF2FF', borderColor: colors.blueSoft },
});