import { Button, Surface, Text } from '@/components/atoms';
import { OptionItem, TopBar } from '@/components/molecules';
import { ScreenTemplate } from '@/components/templates';
import { formatTanggal, isValidDayKey } from '@/lib/date';
import { useApp } from '@/store/AppStore';
import type { DailyMinutes } from '@/store/types';
import { colors, fonts, radius } from '@/theme/index';
import type { ExamType } from '@/types/content';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, TextInput, View } from 'react-native';

const studyNihongo = require('../../assets/img/study_nihongo.webp');

const SLIDES = [
  {
    title: 'Flashcard mengingatkanmu\ntepat sebelum lupa',
    body: 'Jadwal ulang dihitung otomatis (FSRS). Cukup jawab jujur: Lupa, Sulit, Bisa, atau Mudah.',
  },
  {
    title: 'Gratis untuk belajar,\nPremium untuk siap ujian',
    body: 'Materi, cerita, flashcard, dan 1 simulasi gratis. Premium menambah simulasi tanpa batas, pembahasan, dan rencana belajar.',
  },
];

export default function OnboardingScreen() {
  const { edit } = useLocalSearchParams<{ edit?: string }>();
  const editing = edit === '1';
  const { state, updateProfile } = useApp();
  const p = state.profile;

  const [step, setStep] = useState(editing ? 3 : 0); // 0 sambutan · 1-2 slide · 3 ujian · 4 tanggal & target
  const [name, setName] = useState(p.name);
  const [exam, setExam] = useState<ExamType>(p.exam);
  const [examDate, setExamDate] = useState(p.examDate ?? '');
  const [minutes, setMinutes] = useState<DailyMinutes>(p.dailyMinutes);

  const dateOk = examDate === '' || isValidDayKey(examDate);

  const finish = () => {
    updateProfile({
      onboarded: true,
      name: name.trim(), // kosong → tampil "Teman"; nama akun dipakai setelah login
      exam,
      examDate: examDate === '' ? null : examDate,
      dailyMinutes: minutes,
      ...(editing ? {} : { startedAt: new Date().toISOString() }),
    });
    if (editing && router.canGoBack()) router.back();
    else router.replace('/');
  };

  // ----- sambutan (APK: layar pertama) -----
  if (step === 0) {
    return (
      <ScreenTemplate
        scroll={false}
        footer={
          <>
            <Button title="Mulai sekarang" onPress={() => setStep(1)} />
            <Button title="Saya sudah punya akun" kind="secondary" onPress={() => router.push({ pathname: '/masuk', params: { mode: 'masuk' } })} />
            <Text variant="small" tone="faint" align="center">Gratis · ± 15 menit per hari</Text>
          </>
        }>
        <View style={styles.welcome}>
          <Image source={studyNihongo} style={styles.welcomePic} resizeMode="contain" accessibilityIgnoresInvertColors />
          <View style={styles.seal}>
            <Text color="#FFFFFF" style={styles.sealText}>物語</Text>
          </View>
          <Text variant="title" align="center">Monogatari</Text>
          <Text tone="muted" align="center">
            Pendamping belajar bahasa Jepang untuk calon pekerja ke Jepang. Belajar lewat cerita pendek, lalu diingatkan tepat sebelum lupa.
          </Text>
          <View style={styles.tags}>
            {['📖 Cerita harian', '🧠 Flashcard FSRS', '🎯 Simulasi JFT & N4'].map((t) => (
              <View key={t} style={styles.tag}><Text variant="small" tone="muted" style={{ fontSize: 11.5 }}>{t}</Text></View>
            ))}
          </View>
        </View>
      </ScreenTemplate>
    );
  }

  // ----- slide kenalan (2 slide) -----
  if (step < 3) {
    const s = SLIDES[step - 1];
    return (
      <ScreenTemplate
        scroll={false}
        footer={
          <>
            <View style={{ flexDirection: 'row', gap: 6, justifyContent: 'center', marginBottom: 6 }}>
              {[1, 2].map((i) => (
                <View key={i} style={{ width: i === step ? 18 : 7, height: 7, borderRadius: 4, backgroundColor: i === step ? colors.red : colors.line2 }} />
              ))}
            </View>
            <Button title="Lanjut" onPress={() => setStep(step + 1)} />
            <Button title="Lewati" kind="ghost" onPress={() => setStep(3)} style={{ alignSelf: 'center' }} />
          </>
        }>
        <View style={{ flex: 1, justifyContent: 'center', gap: 16 }}>
          <Text variant="h1">{s.title}</Text>
          <Text tone="muted">{s.body}</Text>
        </View>
      </ScreenTemplate>
    );
  }

  // ----- pilih ujian -----
  if (step === 3) {
    return (
      <ScreenTemplate
        header={editing ? <TopBar title="Ubah pengaturan ujian" onBack={() => router.back()} /> : undefined}
        footer={<Button title="Lanjut" onPress={() => setStep(4)} />}>
        <Text variant="label">Langkah 1 dari 2</Text>
        <Text variant="h1">Ujian apa yang kamu siapkan?</Text>
        <Text tone="muted">Materi belajarnya sama. Pilihan ini mengatur simulasi, cara menilai, dan analisis.</Text>
        <OptionItem text="JFT-Basic" subtitle="Lulus A2 = skor 200 (rentang 10–250)" selected={exam === 'JFT'} onPress={() => setExam('JFT')} />
        <OptionItem text="JLPT N4" subtitle="Lulus 90/180 + batas minimal tiap bagian" selected={exam === 'N4'} onPress={() => setExam('N4')} />
        <Text variant="small" tone="muted">Belum tahu? Pilih JFT dulu, bisa diganti di Pengaturan.</Text>
        <Text variant="label" style={{ marginTop: 8 }}>Nama panggilan</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="contoh: Ayu"
          placeholderTextColor={colors.placeholder}
          style={inputStyle}
          accessibilityLabel="Nama panggilan"
          maxLength={30}
        />
      </ScreenTemplate>
    );
  }

  // ----- tanggal ujian & target -----
  return (
    <ScreenTemplate footer={<Button title={editing ? 'Simpan' : 'Mulai belajar'} onPress={finish} disabled={!dateOk} />}>
      <Pressable onPress={() => setStep(3)} accessibilityRole="button">
        <Text variant="label">‹ Langkah 2 dari 2</Text>
      </Pressable>
      <Text variant="h1">Kapan tanggal ujianmu?</Text>
      <Text tone="muted">Format TAHUN-BULAN-TANGGAL. Kosongkan jika belum tahu.</Text>
      <TextInput
        value={examDate}
        onChangeText={(t) => setExamDate(t.trim())}
        placeholder="2027-03-14"
        placeholderTextColor={colors.placeholder}
        keyboardType="numbers-and-punctuation"
        maxLength={10}
        style={[inputStyle, !dateOk && { borderColor: colors.red }]}
        accessibilityLabel="Tanggal ujian"
      />
      {!dateOk ? <Text variant="small" tone="red">Tanggal belum benar. Contoh: 2027-03-14</Text> : null}
      {examDate && dateOk ? (
        <Surface tone="success">
          <Text>Ujian: {formatTanggal(examDate)}</Text>
        </Surface>
      ) : null}

      <Text variant="label" style={{ marginTop: 8 }}>Target harian</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {([10, 15, 20] as const).map((m) => (
          <Pressable
            key={m}
            onPress={() => setMinutes(m)}
            accessibilityRole="radio"
            accessibilityState={{ selected: minutes === m }}
            style={{
              flex: 1,
              padding: 12,
              borderRadius: radius.md,
              borderWidth: 1.5,
              alignItems: 'center',
              borderColor: minutes === m ? colors.red : colors.line,
              backgroundColor: minutes === m ? colors.redSoft : colors.surface,
            }}>
            <Text variant="h3">{m} mnt</Text>
          </Pressable>
        ))}
      </View>
    </ScreenTemplate>
  );
}

const inputStyle = {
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

const styles = StyleSheet.create({
  welcome: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10 },
  welcomePic: { width: 170, height: 150 },
  seal: {
    width: 62,
    height: 62,
    borderRadius: 16,
    backgroundColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-4deg' }],
    shadowColor: colors.red,
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
  },
  sealText: { fontSize: 22, lineHeight: 28, fontFamily: fonts.extrabold },
  tags: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginTop: 4 },
  tag: { backgroundColor: '#F2EEE5', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
});