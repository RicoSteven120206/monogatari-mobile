// LAYAR ONBOARDING — sama dengan monogatari_2.apk:
//   sambutan → (Buat akun / Masuk, boleh "Coba dulu tanpa akun") → sumber belajar (+ asal LPK)
//   → jadwal belajar (hari, jam, tanggal ujian) → intro 4 layar → Beranda.
// v6  : langkah sumber belajar punya kolom "Asal LPK" (opsional).
// v6.1: langkah "Apa targetmu?" DIHAPUS — Monogatari hanya untuk JFT-Basic (exam selalu 'JFT').
// v7  : kolom "Nama LPK" HANYA muncul saat pilihan "LPK / sekolah bahasa" dicentang (di dalam kartunya).
//       Pilihan sumber belajar berbentuk kartu berikon. Tanggal ujian dipilih dari kalender (ExamDateSheet).
//       Versi DEMO: pop up trial ikut ditawarkan setelah intro (supaya bisa dicoba tanpa server).
//       Paket 2: intro "Siklus belajar" menjelaskan 3 pertemuan per hari & flashcard interaktif mulai hari kedua.
// v8: teks flashcard mengikuti konsep baru — flashcard berupa soal dari latihan, dinilai otomatis dari cara
//     menjawab (benar, cepat, tanpa petunjuk = jarang muncul; salah / pakai petunjuk = lebih sering).
// ?step=target  : dipakai setelah layar Buat akun / Masuk (langsung ke sumber belajar).
// ?edit=1       : dari Pengaturan, hanya jadwal, tanpa intro.

import { Button, Chip, Icon, JpText, ProgressBar, Text, type IconName } from '@/components/atoms';
import { ExamDateField, ExamDateSheet } from '@/components/organisms';
import { ScreenTemplate } from '@/components/templates';
import { ENV } from '@/config/env';
import { useApp } from '@/store/AppStore';
import { colors, fonts, radius } from '@/theme/index';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, TextInput, View } from 'react-native';

const studyNihongo = require('../../assets/img/study_nihongo.webp');
const studyWoman = require('../../assets/img/study_woman.webp');

type Step = 'welcome' | 'sumber' | 'jadwal' | 'intro';
const LPK = 'LPK / sekolah bahasa';
const SOURCES: { label: string; icon: IconName }[] = [
  { label: 'Belajar mandiri', icon: 'leaf-outline' },
  { label: LPK, icon: 'school-outline' },
  { label: 'Kursus online', icon: 'laptop-outline' },
  { label: 'Buku (mis. Irodori)', icon: 'book-outline' },
  { label: 'YouTube / media sosial', icon: 'logo-youtube' },
  { label: 'Belum mulai', icon: 'time-outline' },
];
const DAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const TIMES = ['06.00', '12.00', '19.00', '21.00'];

