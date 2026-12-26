// LAYAR ONBOARDING — sama dengan monogatari_2.apk:
//   sambutan → (Buat akun / Masuk, boleh "Coba dulu tanpa akun") → target ujian → sumber belajar
//   → jadwal belajar (hari, jam, tanggal ujian) → intro 4 layar → Beranda.
// v6: target hanya JFT-Basic (JLPT N4 dihapus) · langkah sumber belajar punya kolom
//     "Asal LPK" (opsional).
// ?step=target  : dipakai setelah layar Buat akun / Masuk.
// ?edit=1       : dari Pengaturan, hanya target + jadwal, tanpa intro.

import { Button, Chip, JpText, ProgressBar, Text } from '@/components/atoms';
import { OptionItem } from '@/components/molecules';
import { ScreenTemplate } from '@/components/templates';
import { formatTanggal, isValidDayKey } from '@/lib/date';
import { useApp } from '@/store/AppStore';
import { colors, fonts, radius } from '@/theme/index';
import type { ExamType } from '@/types/content';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, TextInput, View } from 'react-native';

const studyNihongo = require('../../assets/img/study_nihongo.webp');
const studyWoman = require('../../assets/img/study_woman.webp');

type Step = 'welcome' | 'target' | 'sumber' | 'jadwal' | 'intro';

const TARGETS: { exam: ExamType; title: string; sub: string }[] = [
  { exam: 'JFT', title: 'JFT-Basic', sub: 'Tes komputer, jadwal hampir tiap bulan · skor 10–250, lulus A2 di 200' },
];
const SOURCES = ['LPK / sekolah bahasa', 'Kursus online', 'Buku (mis. Irodori)', 'YouTube / media sosial', 'Belajar mandiri', 'Belum mulai'];
const DAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const TIMES = ['06.00', '12.00', '19.00', '21.00'];

