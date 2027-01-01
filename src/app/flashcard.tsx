// LAYAR FLASHCARD — v8: SOAL DARI LATIHAN + INDIKATOR OTOMATIS.
// Pengguna tidak memilih Lupa/Sulit/Bisa/Mudah. Setiap kartu muncul sebagai soal dengan format latihan
// (Huruf · Kosakata · Pilih arti · Dengar, lib/flashQuiz.ts), lalu indikatornya dihitung dari cara menjawab:
//   salah / "Lihat jawaban" → Lupa · benar + petunjuk → Sulit · benar lambat → Sulit
//   benar normal tanpa petunjuk → Bisa · benar cepat tanpa petunjuk → Mudah
// - antrean dibuat SEKALI saat layar dibuka (sessionQueue): salah → sulit → bisa/baru → mudah, maks. 20/hari
// - petunjuk bertahap maks. 2 per soal (HintBox); pilihan yang dicoret tidak bisa dipilih
// - waktu: tidak dihitung saat aplikasi/tab tidak aktif; soal dengar diberi jeda AUDIO_GRACE_MS
// - salah → diulang sekali di akhir sesi ("percobaan ke-2"), tanpa menilai ulang kartunya
// - riwayat indikator kartu disimpan (reviewCard meta) → tampil sebagai "RIWAYAT" & kartu naik/turun
// - sesi habis → finishFlashcard(): flashcard hari ini selesai, pertemuan hari ini terbuka
// - /flashcard?mode=tambahan : LATIHAN TAMBAHAN kartu Lupa/Sulit. Soal & petunjuk sama, TIDAK mengubah jadwal.
// - web: 1–4 = pilih jawaban, H = petunjuk, Enter = lanjut
// v8 · Paket B — INDIKATOR HANYA DI FLASHCARD PENGENALAN (HP & web sama):
//   - sesi flashcard PERTAMA (state.tutorialDone masih false) = pengenalan: ada kartu "Kenalan dengan indikator",
//     setelah menjawab tampil alasan → indikator, 3 sinyal (jawaban, waktu, petunjuk), meter 4 tingkat,
//     riwayat kartu, dan ringkasan sebaran indikator.
//   - flashcard HARI BERIKUTNYA (dan latihan tambahan): TANPA indikator. Setelah menjawab hanya tampil
//     benar/salah, penjelasan, dan kapan muncul lagi. Bar soal berwarna hijau (benar) / merah (salah).
//   - indikator tetap dihitung & disimpan diam-diam (reviewCard) dan bisa dilihat di Progres → Kartu.
// v8 · Paket C — MODE UJI COBA (EXPO_PUBLIC_USER_TEST=true), langkah 7:
//   - flashcard dikerjakan di HARI YANG SAMA dengan kartu Pertemuan 1 (aturan "mulai besok" hanya dilewati di sini)
//   - urutan: kartu yang salah di latihan dulu (chip "Salah di latihan"), lalu kartu baru
//   - soal, petunjuk, penilaian, dan FSRS tetap sama persis; setelah selesai → /uji/selesai (langkah 8)