export default function OnboardingScreen() {
  const params = useLocalSearchParams<{ edit?: string; step?: string }>();
  const editing = params.edit === '1';
  const { state, updateProfile, offerTrial } = useApp();
  const p = state.profile;

  const [step, setStep] = useState<Step>(editing ? 'jadwal' : params.step === 'target' || params.step === 'sumber' ? 'sumber' : 'welcome');
  const [intro, setIntro] = useState(0);
  const [sources, setSources] = useState<string[]>(p.sources ?? []);
  const [lpk, setLpk] = useState(p.lpk ?? '');
  const [days, setDays] = useState<string[]>(p.studyDays ?? []);
  const [time, setTime] = useState<string | null>(p.studyTime ?? null);
  const [examDate, setExamDate] = useState<string | null>(p.examDate ?? null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const fromLpk = sources.includes(LPK);

  // akun lama yang sudah pernah onboarding (mis. baru masuk di HP baru) langsung ke Beranda
  if (!editing && p.onboarded && step !== 'intro') return <Redirect href="/" />;

  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const saveProfile = () =>
    updateProfile({
      exam: 'JFT',
      sources,
      // nama LPK hanya disimpan jika pilihan LPK dicentang
      lpk: fromLpk && lpk.trim() ? lpk.trim() : null,
      studyDays: days,
      studyTime: time,
      examDate,
    });

  const finishJadwal = () => {
    saveProfile();
    if (editing) return router.canGoBack() ? router.back() : router.replace('/pengaturan');
    setStep('intro');
  };

  const finishIntro = () => {
    updateProfile({ onboarded: true, introDone: true, startedAt: new Date().toISOString() });
    // versi DEMO tanpa server: tawarkan trial di sini supaya pop up bisa diuji
    if (ENV.demo) offerTrial();
    router.replace('/');
  };

  // bilah atas APK: tombol kembali + progres langkah (1/2, 2/2)
  const header = (n: number, onBack: () => void) => (
    <View style={styles.top}>
      <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Kembali" hitSlop={10} style={styles.back}>
        <Text variant="h2" tone="muted">‹</Text>
      </Pressable>
      <View style={{ flex: 1 }}>
        <ProgressBar value={n / 2} height={6} />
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
            <Text variant="small" tone="faint" align="center">Gratis · 3 pertemuan per hari</Text>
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

  // ----- 2. sumber belajar -----
  if (step === 'sumber') {
    return (
      <ScreenTemplate
        header={header(1, () => (router.canGoBack() ? router.back() : setStep('welcome')))}
        footer={<Button title="Lanjut" onPress={() => setStep('jadwal')} />}
        gap={10}>
        <Text variant="h1">Kamu belajar dari mana?</Text>
        <Text tone="muted">Monogatari melengkapi sumber belajar utamamu. Boleh pilih lebih dari satu.</Text>
        {SOURCES.map((s) => {
          const on = sources.includes(s.label);
          const isLpk = s.label === LPK;
          return (
            <View key={s.label} style={[styles.opt, on && styles.optOn]}>
              <Pressable
                onPress={() => setSources(toggle(sources, s.label))}
                style={styles.optRow}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={s.label}>
                <View style={[styles.optIcon, on && { backgroundColor: colors.redSoft }]}>
                  <Icon name={s.icon} size={18} color={on ? colors.red : colors.ink2} />
                </View>
                <Text variant="bodyBold" style={{ flex: 1 }}>{s.label}</Text>
                <View style={[styles.box, on && styles.boxOn]}>{on ? <Icon name="checkmark" size={15} color="#FFFFFF" /> : null}</View>
              </Pressable>

              {isLpk && on ? (
                <View style={styles.lpk}>
                  <Text variant="label" tone="red">NAMA LPK (OPSIONAL)</Text>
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
                  <Text variant="small" tone="faint">Membantu kami menyesuaikan materi. Boleh dikosongkan.</Text>
                </View>
              ) : null}
            </View>
          );
        })}
      </ScreenTemplate>
    );
  }

  // ----- 3. jadwal belajar -----
  if (step === 'jadwal') {
    return (
      <ScreenTemplate
        header={header(2, () => (editing ? (router.canGoBack() ? router.back() : router.replace('/pengaturan')) : setStep('sumber')))}
        footer={<Button title={editing ? 'Simpan' : 'Selesai'} onPress={finishJadwal} />}>
        <View style={styles.row}>
          <Image source={studyWoman} style={styles.miniPic} resizeMode="contain" accessibilityIgnoresInvertColors />
          <Text variant="h1" style={{ flex: 1 }}>Jadwal belajarmu</Text>
        </View>
        <Text tone="muted">Target 3 pertemuan per hari (± 35 menit). Bisa diubah kapan saja di Pengaturan.</Text>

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
        <ExamDateField value={examDate} onPress={() => setCalendarOpen(true)} />
        <Text variant="small" tone="muted">
          Kalau sudah ada tanggal ujian, jadwal ulang kartu bisa disesuaikan supaya semua sempat diulang sebelum hari H (fitur premium).
        </Text>

        <ExamDateSheet
          visible={calendarOpen}
          value={examDate}
          onClose={() => setCalendarOpen(false)}
          onPick={(key) => {
            setExamDate(key);
            setCalendarOpen(false);
          }}
        />
      </ScreenTemplate>
    );
  }

  // ----- 4. intro 4 layar -----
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
      <Card><JpText size={16} style={{ color: colors.green, fontWeight: '700' }}>漢字 · kanji</JpText><Text variant="small" tone="muted">Huruf bergambar yang punya arti. Mulai di Fase Lanjut (A1–A2), selalu dengan cara baca di atasnya.</Text></Card>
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
      <Text tone="muted">Target 3 pertemuan per hari. Pengulangan inilah yang membuat materi menempel.</Text>
      {[
        ['覚', '1 · Flashcard interaktif', 'Soal dari latihan sebelumnya. Cukup jawab, kami yang menilai: cepat & tanpa petunjuk = jarang muncul. Mulai hari kedua.'],
        ['物', '2 · Materi dasar', 'Huruf baru dan kosakatanya, lengkap dengan suara cara bacanya.'],
        ['話', '3 · Cerita', 'Percakapan pendek yang langsung memakai huruf & kata tadi.'],
        ['練', '4 · Latihan', 'Soal huruf, kosakata, dan cerita, bisa pakai petunjuk. Soal yang salah atau dibantu petunjuk muncul lagi di flashcard besok.'],
      ].map(([ic, t, s]) => (
        <Card key={t}>
          <View style={styles.row}>
            <View style={styles.ic}><JpText size={20}>{ic}</JpText></View>
            <View style={{ flex: 1 }}><Text variant="bodyBold">{t}</Text><Text variant="small" tone="muted">{s}</Text></View>
          </View>
        </Card>
      ))}
      <Tip><Text variant="small">Langkah 2–4 = satu pertemuan, diulang sampai 3 pertemuan per hari. Hari pertama belum ada flashcard; mulai hari kedua, flashcard interaktif selalu dikerjakan lebih dulu.</Text></Tip>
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
  opt: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 12 },
  optOn: { borderWidth: 2, borderColor: colors.red, paddingHorizontal: 13, paddingVertical: 11 },
  optRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  optIcon: { width: 34, height: 34, borderRadius: 11, backgroundColor: colors.muted, alignItems: 'center', justifyContent: 'center' },
  box: { width: 24, height: 24, borderRadius: 8, borderWidth: 2, borderColor: colors.line2, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.red, borderColor: colors.red },
  lpk: { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.line, gap: 7 },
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