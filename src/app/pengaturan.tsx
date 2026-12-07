import { Button, Chip, Surface, Text } from '@/components/atoms';
import { TopBar } from '@/components/molecules';
import { SyncStatusCard } from '@/components/organisms';
import { ScreenTemplate } from '@/components/templates';
import { ENV } from '@/config/env';
import { useAuth } from '@/hooks/useAuth';
import { useContent } from '@/hooks/useContent';
import { useSync } from '@/hooks/useSync';
import { useToast } from '@/hooks/useToast';
import { formatTanggal, isValidDayKey } from '@/lib/date';
import { useApp } from '@/store/AppStore';
import { helpLevel } from '@/store/selectors';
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
  const { state, updateProfile, resetAll } = useApp();
  const { content } = useContent();
  const sync = useSync();
  const auth = useAuth();
  const toast = useToast();
  const { profile } = state;
  const [examDate, setExamDate] = useState(profile.examDate ?? '');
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
          <Text variant="bodyBold">{profile.premium ? '✨ Premium aktif' : 'Gratis'}</Text>
          <Text variant="small" tone="muted">
            {profile.premium
              ? profile.premiumUntil
                ? `Sampai ${formatTanggal(profile.premiumUntil.slice(0, 10))}`
                : 'Simulasi tanpa batas & pembahasan'
              : 'Buka simulasi tanpa batas, pembahasan, dan analisis'}
          </Text>
        </View>
        <Text variant="h3" tone="faint">›</Text>
      </Pressable>

      <Text variant="label" style={styles.ch}>PROFIL</Text>
      <Surface gap={8}>
        <Text variant="small" tone="muted">Target</Text>
        <View style={styles.chips}>
          <Chip label="JFT-Basic" selected={profile.exam === 'JFT'} onPress={() => updateProfile({ exam: 'JFT' })} />
          <Chip label="JLPT N4" selected={profile.exam === 'N4'} onPress={() => updateProfile({ exam: 'N4' })} />
        </View>
        <Text variant="small" tone="faint">Simulasi dan penilaiannya mengikuti target ini.</Text>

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

      <Text variant="label" style={styles.ch}>TENTANG</Text>
      <Text variant="small" tone="faint" align="center">
        Monogatari 2.0.0 · konten {content.version === 0 ? 'bawaan' : `versi ${content.version}`}. Penjadwalan memakai FSRS lewat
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
});