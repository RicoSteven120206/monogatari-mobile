// LAYAR FLASHCARD (sesi FSRS) — aturan prototype v0.3.
// - antrean dibuat SEKALI saat layar dibuka (lihat sessionQueue di selectors.ts):
//     hari normal  : semua jatuh tempo, minimal 15 (ditambah "ulang lebih awal")
//     mode kembali : maksimal 30 kartu, sisanya dicicil besok
//     urutan       : Lupa → Sulit → Bisa → Mudah
// - kartu "Lupa" diulang sekali lagi di akhir sesi (tidak menambah jatah 30)
// - sesi habis → finishFlashcard(): flashcard hari ini selesai, streak jalan
// - web: Spasi = balik kartu, 1–4 = nilai
// - pertama kali: tutorial singkat tombol penilaian
// - v4.8: layar selesai menjelaskan apa yang diselesaikan (sebaran nilai) + posisi di sesi hari ini

import { Button, Text } from '@/components/atoms';
import { GRADE_VIVID } from '@/components/molecules/RateButton';
import { DoneList, FinishHeader, FlashCard, RatingBar, SessionTracker, StampCard } from '@/components/organisms';
import { ScreenTemplate, SessionTemplate } from '@/components/templates';
import { useContent } from '@/hooks/useContent';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { cardFace, speakTextFor } from '@/lib/cards';
import { daysUntilMaterial, FC_MAX_COMEBACK, FC_MIN, MATERIAL_HOLD_LIMIT } from '@/lib/flashQueue';
import { previewIntervals, Rating, type Grade } from '@/lib/fsrs';
import { speakJa } from '@/lib/speech';
import { useApp } from '@/store/AppStore';
import { streakStamp, todaySession } from '@/store/progressSelectors';
import { dueCardIds, helpLevel, isPremium, meetingLock, nextMeeting, sessionQueue } from '@/store/selectors';
import { colors, fonts, space } from '@/theme/index';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, View } from 'react-native';

const gutspose = require('../../assets/img/gutspose.webp');
const studyWoman = require('../../assets/img/study_woman.webp');

/** Tutorial pertama kali (teks dari APK). */
const TUTORIAL: [string, string][] = [
  ['Ini kartu flashcard', 'Bagian depan berisi huruf atau kata Jepang. Bagian belakang berisi cara baca dan artinya.'],
  ['Coba ingat dulu sebelum dibalik', 'Usaha mengingat inilah yang membuat kata menempel di otak. Ini langkah paling penting.'],
  ['Sekarang ketuk kartunya', 'Balik kartu untuk melihat jawabannya.'],
  ['Pilih tombol yang paling jujur', 'Lupa: tidak ingat, muncul lagi sebentar lagi. Sulit: ingat tapi lama, muncul cukup cepat. Bisa: ingat dengan baik, muncul beberapa hari lagi. Mudah: langsung ingat, muncul lebih lama lagi. Tidak ada nilai di sini; jawaban jujur membuat jadwalmu pas.'],
  ['Kapan kartu muncul lagi?', 'Monogatari menghitung jadwal setiap kartu dengan algoritma FSRS: tepat saat peluang kamu ingat turun ke sekitar 90%. Kartu yang kamu nilai "Lupa" muncul paling dulu di sesi berikutnya, kartu "Mudah" paling belakang.'],
];

const DEMO_FACE = { id: 'demo', front: 'いえ', romaji: 'ie', meaning: 'rumah', kind: 'kata' as const, partOfSpeech: 'kata benda' };