export default function OnboardingScreen() {
  const params = useLocalSearchParams<{ edit?: string; step?: string }>();
  const editing = params.edit === '1';
  const { state, updateProfile } = useApp();
  const p = state.profile;

  const [step, setStep] = useState<Step>(editing || params.step === 'target' ? 'target' : 'welcome');
  const [intro, setIntro] = useState(0);
  const [exam, setExam] = useState<ExamType>('JFT');
  const [sources, setSources] = useState<string[]>(p.sources ?? []);
  const [lpk, setLpk] = useState(p.lpk ?? '');
  const [days, setDays] = useState<string[]>(p.studyDays ?? []);
  const [time, setTime] = useState<string | null>(p.studyTime ?? null);
  const [examDate, setExamDate] = useState(p.examDate ?? '');
  const dateOk = examDate === '' || isValidDayKey(examDate);

  // akun lama yang sudah pernah onboarding (mis. baru masuk di HP baru) langsung ke Beranda
  if (!editing && p.onboarded && step !== 'intro') return <Redirect href="/" />;

  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const saveProfile = () =>
    updateProfile({
      exam,
      sources,
      lpk: lpk.trim() ? lpk.trim() : null,
      studyDays: days,
      studyTime: time,
      examDate: examDate === '' ? null : examDate,
    });

  const finishJadwal = () => {
    saveProfile();
    if (editing) return router.canGoBack() ? router.back() : router.replace('/pengaturan');
    setStep('intro');
  };

  const finishIntro = () => {
    updateProfile({ onboarded: true, introDone: true, startedAt: new Date().toISOString() });
    router.replace('/');
  };

  // bilah atas APK: tombol kembali + progres langkah (1/3, 2/3, 3/3)
  const header = (n: number, onBack: () => void) => (
    <View style={styles.top}>
      <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Kembali" hitSlop={10} style={styles.back}>
        <Text variant="h2" tone="muted">‹</Text>
      </Pressable>
      <View style={{ flex: 1 }}>
        <ProgressBar value={n / 3} height={6} />
      </View>
    </View>
  );

  // ----- 1. sambutan -----
  if (step === 'welcome') {
    return (
      <ScreenTemplate
        scroll={false}
        footer={
          <>
            <Button title="Mulai sekarang" onPress={() => router.push({ pathname: '/masuk', params: { mode: 'daftar', next: 'onb' } })} />
            <Button title="Saya sudah punya akun" kind="secondary" onPress={() => router.push({ pathname: '/masuk', params: { mode: 'masuk', next: 'onb' } })} />
            <Text variant="small" tone="faint" align="center">Gratis · ± 15 menit per hari</Text>
          </>
        }>
        <View style={styles.welcome}>
          <View style={styles.blob}>
            <Image source={studyNihongo} style={styles.welcomePic} resizeMode="contain" accessibilityLabel="Orang belajar bahasa Jepang" />
          </View>
          <View style={styles.seal}>
            <Text color="#FFFFFF" style={styles.sealText}>物語</Text>
          </View>
          <Text variant="title" align="center">Monogatari</Text>
          <Text tone="muted" align="center">
            Pendamping belajar bahasa Jepang untuk calon pekerja ke Jepang. Belajar lewat cerita pendek, lalu diingatkan tepat sebelum lupa.
          </Text>
          <View style={styles.tags}>
            {['📖 Cerita harian', '🧠 Flashcard FSRS', '🎯 Simulasi JFT-Basic'].map((t) => (
              <View key={t} style={styles.tag}><Text variant="small" tone="muted" style={{ fontSize: 11.5 }}>{t}</Text></View>
            ))}
          </View>
        </View>
      </ScreenTemplate>
    );
  }

  // ----- 2. target ujian -----
  if (step === 'target') {
    return (
      <ScreenTemplate
        header={header(1, () => (editing || router.canGoBack() ? router.back() : setStep('welcome')))}
        footer={<Button title="Lanjut" onPress={() => setStep(editing ? 'jadwal' : 'sumber')} />}>
        <Text variant="h1">Apa targetmu?</Text>
        <Text tone="muted">Materi, cerita, dan Simulasi Tes di Monogatari disiapkan untuk ujian JFT-Basic.</Text>
        {TARGETS.map((t) => (
          <OptionItem key={t.exam} text={t.title} subtitle={t.sub} selected={exam === t.exam} onPress={() => setExam(t.exam)} />
        ))}
        <Text variant="small" tone="faint" align="center">JFT-Basic dipakai untuk visa Tokutei Ginou (SSW).</Text>
      </ScreenTemplate>
    );
  }

  // ----- 3. sumber belajar -----
  if (step === 'sumber') {
    return (
      <ScreenTemplate header={header(2, () => setStep('target'))} footer={<Button title="Lanjut" onPress={() => setStep('jadwal')} />}>
        <Text variant="h1">Sekarang kamu belajar dari mana?</Text>
        <Text tone="muted">Monogatari melengkapi sumber belajar utamamu. Boleh pilih lebih dari satu.</Text>
        <View style={styles.chips}>
          {SOURCES.map((s) => (
            <Chip key={s} label={s} selected={sources.includes(s)} onPress={() => setSources(toggle(sources, s))} />
          ))}
        </View>

        <Text variant="label" style={styles.ch}>ASAL LPK (OPSIONAL)</Text>
        <TextInput
          value={lpk}
          onChangeText={setLpk}
          placeholder="Contoh: LPK Sakura Bandung"
          placeholderTextColor={colors.placeholder}
          maxLength={80}
          autoCapitalize="words"
          returnKeyType="done"
          style={styles.input}
          accessibilityLabel="Nama LPK, opsional"
        />
        <Text variant="small" tone="faint">
          {sources.includes('LPK / sekolah bahasa')
            ? 'Isi nama LPK-mu supaya kami bisa menyesuaikan materi. Boleh dikosongkan.'
            : 'Kalau kamu belajar di LPK, tulis namanya di sini. Boleh dikosongkan.'}
        </Text>
      </ScreenTemplate>
    );
  }

  // ----- 4. jadwal belajar -----
  if (step === 'jadwal') {
    return (
      <ScreenTemplate
        header={header(3, () => setStep(editing ? 'target' : 'sumber'))}
        footer={<Button title={editing ? 'Simpan' : 'Selesai'} onPress={finishJadwal} disabled={!dateOk} />}>
        <View style={styles.row}>
          <Image source={studyWoman} style={styles.miniPic} resizeMode="contain" accessibilityIgnoresInvertColors />
          <Text variant="h1" style={{ flex: 1 }}>Jadwal belajarmu</Text>
        </View>
        <Text tone="muted">Sekitar 15 menit per hari. Bisa diubah kapan saja di Pengaturan.</Text>

        <Text variant="label" style={styles.ch}>HARI BELAJAR</Text>
        <View style={styles.chips}>
          {DAYS.map((d) => (
            <Chip key={d} label={d} selected={days.includes(d)} onPress={() => setDays(toggle(days, d))} />
          ))}
        </View>

        <Text variant="label" style={styles.ch}>JAM BELAJAR</Text>
        <View style={styles.chips}>
          {TIMES.map((t) => (
            <Chip key={t} label={t} selected={time === t} onPress={() => setTime(t)} />
          ))}
        </View>

        <Text variant="label" style={styles.ch}>TANGGAL UJIAN (OPSIONAL)</Text>
        <TextInput
          value={examDate}
          onChangeText={(t) => setExamDate(t.trim())}
          placeholder="TAHUN-BULAN-TANGGAL, mis. 2027-03-14"
          placeholderTextColor={colors.placeholder}
          keyboardType="numbers-and-punctuation"
          maxLength={10}
          style={[styles.input, !dateOk && { borderColor: colors.red }]}
          accessibilityLabel="Tanggal ujian"
        />
        {!dateOk ? <Text variant="small" tone="red">Tanggal belum benar. Contoh: 2027-03-14</Text> : null}
        {examDate && dateOk ? <Text variant="small" tone="green">Ujian: {formatTanggal(examDate)}</Text> : null}
        <Text variant="small" tone="muted">
          Kalau sudah ada tanggal ujian, jadwal ulang kartu bisa disesuaikan supaya semua sempat diulang sebelum hari H (fitur premium).
        </Text>
      </ScreenTemplate>
    );
  }

  // ----- 5. intro 4 layar -----
  const last = intro === INTRO.length - 1;
  return (
    <ScreenTemplate
      header={
        <View style={styles.top}>
          <Pressable onPress={() => (intro === 0 ? setStep('jadwal') : setIntro(intro - 1))} accessibilityRole="button" accessibilityLabel="Kembali" hitSlop={10} style={styles.back}>
            <Text variant="h2" tone="muted">‹</Text>
          </Pressable>
          <View style={{ flex: 1 }}>
            <ProgressBar value={(intro + 1) / INTRO.length} height={6} />
          </View>
          <Pressable onPress={finishIntro} accessibilityRole="button" hitSlop={10}>
            <Text variant="bodyBold" tone="red">Lewati</Text>
          </Pressable>
        </View>
      }
      footer={<Button title={last ? 'Mulai belajar' : 'Lanjut'} onPress={() => (last ? finishIntro() : setIntro(intro + 1))} />}>
      {INTRO[intro]()}
    </ScreenTemplate>
  );
}

