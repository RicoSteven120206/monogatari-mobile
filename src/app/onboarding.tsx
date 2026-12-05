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
import { Pressable, TextInput, View } from 'react-native';

const SLIDES = [
  {
    title: 'Belajar 10–15 menit,\nlewat cerita kerja di Jepang',
    body: 'Huruf, kosakata, dan tata bahasa muncul di cerita. Sedikit tapi rutin setiap hari.',
  },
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

  const [step, setStep] = useState(editing ? 3 : 0); // 0-2 slide · 3 ujian · 4 tanggal & target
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

  // ----- slide kenalan -----
  if (step < 3) {
    const s = SLIDES[step];
    return (
      <ScreenTemplate
        scroll={false}
        footer={
          <>
            <View style={{ flexDirection: 'row', gap: 6, justifyContent: 'center', marginBottom: 6 }}>
              {SLIDES.map((_, i) => (
                <View key={i} style={{ width: i === step ? 18 : 7, height: 7, borderRadius: 4, backgroundColor: i === step ? colors.red : colors.line }} />
              ))}
            </View>
            <Button title="Lanjut" onPress={() => setStep(step + 1)} />
            {step === 0 ? <Button title="Sudah punya akun? Masuk" kind="ghost" onPress={() => router.push('/masuk')} /> : null}
          </>
        }>
        <View style={{ flex: 1, justifyContent: 'center', gap: 16 }}>
          {step === 0 ? (
            <View style={{ width: 88, height: 88, borderRadius: 16, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-4deg' }] }}>
              <Text color="#FFFFFF" style={{ fontSize: 30, lineHeight: 38 }}>物語</Text>
            </View>
          ) : null}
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
        <Text variant="small" tone="muted">Belum tahu? Pilih JFT dulu, bisa diganti di Profil.</Text>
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