export default function FlashcardScreen() {
  useStudyTimer();
  const { state, reviewCard, setTutorialDone, startFlashcard, finishFlashcard } = useApp();
  const { content } = useContent();

  // antrean, mode, dan kartu "ulang lebih awal" dihitung SEKALI di awal sesi
  const [session] = useState(() => sessionQueue(state, content));
  const mode = session.plan.mode;
  const early = useMemo(() => new Set(session.plan.earlyIds), [session]);
  const [queue, setQueue] = useState<string[]>(session.ids);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [stats, setStats] = useState({ reviewed: 0, remembered: 0, again: 0, hard: 0, good: 0, easy: 0 });
  const [showTutorial, setShowTutorial] = useState(!state.tutorialDone);
  const [tutStep, setTutStep] = useState(0);
  const [tutFlip, setTutFlip] = useState(false);
  const showRomaji = helpLevel(state) === 1;
  const repeated = useRef(new Set<string>());

  const id = queue[idx];
  const face = id ? cardFace(content, id) : null;
  const card = id ? state.cards[id] : undefined;
  const finished = !face;
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  // catat mode kembali saat sesi dimulai (agar mode tidak berubah di tengah hari)
  useEffect(() => {
    if (queue.length > 0) startFlashcard(mode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // sesi habis → flashcard hari ini selesai
  useEffect(() => {
    if (finished && stats.reviewed > 0) finishFlashcard();
  }, [finished, stats.reviewed, finishFlashcard]);

  const intervals = useMemo(
    () => (card ? previewIntervals(card, { premium: isPremium(state), examDate: state.profile.examDate }) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [card, state.profile.premium, state.entitlements.localPremiumUntil, state.profile.examDate],
  );

  const flip = () => {
    if (flipped || !face) return;
    setFlipped(true);
    speakJa(speakTextFor(face));
  };

  const rate = (grade: Grade) => {
    if (!id || !flipped) return;
    reviewCard(id, grade);
    const key = grade === Rating.Again ? 'again' : grade === Rating.Hard ? 'hard' : grade === Rating.Good ? 'good' : 'easy';
    setStats((s) => ({ ...s, reviewed: s.reviewed + 1, remembered: s.remembered + (grade === Rating.Again ? 0 : 1), [key]: s[key] + 1 }));
    if (grade === Rating.Again && !repeated.current.has(id)) {
      repeated.current.add(id);
      setQueue((q) => [...q, id]); // ulang sekali di akhir sesi
    }
    setFlipped(false);
    setIdx((i) => i + 1);
  };

  // pintasan keyboard (web)
  const flipRef = useRef(flip);
  const rateRef = useRef(rate);
  flipRef.current = flip;
  rateRef.current = rate;
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        flipRef.current();
      }
      const n = Number(e.key);
      if (n >= 1 && n <= 4) rateRef.current(n as Grade);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // ----- tutorial pertama kali (5 langkah, gaya APK) -----
  if (showTutorial) {
    const [title, body] = TUTORIAL[tutStep];
    const last = tutStep === TUTORIAL.length - 1;
    const endTutorial = () => {
      setTutorialDone();
      setShowTutorial(false);
    };
    return (
      <SessionTemplate
        title="Kenalan dengan flashcard"
        hideTitle
        onClose={endTutorial}
        progress={(tutStep + 1) / TUTORIAL.length}
        footer={
          <Button
            title={last ? 'Mulai flashcard' : 'Lanjut'}
            disabled={tutStep === 2 && !tutFlip}
            onPress={() => (last ? endTutorial() : setTutStep((n) => n + 1))}
          />
        }>
        <Text variant="h1">{title}</Text>
        <Text tone="muted">{body}</Text>
        <FlashCard face={DEMO_FACE} flipped={tutStep >= 3 || tutFlip} onFlip={() => tutStep === 2 && setTutFlip(true)} showRomaji />
        {tutStep === 3 ? <RatingBar intervals={null} alreadyRepeated onRate={() => {}} /> : null}
      </SessionTemplate>
    );
  }

  // ----- sesi selesai -----
  if (finished) {
    const remaining = dueCardIds(state, content).length;
    const next = nextMeeting(state, content);
    const unlocked = !!next && !meetingLock(state, content, next).locked;
    const comebackLeft = mode === 'comeback' && remaining > 0;
    const hold = mode === 'comeback' && remaining > MATERIAL_HOLD_LIMIT;
    const session = todaySession(state, content);
    const stamp = stats.reviewed > 0 ? streakStamp(state) : null;
    const nextLabel = next?.kind === 'tes' ? 'mini tes' : 'materi';

    let title = 'Flashcard hari ini selesai';
    let sub = 'Kamu mengulang kartu lama. Materi baru belum dikerjakan.';
    let pic = gutspose;
    if (stats.reviewed === 0) {
      title = mode === 'comeback' ? 'Cicilan hari ini sudah beres' : 'Tidak ada kartu';
      sub = mode === 'comeback'
        ? `Batas ${FC_MAX_COMEBACK} kartu hari ini sudah tercapai. Lanjut besok ya.`
        : 'Belum ada kartu yang jatuh tempo.';
    } else if (comebackLeft) {
      title = `${stats.reviewed} kartu diulang 👏`;
      sub = `Target hari ini tercapai, streak tetap jalan. Sisa ${remaining} kartu tertunda dicicil besok, maksimal ${FC_MAX_COMEBACK} kartu per hari.`;
      pic = studyWoman;
    }

    const dist: [keyof typeof GRADE_VIVID, string, number][] = [
      ['again', 'Lupa', stats.again],
      ['hard', 'Sulit', stats.hard],
      ['good', 'Bisa', stats.good],
      ['easy', 'Mudah', stats.easy],
    ];

    return (
      <ScreenTemplate
        footer={
          <>
            {next && unlocked ? <Button title={`Lanjut ke ${nextLabel}`} onPress={() => router.replace(`/materi/${next.id}`)} /> : null}
            <Button title="Kembali ke beranda" kind={next && unlocked ? 'secondary' : 'primary'} onPress={() => router.dismissTo('/')} />
          </>
        }>
        <FinishHeader
          kind="flashcard"
          tag="FLASHCARD HARIAN"
          title={title}
          sub={sub}
          art={<Image source={pic} style={styles.winPic} resizeMode="contain" accessibilityIgnoresInvertColors />}
        />
        {stats.reviewed > 0 ? (
          <DoneList
            items={[
              {
                title: `Flashcard · ${stats.reviewed} kartu dinilai`,
                detail: `ingat ${stats.remembered} · lupa ${stats.again}${stats.again > 0 ? ' (sudah diulang di akhir sesi)' : ''}`,
              },
            ]}>
            <View style={styles.dist}>
              {dist.map(([k, , n]) => (n > 0 ? <View key={k} style={{ flex: n, backgroundColor: GRADE_VIVID[k] }} /> : null))}
            </View>
            <View style={styles.distLabels}>
              {dist.map(([k, label, n]) => (
                <Text key={k} variant="small" tone="muted" style={{ fontSize: 11, fontFamily: fonts.bold }}>
                  {label} {n}
                </Text>
              ))}
            </View>
          </DoneList>
        ) : null}
        {hold ? (
          <View style={styles.tip}>
            <Text variant="small">
              Materi baru dibuka lagi setelah sisa kartu tertunda tinggal {MATERIAL_HOLD_LIMIT} atau kurang. Perkiraan:{' '}
              {daysUntilMaterial(remaining)} hari lagi.
            </Text>
          </View>
        ) : null}
        <SessionTracker session={session} />
        {stamp ? <StampCard stamp={stamp} /> : null}
      </ScreenTemplate>
    );
  }

  // ----- kartu -----
  const isEarly = early.has(id);
  const subheader =
    mode === 'comeback' ? (
      <View style={styles.pill2}>
        <Text variant="small" tone="blue" style={styles.pill2Text}>🌱 Mode kembali pelan-pelan · maks. {FC_MAX_COMEBACK} kartu hari ini</Text>
      </View>
    ) : isEarly ? (
      <View style={styles.pill2}>
        <Text variant="small" tone="blue" style={styles.pill2Text}>⏩ Ulang lebih awal · menggenapi minimal {FC_MIN} kartu</Text>
      </View>
    ) : undefined;

  return (
    <SessionTemplate
      title="Flashcard"
      hideTitle
      onClose={close}
      progress={idx / queue.length}
      right={
        <View style={styles.right}>
          <View style={styles.badge}>
            <Text variant="small" color="#FFFFFF" style={styles.badgeText}>{Math.min(idx + 1, queue.length)}/{queue.length}</Text>
          </View>
          <Pressable onPress={() => { setTutStep(0); setTutFlip(false); setShowTutorial(true); }} accessibilityRole="button" accessibilityLabel="Cara pakai flashcard" hitSlop={8} style={styles.help}>
            <Text variant="bodyBold" tone="blue">?</Text>
          </Pressable>
        </View>
      }
      subheader={subheader}>
      <Text variant="bodyBold" style={styles.lbl2}>{flipped ? 'Seberapa ingat tadi?' : 'Ingat-ingat dulu, lalu balik kartunya'}</Text>
      <FlashCard face={face} flipped={flipped} onFlip={flip} onSpeak={() => speakJa(speakTextFor(face))} showRomaji={showRomaji} />
      {flipped ? <RatingBar intervals={intervals} alreadyRepeated={repeated.current.has(id)} onRate={rate} /> : null}
    </SessionTemplate>
  );
}

const styles = StyleSheet.create({
  winPic: { width: 150, height: 150 },
  dist: { flexDirection: 'row', height: 8, borderRadius: 5, overflow: 'hidden', backgroundColor: colors.line },
  distLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: -4 },
  tip: { backgroundColor: colors.warningSoft, borderWidth: 1, borderColor: colors.warningLine, borderRadius: 14, padding: 13 },
  pill2: { backgroundColor: colors.blueSoft2, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14 },
  pill2Text: { fontFamily: fonts.semibold },
  right: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  badge: { backgroundColor: colors.navy, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5 },
  badgeText: { fontFamily: fonts.extrabold, fontSize: 11.5, lineHeight: 15 },
  help: { width: 32, height: 40, alignItems: 'center', justifyContent: 'center' },
  lbl2: { marginTop: space.xs, marginBottom: 2 },
});