import { Button, Icon, JpText, Surface, Text } from '@/components/atoms';
import { OptionItem } from '@/components/molecules';
import { DoneList, FinishHeader, GradeMeter, GradeSignals, HintBox, SessionTracker, StampCard } from '@/components/organisms';
import { ScreenTemplate, SessionTemplate } from '@/components/templates';
import { USER_TEST, UT_MEETING_ID } from '@/config/userTest';
import { useContent } from '@/hooks/useContent';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { cardIdsForMeeting } from '@/lib/cards';
import { daysUntilMaterial, FC_MAX_DAILY, MATERIAL_HOLD_LIMIT } from '@/lib/flashQueue';
import {
  AUDIO_GRACE_MS,
  buildFlashQuestion,
  flashSource,
  gradeFor,
  KIND_LABEL,
  MAX_HINTS,
  SOURCE_LABEL,
  type FlashQuestion,
  type FlashSource,
  type GradeResult,
} from '@/lib/flashQuiz';
import { GRADE_KEY_OF, intervalLabel, previewIntervals, Rating, type GradeKey } from '@/lib/fsrs';
import { speakJa } from '@/lib/speech';
import { getUserTest, saveFlashResult } from '@/services/userTest';
import { useApp } from '@/store/AppStore';
import { hardCardIds, historyOf, INDICATOR_EMOJI, INDICATOR_LABEL, INDICATOR_ORDER, indicatorChange } from '@/store/cardSelectors';
import { streakStamp, todaySession } from '@/store/progressSelectors';
import { dueCardIds, flashcardDoneToday, helpLevel, isPremium, meetingLock, nextMeeting, sessionQueue } from '@/store/selectors';
import { colors, fonts, gradeColors, space } from '@/theme/index';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Platform, AppState as RNAppState, StyleSheet, View } from 'react-native';

const gutspose = require('../../assets/img/gutspose.webp');
const studyWoman = require('../../assets/img/study_woman.webp');

const SOURCE_COLOR: Record<FlashSource, { bg: string; fg: string }> = {
  'salah-latihan': { bg: colors.redSoft, fg: colors.red },
  salah: { bg: colors.redSoft, fg: colors.red },
  baru: { bg: colors.greenSoft, fg: colors.green },
  'jatuh-tempo': { bg: colors.warningSoft, fg: colors.orange },
  'lebih-awal': { bg: colors.muted, fg: colors.ink2 },
};

type Answer = {
  selected: number | null; // null = "Lihat jawaban"
  correct: boolean;
  revealed: boolean;
  ms: number;
  hints: number;
  result: GradeResult;
  nextLabel: string;
  change: { from: GradeKey; to: GradeKey; up: boolean } | null;
};

type Stats = { answered: number; correct: number; hints: number; timeMs: number } & Record<GradeKey, number>;

/** Rute /flashcard. `key` memastikan sesi dibuat ulang saat berpindah ke latihan tambahan. */
export default function FlashcardRoute() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const extra = mode === 'tambahan';
  return <FlashcardScreen key={extra ? 'tambahan' : 'harian'} extra={extra} />;
}