// ---------- isi intro (teks dari APK) ----------
function Card({ children, center }: { children: React.ReactNode; center?: boolean }) {
  return <View style={[styles.card, center && { alignItems: 'center' }]}>{children}</View>;
}
function Tip({ children }: { children: React.ReactNode }) {
  return <View style={styles.tip}>{children}</View>;
}
function Mark({ text, kind }: { text: string; kind: 'k' | 'g' }) {
  return <Text style={{ backgroundColor: kind === 'k' ? colors.kotoba : colors.bunpoSoft, fontFamily: fonts.bold }}> {text} </Text>;
}
function Word({ jp, ro, kind }: { jp: string; ro: string; kind?: 'k' | 'g' }) {
  return (
    <View style={{ alignItems: 'center', marginRight: 6 }}>
      <JpText size={22} style={kind ? { backgroundColor: kind === 'k' ? colors.kotoba : colors.bunpoSoft, borderRadius: 6, paddingHorizontal: 4 } : undefined}>{jp}</JpText>
      <Text variant="small" tone="faint">{ro}</Text>
    </View>
  );
}

const INTRO: (() => React.ReactNode)[] = [
  () => (
    <>
      <Text variant="h1">Bahasa Jepang punya 3 jenis huruf</Text>
      <Text tone="muted">Monogatari mengenalkannya bergantian, sedikit demi sedikit.</Text>
      <Card center>
        <Text style={{ fontSize: 24, lineHeight: 34 }}>
          <JpText size={24} style={{ color: colors.red }}>わたし は </JpText>
          <JpText size={24} style={{ color: colors.blue }}>インドネシア</JpText>
          <JpText size={24} style={{ color: colors.green }}>人</JpText>
          <JpText size={24} style={{ color: colors.red }}> です</JpText>
          <JpText size={24}>。</JpText>
        </Text>
        <Text tone="muted">Saya orang Indonesia.</Text>
      </Card>
      <Card><JpText size={16} style={{ color: colors.red, fontWeight: '700' }}>ひらがな · hiragana</JpText><Text variant="small" tone="muted">Huruf dasar. Fase 1 hanya memakai hiragana.</Text></Card>
      <Card><JpText size={16} style={{ color: colors.blue, fontWeight: '700' }}>カタカナ · katakana</JpText><Text variant="small" tone="muted">Untuk kata serapan dan nama negara. Masuk di fase 2.</Text></Card>
      <Card><JpText size={16} style={{ color: colors.green, fontWeight: '700' }}>漢字 · kanji</JpText><Text variant="small" tone="muted">Huruf bergambar yang punya arti. Masuk di fase 3, selalu dengan cara baca di atasnya.</Text></Card>
    </>
  ),
  () => (
    <>
      <Text variant="h1">Kotoba = kosakata</Text>
      <Text tone="muted">ことば adalah kata yang punya arti sendiri: benda, kegiatan, sapaan, sifat.</Text>
      <Card><View style={styles.row}><Word jp="いえ" ro="ie" kind="k" /><Text tone="muted">rumah</Text></View></Card>
      <Card><View style={styles.row}><Word jp="あおい" ro="aoi" kind="k" /><Text tone="muted">biru</Text></View></Card>
      <Tip><Text variant="small">Di cerita, kotoba diberi warna <Mark text="kuning" kind="k" />. Ketuk untuk melihat arti dan cara pakainya.</Text></Tip>
    </>
  ),
  () => (
    <>
      <Text variant="h1">Bunpō = tata bahasa</Text>
      <Text tone="muted">ぶんぽう adalah pola yang menyambung kata menjadi kalimat.</Text>
      <Card>
        <View style={[styles.row, { flexWrap: 'wrap' }]}>
          <Word jp="あなた" ro="anata" kind="k" /><Word jp="の" ro="no" kind="g" /><Word jp="いえ" ro="ie" kind="k" /><Word jp="ですか" ro="desu ka" kind="g" /><Word jp="。" ro="" />
        </View>
        <Text tone="muted">Ini rumahmu?</Text>
      </Card>
      <Card><Text variant="bodyBold"><Mark text="の" kind="g" /> = milik</Text><Text variant="small" tone="muted">あなた の いえ = rumah (milik) kamu.</Text></Card>
      <Tip><Text variant="small">Kotoba itu batu bata, bunpō semennya. Di cerita, bunpō diberi warna <Mark text="biru" kind="g" />.</Text></Tip>
    </>
  ),
  () => (
    <>
      <Text variant="h1">Siklus belajar setiap hari</Text>
      <Text tone="muted">± 15 menit. Pengulangan inilah yang membuat materi menempel.</Text>
      {[
        ['覚', '1 · Flashcard', 'Mengingat lagi materi kemarin dan sebelumnya, tepat sebelum kamu lupa.'],
        ['物', '2 · Baca materi', 'Huruf baru, lalu cerita pendek yang langsung memakainya.'],
        ['練', '3 · Latihan', 'Soal singkat dari cerita. Kata-katanya jadi kartu untuk besok.'],
      ].map(([ic, t, s]) => (
        <Card key={t}>
          <View style={styles.row}>
            <View style={styles.ic}><JpText size={20}>{ic}</JpText></View>
            <View style={{ flex: 1 }}><Text variant="bodyBold">{t}</Text><Text variant="small" tone="muted">{s}</Text></View>
          </View>
        </Card>
      ))}
      <Tip><Text variant="small">Hari pertama belum ada kartu untuk diulang, jadi urutannya: baca materi → latihan → cerita → kenalan flashcard. Mulai hari kedua, flashcard selalu dikerjakan lebih dulu.</Text></Tip>
      <Tip><Text variant="small">⚡ Membuka 1 pertemuan baru memakai 1 energi. Akun gratis dapat 2 energi setiap hari; Premium tanpa batas.</Text></Tip>
    </>
  ),
];

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4 },
  back: { width: 32, height: 36, alignItems: 'center', justifyContent: 'center' },
  welcome: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10 },
  blob: { width: 190, height: 170, borderRadius: 95, backgroundColor: '#FBEFE6', alignItems: 'center', justifyContent: 'center' },
  welcomePic: { width: 170, height: 150 },
  seal: {
    width: 62, height: 62, borderRadius: 16, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center', marginTop: -24,
    transform: [{ rotate: '-4deg' }], shadowColor: colors.red, shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 6 },
  },
  sealText: { fontSize: 22, lineHeight: 28, fontFamily: fonts.extrabold },
  tags: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginTop: 4 },
  tag: { backgroundColor: '#F2EEE5', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  ch: { marginTop: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  miniPic: { width: 64, height: 64 },
  input: {
    backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.line, borderRadius: radius.md,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, fontFamily: fonts.medium, color: colors.ink,
  },
  card: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 14, gap: 4 },
  tip: { backgroundColor: '#FFF6DF', borderWidth: 1, borderColor: '#F8E7B8', borderRadius: 14, paddingVertical: 12, paddingHorizontal: 14 },
  ic: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.redSoft, alignItems: 'center', justifyContent: 'center' },
});