function FlashcardScreen({ extra }: { extra: boolean }) {
  useStudyTimer();
  const { state, reviewCard, setTutorialDone, startFlashcard, finishFlashcard } = useApp();
  const { content } = useContent();

  // mode uji coba (langkah 7): kartu Pertemuan 1 hari ini juga, yang salah di latihan paling dulu
  const [testRun] = useState(() => USER_TEST && !extra && getUserTest().step < 8);

  // antrean, mode, asal kartu, dan soal dibuat SEKALI di awal sesi
  const [session] = useState(() => {
    if (extra) return { plan: null, ids: hardCardIds(state, content, 10) };
    if (testRun) {
      const missed = new Set(getUserTest().missed);
      const ids = cardIdsForMeeting(content, UT_MEETING_ID).filter((id) => state.cards[id]);
      ids.sort((a, b) => Number(missed.has(b)) - Number(missed.has(a)));
      return { plan: null, ids };
    }
    const q = sessionQueue(state, content);
    return { plan: q.plan, ids: q.ids };
  });
  const mode = session.plan?.mode ?? 'normal';
  const [sources] = useState<Record<string, FlashSource>>(() => {
    const early = new Set(session.plan?.earlyIds ?? []);
    const out: Record<string, FlashSource> = {};
    for (const cid of session.ids) {
      const c = state.cards[cid];
      if (c) out[cid] = flashSource(c, early.has(cid));
    }
    return out;
  });
  const showReading = helpLevel(state) <= 2;
  // sesi pengenalan = flashcard pertama; dibaca SEKALI sebelum setTutorialDone() dipanggil
  const [intro] = useState(() => !state.tutorialDone && !extra);
  const [queue, setQueue] = useState<FlashQuestion[]>(() =>
    session.ids.map((cid, i) => buildFlashQuestion(content, cid, i, showReading)).filter((q): q is FlashQuestion => !!q),
  );
  const firstCount = useRef(queue.length);
  const [idx, setIdx] = useState(0);
  const [hints, setHints] = useState(0);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [done, setDone] = useState<GradeKey[]>([]); // indikator per soal (untuk bar bersegmen)
  const [stats, setStats] = useState<Stats>({ answered: 0, correct: 0, hints: 0, timeMs: 0, again: 0, hard: 0, good: 0, easy: 0 });
  const reviewed = useRef<string[]>([]);
  const repeated = useRef(new Set<string>());

  // --- waktu jawab: berhenti saat aplikasi / tab tidak aktif ---
  const shownAt = useRef(Date.now());
  const pausedMs = useRef(0);
  const hiddenAt = useRef<number | null>(null);
  useEffect(() => {
    const sub = RNAppState.addEventListener('change', (st) => {
      if (st === 'active') {
        if (hiddenAt.current) pausedMs.current += Date.now() - hiddenAt.current;
        hiddenAt.current = null;
      } else if (hiddenAt.current === null) {
        hiddenAt.current = Date.now();
      }
    });
    return () => sub.remove();
  }, []);

  const q = queue[idx];
  const finished = !q;
  // riwayat kartu SEBELUM soal ini dijawab (tidak ikut berubah setelah menjawab)
  const past = useMemo(
    () => (q && state.cards[q.cardId] ? historyOf(state.cards[q.cardId]).slice(-3) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [idx, q?.cardId],
  );
  const isRetry = idx >= firstCount.current;
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  useEffect(() => {
    if (!extra && queue.length > 0) startFlashcard(mode);
    if (!state.tutorialDone) setTutorialDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // soal baru: mulai hitung waktu; soal dengar langsung diputar
  useEffect(() => {
    shownAt.current = Date.now();
    pausedMs.current = 0;
    if (q?.kind === 'dengar' && q.audio) speakJa(q.audio);
  }, [q]);

  // sesi habis → flashcard hari ini selesai (bukan latihan tambahan)
  useEffect(() => {
    if (finished && stats.answered > 0 && !extra) finishFlashcard();
    // mode uji coba: simpan hasil asli → langkah 8
    if (finished && stats.answered > 0 && testRun) {
      saveFlashResult({ benar: stats.correct, total: stats.answered });
      router.replace('/uji/selesai');
    }
  }, [finished, stats.answered, stats.correct, extra, testRun, finishFlashcard]);

  const opts = useMemo(
    () => ({ premium: isPremium(state), examDate: state.profile.examDate }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.profile.premium, state.entitlements.localPremiumUntil, state.profile.examDate],
  );

  const elapsed = () => {
    const raw = Date.now() - shownAt.current - pausedMs.current;
    return Math.max(0, q?.kind === 'dengar' ? raw - AUDIO_GRACE_MS : raw);
  };

  const submit = (selected: number | null) => {
    if (!q || answer) return;
    const ms = elapsed();
    const revealed = selected === null;
    const correct = !revealed && selected === q.answerIndex;
    const result = gradeFor({ correct, ms, hints, revealed, kind: q.kind });
    const key = GRADE_KEY_OF[result.grade];
    const card = state.cards[q.cardId];
    const again = result.grade === Rating.Again;

    let nextLabel = 'jadwal tidak berubah (latihan tambahan)';
    let change: Answer['change'] = null;
    if (!extra && !isRetry && card) {
      const days = previewIntervals(card, opts)[key];
      nextLabel = again ? 'di akhir sesi ini, lalu 10 menit lagi' : days < 1 ? 'hari ini' : `${intervalLabel(days)} lagi`;
      const prev = historyOf(card);
      const prevKey = prev.length ? GRADE_KEY_OF[prev[prev.length - 1].rating] : null;
      if (prevKey && prevKey !== key)
        change = { from: prevKey, to: key, up: INDICATOR_ORDER.indexOf(key) > INDICATOR_ORDER.indexOf(prevKey) };
      reviewCard(q.cardId, result.grade, { ms, hints, from: 'flashcard' });
      reviewed.current.push(q.cardId);
    } else if (isRetry && !extra) {
      nextLabel = 'sudah dijadwalkan dari percobaan pertama';
    }

    speakJa(q.speak);
    setAnswer({ selected, correct, revealed, ms, hints, result, nextLabel, change });
    if (!isRetry) {
      setDone((d) => [...d, key]);
      setStats((s) => ({
        ...s,
        answered: s.answered + 1,
        correct: s.correct + (correct ? 1 : 0),
        hints: s.hints + hints,
        timeMs: s.timeMs + ms,
        [key]: s[key] + 1,
      }));
    }

    // salah → ulang sekali lagi di akhir sesi dengan soal yang diacak ulang
    if (again && !repeated.current.has(q.cardId)) {
      repeated.current.add(q.cardId);
      const retry = buildFlashQuestion(content, q.cardId, idx + 1, showReading);
      if (retry) setQueue((list) => [...list, retry]);
    }
  };

  const takeHint = () => {
    if (!q || answer || hints >= MAX_HINTS) return;
    setHints((h) => h + 1);
  };

  const next = () => {
    if (!answer) return;
    setAnswer(null);
    setHints(0);
    setIdx((n) => n + 1);
  };

  // pintasan keyboard (web)
  const submitRef = useRef(submit);
  const nextRef = useRef(next);
  const hintRef = useRef(takeHint);
  submitRef.current = submit;
  nextRef.current = next;
  hintRef.current = takeHint;
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') nextRef.current();
      if (e.key === 'h' || e.key === 'H') hintRef.current();
      const n = Number(e.key);
      if (n >= 1 && n <= 4) submitRef.current(n - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  
  // ===================== SESI SELESAI / TIDAK ADA SOAL =====================
  if (finished) {
    const extraLeft = hardCardIds(state, content, 10).length;
    const remaining = dueCardIds(state, content).length;
    const nextM = nextMeeting(state, content);
    const unlocked = !!nextM && !meetingLock(state, content, nextM).locked;
    const hold = mode === 'comeback' && remaining > MATERIAL_HOLD_LIMIT;
    const today = todaySession(state, content);
    const stamp = stats.answered > 0 && !extra ? streakStamp(state) : null;
    const avgSec = stats.answered ? (stats.timeMs / stats.answered / 1000).toFixed(1).replace('.', ',') : '0';
    const doneToday = flashcardDoneToday(state);

    // kartu naik / turun (dari riwayat yang baru disimpan)
    const changes = reviewed.current
      .map((cid) => ({ cid, ch: state.cards[cid] ? indicatorChange(state.cards[cid]) : null }))
      .filter((x): x is { cid: string; ch: NonNullable<ReturnType<typeof indicatorChange>> } => !!x.ch);
    const ups = changes.filter((c) => c.ch.up).length;
    const downs = changes.length - ups;

    // jadwal muncul lagi dari due date kartu yang dinilai
    const buckets = { today: 0, tomorrow: 0, week: 0, later: 0 };
    const now = Date.now();
    for (const cid of new Set(reviewed.current)) {
      const c = state.cards[cid];
      if (!c) continue;
      const days = (new Date(c.due).getTime() - now) / 86400000;
      if (days < 0.75) buckets.today += 1;
      else if (days < 1.75) buckets.tomorrow += 1;
      else if (days < 7) buckets.week += 1;
      else buckets.later += 1;
    }

    let title = extra ? 'Latihan tambahan selesai' : 'Flashcard hari ini selesai';
    let sub = extra
      ? `${stats.correct} dari ${stats.answered} benar. Jadwal kartu tidak berubah.`
      : `${stats.correct} dari ${stats.answered} benar · ${stats.hints} petunjuk · rata-rata ${avgSec} detik.`;
    let pic = gutspose;
    if (stats.answered === 0) {
      pic = studyWoman;
      if (extra) {
        title = 'Belum ada kartu sulit';
        sub = 'Kartu berindikator Lupa atau Sulit akan muncul di sini.';
      } else if (mode === 'comeback') {
        title = 'Cicilan hari ini sudah beres';
        sub = `Batas ${FC_MAX_DAILY} soal hari ini sudah tercapai. Lanjut besok ya.`;
      } else if (doneToday) {
        title = 'Flashcard hari ini sudah selesai';
        sub = 'Soal berikutnya muncul besok. Kalau mau, latih lagi kartu yang masih sulit. Jadwalnya tidak berubah.';
      } else {
        title = 'Belum ada soal hari ini';
        sub = 'Soal dari latihan hari ini baru muncul sebagai flashcard besok. Lanjutkan pertemuan hari ini dulu.';
      }
    } else if (!extra && mode === 'comeback' && remaining > 0) {
      sub = `Target hari ini tercapai, streak tetap jalan. Sisa ${remaining} soal dicicil besok, maksimal ${FC_MAX_DAILY} per hari.`;
      pic = studyWoman;
    }

    return (
      <ScreenTemplate
        footer={
          <>
            {!extra && nextM && unlocked && stats.answered > 0 ? (
              <Button title="Lanjut ke pertemuan hari ini" onPress={() => router.replace(`/materi/${nextM.id}`)} />
            ) : null}
            {!extra && extraLeft > 0 && (doneToday || stats.answered > 0) ? (
              <Button
                title={`Latihan tambahan · kartu sulit (${extraLeft})`}
                kind="secondary"
                icon="refresh"
                onPress={() => router.replace({ pathname: '/flashcard', params: { mode: 'tambahan' } })}
              />
            ) : null}
            <Button
              title="Kembali ke Beranda"
              kind={!extra && nextM && unlocked && stats.answered > 0 ? 'secondary' : 'primary'}
              onPress={() => router.dismissTo('/')}
            />
          </>
        }>
        <FinishHeader
          kind="flashcard"
          tag={extra ? 'LATIHAN TAMBAHAN · TIDAK MENGUBAH JADWAL' : 'FLASHCARD · SOAL DARI LATIHAN'}
          title={title}
          sub={sub}
          art={<Image source={pic} style={styles.winPic} resizeMode="contain" accessibilityIgnoresInvertColors />}
        />

        {stats.answered > 0 && intro ? (
          <Surface gap={10}>
            <Text variant="label">INDIKATOR DARI CARA MENJAWAB</Text>
            <View style={styles.dist}>
              {INDICATOR_ORDER.filter((k) => stats[k] > 0).map((k) => (
                <View key={k} style={[styles.distSeg, { flex: stats[k], backgroundColor: gradeColors[k] }]}>
                  <Text variant="small" color="#FFFFFF" style={styles.distText}>
                    {stats[k]}
                  </Text>
                </View>
              ))}
            </View>
            <View style={styles.legend}>
              {INDICATOR_ORDER.map((k) => (
                <Text key={k} variant="small" tone="muted" style={styles.legendItem}>
                  <Text variant="small" style={{ fontFamily: fonts.extrabold, color: gradeColors[k] }}>
                    {INDICATOR_EMOJI[k]} {INDICATOR_LABEL[k]} · {stats[k]}
                  </Text>
                </Text>
              ))}
            </View>
            <Text variant="small" tone="muted">
              Lupa = salah · Sulit = pakai petunjuk / lambat · Bisa = benar · Mudah = cepat tanpa petunjuk
            </Text>
            <View style={styles.introNote}>
              <Icon name="information-circle-outline" size={16} color={colors.blue} />
              <Text variant="small" style={{ flex: 1, color: colors.blue }}>
                Ini flashcard pengenalan. Mulai besok indikator tidak ditampilkan lagi saat menjawab, tapi tetap dihitung. Lihat kapan saja
                di Progres → Kartu.
              </Text>
            </View>
          </Surface>
        ) : null}

        {!extra && stats.answered > 0 ? (
          <DoneList
            items={[
              {
                title: `Flashcard · ${stats.answered} soal`,
                detail: `${stats.again > 0 ? `${stats.again} salah sudah diulang di akhir sesi · ` : ''}rata-rata ${avgSec} detik`,
                score: `${stats.correct}/${stats.answered}`,
              },
              ...(changes.length && intro
                ? [{ title: 'Perubahan indikator', detail: `${ups} kartu naik · ${downs} kartu turun dibanding sesi sebelumnya` }]
                : []),
            ]}
          />
        ) : null}

        {!extra && stats.answered > 0 ? (
          <Surface gap={6}>
            <Text variant="label">MUNCUL LAGI</Text>
            {[
              [colors.red, 'Hari ini (± 10 menit lagi)', buckets.today],
              [colors.orange, 'Besok', buckets.tomorrow],
              [colors.green, '2–6 hari lagi', buckets.week],
              [colors.blue, 'Seminggu lagi atau lebih', buckets.later],
            ]
              .filter(([, , n]) => (n as number) > 0)
              .map(([c, t, n]) => (
                <View key={t as string} style={styles.bucket}>
                  <View style={[styles.dot, { backgroundColor: c as string }]} />
                  <Text variant="small" style={{ flex: 1 }}>
                    {t as string}
                  </Text>
                  <Text variant="bodyBold">{n as number} soal</Text>
                </View>
              ))}
          </Surface>
        ) : null}

        {hold ? (
          <View style={styles.tip}>
            <Text variant="small">
              Pertemuan baru dibuka lagi setelah sisa soal tertunda tinggal {MATERIAL_HOLD_LIMIT} atau kurang. Perkiraan:{' '}
              {daysUntilMaterial(remaining)} hari lagi.
            </Text>
          </View>
        ) : null}
        {!extra ? <SessionTracker session={today} /> : null}
        {stamp ? <StampCard stamp={stamp} /> : null}
      </ScreenTemplate>
    );
  }

  // ===================== SOAL =====================
  const src = sources[q.cardId] ?? 'jatuh-tempo';
  const eliminated = hints >= 2 ? q.eliminate : [];
  const total = firstCount.current;

  const subheader = (
    <View style={{ gap: 8 }}>
      <Segments done={done} current={isRetry ? -1 : idx} total={total} plain={!intro} />
      <View style={styles.chips}>
        <View style={[styles.chip, { backgroundColor: colors.blueSoft }]}>
          <Text variant="small" style={[styles.chipText, { color: colors.blue }]}>
            {KIND_LABEL[q.kind]}
          </Text>
        </View>
        <View style={[styles.chip, { backgroundColor: isRetry ? colors.redSoft : extra ? colors.warningSoft : SOURCE_COLOR[src].bg }]}>
          <Icon
            name={isRetry || src.startsWith('salah') || extra ? 'refresh' : src === 'baru' ? 'sparkles-outline' : 'time-outline'}
            size={13}
            color={isRetry ? colors.red : extra ? colors.orange : SOURCE_COLOR[src].fg}
          />
          <Text variant="small" style={[styles.chipText, { color: isRetry ? colors.red : extra ? colors.orange : SOURCE_COLOR[src].fg }]}>
            {isRetry ? 'Diulang · percobaan ke-2' : extra ? 'Latihan tambahan' : SOURCE_LABEL[src]}
          </Text>
        </View>
        {mode === 'comeback' && idx === 0 ? (
          <View style={[styles.chip, { backgroundColor: colors.blueSoft2 }]}>
            <Text variant="small" style={[styles.chipText, { color: colors.blue }]}>
              Mode kembali · maks. {FC_MAX_DAILY}
            </Text>
          </View>
        ) : null}
      </View>
      {intro && past.length ? (
        <View style={styles.history}>
          <Text variant="small" style={styles.historyLabel}>
            RIWAYAT
          </Text>
          {past.map((h, i) => {
            const k = GRADE_KEY_OF[h.rating];
            return (
              <View
                key={`${h.at}-${i}`}
                style={[
                  styles.pill,
                  {
                    backgroundColor:
                      k === 'again'
                        ? colors.redSoft
                        : k === 'hard'
                          ? colors.warningSoft
                          : k === 'good'
                            ? colors.greenSoft
                            : colors.blueSoft,
                  },
                ]}>
                <Text variant="small" style={[styles.pillText, { color: gradeColors[k] }]}>
                  {INDICATOR_EMOJI[k]} {INDICATOR_LABEL[k]}
                </Text>
                <Text variant="small" tone="faint" style={{ fontSize: 11 }}>
                  · {new Date(h.at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                </Text>
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );

  return (
    <SessionTemplate
      title={extra ? 'Latihan tambahan' : 'Flashcard'}
      onClose={close}
      right={
        <View style={styles.badge}>
          <Text variant="small" color="#FFFFFF" style={styles.badgeText}>
            {isRetry ? 'ulang' : `${Math.min(idx + 1, total)}/${total}`}
          </Text>
        </View>
      }
      subheader={subheader}
      footer={answer ? <Button title="Lanjut" onPress={next} /> : undefined}>
      {intro && idx === 0 && !answer ? (
        <Surface tone="info" gap={8}>
          <Text variant="h3">Kenalan dengan indikator kartu</Text>
          <Text variant="small">
            Kamu tidak perlu menilai sendiri. Setiap jawaban dinilai otomatis dari tiga hal: benar atau salah, seberapa cepat, dan apakah
            memakai petunjuk.
          </Text>
          <GradeMeter value="good" compact title={null} />
          <Text variant="small" tone="muted">
            Lupa = salah · Sulit = pakai petunjuk / lambat · Bisa = benar · Mudah = cepat tanpa petunjuk. Penjelasan ini hanya muncul di
            flashcard pertamamu.
          </Text>
        </Surface>
      ) : null}

      <HintBox
        used={hints}
        max={MAX_HINTS}
        hint={q.hint}
        answered={!!answer}
        onHint={takeHint}
        onReveal={() => submit(null)}
        effect={intro ? 'Maks. Sulit' : 'Muncul lebih sering'}
      />

      {q.meaningPrompt ? (
        <Surface gap={6} style={styles.center}>
          <Text variant="small" tone="muted">
            {q.prompt}
          </Text>
          <Text variant="h1" align="center">
            “{q.meaningPrompt}”
          </Text>
        </Surface>
      ) : null}

      {q.kind === 'dengar' ? (
        <Surface gap={10} style={styles.center}>
          <Text variant="small" tone="muted">
            {q.prompt}
          </Text>
          <Button title="Putar ulang" icon="volume-high" kind="dark" fullWidth={false} onPress={() => q.audio && speakJa(q.audio)} />
          <Text variant="small" tone="faint">
            Putar ulang tidak mengurangi nilai
          </Text>
        </Surface>
      ) : null}

      {q.display ? (
        <Surface gap={6} style={styles.center}>
          <Text variant="small" tone="muted">
            {q.prompt}
          </Text>
          <JpText size={q.display.length <= 2 ? 76 : q.display.length <= 4 ? 56 : 40} align="center">
            {q.display}
          </JpText>
          {q.reading ? (
            <JpText size={16} align="center" style={{ color: colors.ink2 }}>
              {q.reading}
            </JpText>
          ) : null}
          <Button
            title="Dengar"
            icon="volume-high"
            kind="secondary"
            size="sm"
            fullWidth={false}
            onPress={() => speakJa(q.speak)}
            style={{ alignSelf: 'center' }}
          />
        </Surface>
      ) : null}

      <View style={styles.options} accessibilityRole="radiogroup">
        {q.options.map((o, i) => (
          <OptionItem
            key={`${idx}-${i}-${o}`}
            text={o}
            selected={answer?.selected === i}
            struck={eliminated.includes(i)}
            state={answer ? (i === q.answerIndex ? 'right' : i === answer.selected ? 'wrong' : undefined) : undefined}
            onPress={answer ? undefined : () => submit(i)}
          />
        ))}
      </View>

      {answer ? (
        <Surface tone={answer.correct ? 'success' : 'warning'} gap={10}>
          <View style={styles.fbHead}>
            <Icon
              name={answer.correct ? 'checkmark-circle' : 'close-circle'}
              size={24}
              color={answer.correct ? colors.green : colors.red}
            />
            <View style={{ flex: 1 }}>
              <Text variant="h3" style={{ color: answer.correct ? colors.green : colors.red }}>
                {answer.revealed ? 'Jawabannya:' : answer.correct ? 'Benar!' : 'Belum tepat'}
              </Text>
              {intro ? (
                <Text variant="small" tone="muted">
                  {answer.result.reason} →{' '}
                  <Text variant="small" style={{ fontFamily: fonts.extrabold, color: gradeColors[GRADE_KEY_OF[answer.result.grade]] }}>
                    {INDICATOR_LABEL[GRADE_KEY_OF[answer.result.grade]]}
                  </Text>
                </Text>
              ) : null}
            </View>
          </View>
          <Text variant="small">{q.explain}</Text>
          {intro ? (
            <>
              <GradeSignals
                correct={answer.correct}
                revealed={answer.revealed}
                ms={answer.ms}
                speed={answer.result.speed}
                hints={answer.hints}
              />
              <GradeMeter value={GRADE_KEY_OF[answer.result.grade]} change={answer.change} title="INDIKATOR KARTU · OTOMATIS" />
            </>
          ) : null}
          <Text variant="small" tone="muted">
            Muncul lagi: {answer.nextLabel}
          </Text>
        </Surface>
      ) : null}
    </SessionTemplate>
  );
}

/** Bar bersegmen: satu segmen per soal. Pengenalan = warna indikator; hari berikutnya (`plain`) = hijau benar / merah salah. */
function Segments({ done, current, total, plain = false }: { done: GradeKey[]; current: number; total: number; plain?: boolean }) {
  if (total <= 0) return null;
  return (
    <View style={styles.segs} accessibilityLabel={`${done.length} dari ${total} soal dijawab`}>
      {Array.from({ length: total }).map((_, i) => (
        <View
          key={i}
          style={[
            styles.seg,
            i < done.length
              ? { backgroundColor: plain ? (done[i] === 'again' ? colors.red : colors.green) : gradeColors[done[i]] }
              : i === current
                ? styles.segNow
                : null,
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  winPic: { width: 150, height: 150 },
  center: { alignItems: 'center' },
  options: { gap: 10 },
  segs: { flexDirection: 'row', gap: 3 },
  seg: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.muted },
  segNow: { backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5 },
  chipText: { fontFamily: fonts.bold, fontSize: 12 },
  history: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  historyLabel: { fontFamily: fonts.extrabold, fontSize: 11, letterSpacing: 0.6, color: colors.ink3 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2 },
  pillText: { fontFamily: fonts.extrabold, fontSize: 11.5 },
  badge: { backgroundColor: colors.navy, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5 },
  badgeText: { fontFamily: fonts.extrabold, fontSize: 11.5, lineHeight: 15 },
  fbHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dist: { flexDirection: 'row', height: 26, borderRadius: 9, overflow: 'hidden' },
  distSeg: { alignItems: 'center', justifyContent: 'center' },
  distText: { fontFamily: fonts.extrabold, fontSize: 12.5 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  legendItem: { fontSize: 12.5 },
  bucket: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  introNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, backgroundColor: colors.blueSoft, borderRadius: 10, padding: 9 },
  tip: {
    backgroundColor: colors.warningSoft,
    borderWidth: 1,
    borderColor: colors.warningLine,
    borderRadius: 14,
    padding: 13,
    marginTop: space.xs,
  },
});