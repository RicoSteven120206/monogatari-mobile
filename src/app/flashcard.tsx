// LAYAR FLASHCARD INTERAKTIF — v7.
// Bukan lagi kartu yang dibalik lalu dinilai sendiri. Setiap kartu menjadi SOAL pilihan ganda
// (lib/flashQuiz.ts) yang diambil dari materi & latihan sebelumnya:
//   - antrean dibuat SEKALI saat layar dibuka (sessionQueue di selectors.ts):
//       prioritas salah → sulit → bisa / baru → mudah, minimal 15, maksimal 20 soal per hari
//   - jenis soal bergantian: cara baca · arti · pilih kata · dengar
//   - nilai FSRS otomatis dari jawaban + lama menjawab (salah = Lupa, benar cepat = Mudah, dst.)
//   - soal yang salah diulang sekali lagi di akhir sesi
//   - sesi habis → finishFlashcard(): flashcard hari ini selesai, streak jalan
// - Hari pertama tidak ada flashcard (kartu dari latihan hari ini baru muncul besok).
// - web: tombol 1–4 = pilih jawaban, Enter = lanjut

import { Button, Icon, JpText, Surface, Text } from '@/components/atoms';
import { OptionItem } from '@/components/molecules';
import { DoneList, FinishHeader, SessionTracker, StampCard } from '@/components/organisms';
import { ScreenTemplate, SessionTemplate } from '@/components/templates';
import { useContent } from '@/hooks/useContent';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { daysUntilMaterial, FC_MAX_DAILY, MATERIAL_HOLD_LIMIT } from '@/lib/flashQueue';
import {
  buildFlashQuestion,
  flashSource,
  GRADE_WORD,
  gradeFor,
  SOURCE_LABEL,
  TYPE_LABEL,
  type FlashQuestion,
  type FlashSource,
} from '@/lib/flashQuiz';
import { intervalLabel, previewIntervals, Rating, type Grade, type GradeKey } from '@/lib/fsrs';
import { speakJa } from '@/lib/speech';
import { useApp } from '@/store/AppStore';
import { streakStamp, todaySession } from '@/store/progressSelectors';
import { dueCardIds, helpLevel, isPremium, meetingLock, nextMeeting, sessionQueue } from '@/store/selectors';
import { colors, fonts, space } from '@/theme/index';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Platform, StyleSheet, View } from 'react-native';

const gutspose = require('../../assets/img/gutspose.webp');
const studyWoman = require('../../assets/img/study_woman.webp');

const GRADE_KEY: Record<number, GradeKey> = {
  [Rating.Again]: 'again',
  [Rating.Hard]: 'hard',
  [Rating.Good]: 'good',
  [Rating.Easy]: 'easy',
};

const SOURCE_COLOR: Record<FlashSource, { bg: string; fg: string }> = {
  'salah-latihan': { bg: colors.hotBg, fg: colors.hotText },
  salah: { bg: colors.hotBg, fg: colors.hotText },
  baru: { bg: colors.kotobaSoft, fg: colors.kotobaText },
  'jatuh-tempo': { bg: colors.blueSoft2, fg: colors.blue },
  'lebih-awal': { bg: colors.muted, fg: colors.ink2 },
};

type Answer = { selected: number; correct: boolean; grade: Grade; nextLabel: string };

export default function FlashcardScreen() {
  useStudyTimer();
  const { state, reviewCard, setTutorialDone, startFlashcard, finishFlashcard } = useApp();
  const { content } = useContent();

  // antrean, mode, asal kartu, dan soal dibuat SEKALI di awal sesi
  const [session] = useState(() => sessionQueue(state, content));
  const mode = session.plan.mode;
  const [sources] = useState<Record<string, FlashSource>>(() => {
    const early = new Set(session.plan.earlyIds);
    const out: Record<string, FlashSource> = {};
    for (const cid of session.ids) {
      const c = state.cards[cid];
      if (c) out[cid] = flashSource(c, early.has(cid));
    }
    return out;
  });
  const showReading = helpLevel(state) <= 2;
  const [queue, setQueue] = useState<FlashQuestion[]>(() =>
    session.ids.map((cid, i) => buildFlashQuestion(content, cid, i, showReading)).filter((q): q is FlashQuestion => !!q),
  );
  const [idx, setIdx] = useState(0);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [stats, setStats] = useState({ answered: 0, correct: 0, again: 0, hard: 0, good: 0, easy: 0 });
  const [timeSum, setTimeSum] = useState(0);
  const shownAt = useRef(Date.now());
  const repeated = useRef(new Set<string>());

  const q = queue[idx];
  const finished = !q;
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  // catat mulai sesi (mode kembali tidak berubah di tengah hari); tutorial lama tidak dipakai lagi
  useEffect(() => {
    if (queue.length > 0) startFlashcard(mode);
    if (!state.tutorialDone) setTutorialDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // soal baru: mulai hitung waktu; soal dengar langsung diputar
  useEffect(() => {
    shownAt.current = Date.now();
    if (q?.type === 'dengar' && q.audio) speakJa(q.audio);
  }, [q]);

  // sesi habis → flashcard hari ini selesai
  useEffect(() => {
    if (finished && stats.answered > 0) finishFlashcard();
  }, [finished, stats.answered, finishFlashcard]);

  const opts = useMemo(
    () => ({ premium: isPremium(state), examDate: state.profile.examDate }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.profile.premium, state.entitlements.localPremiumUntil, state.profile.examDate],
  );

  const pick = (i: number) => {
    if (!q || answer) return;
    const ms = Date.now() - shownAt.current;
    const correct = i === q.answerIndex;
    const grade = gradeFor(correct, ms);
    const card = state.cards[q.cardId];
    const days = card ? previewIntervals(card, opts)[GRADE_KEY[grade]] : 0;
    const again = grade === Rating.Again;
    const nextLabel = again ? 'di akhir sesi ini & besok' : days < 1 ? 'hari ini' : `${intervalLabel(days)} lagi`;

    reviewCard(q.cardId, grade);
    speakJa(q.speak);
    setAnswer({ selected: i, correct, grade, nextLabel });
    setTimeSum((t) => t + ms);
    setStats((s) => ({ ...s, answered: s.answered + 1, correct: s.correct + (correct ? 1 : 0), [GRADE_KEY[grade]]: s[GRADE_KEY[grade]] + 1 }));

    // salah → ulang sekali lagi di akhir sesi dengan jenis soal lain
    if (again && !repeated.current.has(q.cardId)) {
      repeated.current.add(q.cardId);
      const retry = buildFlashQuestion(content, q.cardId, idx + 1, showReading);
      if (retry) setQueue((list) => [...list, retry]);
    }
  };

  const next = () => {
    if (!answer) return;
    setAnswer(null);
    setIdx((n) => n + 1);
  };

  // pintasan keyboard (web)
  const pickRef = useRef(pick);
  const nextRef = useRef(next);
  pickRef.current = pick;
  nextRef.current = next;
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') nextRef.current();
      const n = Number(e.key);
      if (n >= 1 && n <= 4) pickRef.current(n - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // ----- sesi selesai / tidak ada soal -----
  if (finished) {
    const remaining = dueCardIds(state, content).length;
    const nextM = nextMeeting(state, content);
    const unlocked = !!nextM && !meetingLock(state, content, nextM).locked;
    const hold = mode === 'comeback' && remaining > MATERIAL_HOLD_LIMIT;
    const today = todaySession(state, content);
    const stamp = stats.answered > 0 ? streakStamp(state) : null;
    const avgSec = stats.answered ? Math.round(timeSum / stats.answered / 1000) : 0;

    // asal soal hari ini (dari antrean awal)
    const counts: Partial<Record<FlashSource, number>> = {};
    for (const cid of session.ids) {
      const src = sources[cid];
      if (src) counts[src] = (counts[src] ?? 0) + 1;
    }
    const sourceRows = (Object.keys(SOURCE_LABEL) as FlashSource[]).filter((k) => (counts[k] ?? 0) > 0);

    let title = 'Flashcard hari ini selesai';
    let sub = `${stats.correct} dari ${stats.answered} jawaban benar. Jadwal ulang tiap kartu sudah diatur otomatis.`;
    let pic = gutspose;
    if (stats.answered === 0) {
      title = mode === 'comeback' ? 'Cicilan hari ini sudah beres' : 'Belum ada soal hari ini';
      sub =
        mode === 'comeback'
          ? `Batas ${FC_MAX_DAILY} soal hari ini sudah tercapai. Lanjut besok ya.`
          : 'Kartu dari latihan hari ini baru muncul besok. Lanjutkan pertemuan hari ini dulu.';
    } else if (mode === 'comeback' && remaining > 0) {
      sub = `Target hari ini tercapai, streak tetap jalan. Sisa ${remaining} kartu dicicil besok, maksimal ${FC_MAX_DAILY} per hari.`;
      pic = studyWoman;
    }

    return (
      <ScreenTemplate
        footer={
          <>
            {nextM && unlocked ? (
              <Button title="Lanjut ke pertemuan hari ini" onPress={() => router.replace(`/materi/${nextM.id}`)} />
            ) : null}
            <Button title="Kembali ke beranda" kind={nextM && unlocked ? 'secondary' : 'primary'} onPress={() => router.dismissTo('/')} />
          </>
        }>
        <FinishHeader
          kind="flashcard"
          tag="FLASHCARD INTERAKTIF"
          title={title}
          sub={sub}
          art={<Image source={pic} style={styles.winPic} resizeMode="contain" accessibilityIgnoresInvertColors />}
        />

        {stats.answered > 0 ? (
          <DoneList
            items={[
              {
                title: `Flashcard · ${stats.answered} soal`,
                detail: `benar ${stats.correct} · salah ${stats.again}${stats.again > 0 ? ' (sudah diulang di akhir sesi)' : ''} · rata-rata ${avgSec} detik`,
                score: `${stats.correct}/${stats.answered}`,
              },
            ]}
          />
        ) : null}

        {sourceRows.length ? (
          <Surface gap={2}>
            <Text variant="label">SOAL HARI INI DIAMBIL DARI</Text>
            {sourceRows.map((k, i) => (
              <View key={k} style={[styles.srcRow, i === sourceRows.length - 1 && { borderBottomWidth: 0 }]}>
                <View style={[styles.srcDot, { backgroundColor: SOURCE_COLOR[k].fg }]} />
                <Text variant="small" style={styles.srcLabel}>{SOURCE_LABEL[k]}</Text>
                <Text variant="bodyBold">{counts[k]}</Text>
              </View>
            ))}
          </Surface>
        ) : null}

        {stats.answered > 0 ? (
          <Surface gap={8}>
            <Text variant="label">JADWAL ULANG OTOMATIS</Text>
            <View style={styles.ladder}>
              {[
                ['Salah', 'besok', colors.redSoft],
                ['Lama', 'sebentar', colors.warningSoft],
                ['Benar', 'beberapa hari', colors.greenSoft],
                ['Cepat', 'lebih lama', colors.blueSoft],
              ].map(([t, d, bg]) => (
                <View key={t} style={[styles.rung, { backgroundColor: bg }]}>
                  <Text variant="small" style={{ fontFamily: fonts.extrabold }}>{t}</Text>
                  <Text variant="small" tone="muted" style={{ fontSize: 11.5 }}>{d}</Text>
                </View>
              ))}
            </View>
            <Text variant="small" tone="muted">
              Dinilai dari benar/salah + lama menjawab (cepat &lt; 3 detik, lama &gt; 9 detik). Maks. {FC_MAX_DAILY} soal per hari.
            </Text>
          </Surface>
        ) : null}

        {hold ? (
          <View style={styles.tip}>
            <Text variant="small">
              Materi baru dibuka lagi setelah sisa kartu tertunda tinggal {MATERIAL_HOLD_LIMIT} atau kurang. Perkiraan:{' '}
              {daysUntilMaterial(remaining)} hari lagi.
            </Text>
          </View>
        ) : null}
        <SessionTracker session={today} />
        {stamp ? <StampCard stamp={stamp} /> : null}
      </ScreenTemplate>
    );
  }

  // ----- soal -----
  const src = sources[q.cardId] ?? 'jatuh-tempo';
  const retry = idx >= session.ids.length;
  const subheader = (
    <View style={styles.chips}>
      <View style={[styles.chip, { backgroundColor: retry ? colors.hotBg : SOURCE_COLOR[src].bg }]}>
        <Icon name={retry ? 'refresh' : src.startsWith('salah') ? 'refresh' : src === 'baru' ? 'sparkles-outline' : 'time-outline'} size={13} color={retry ? colors.hotText : SOURCE_COLOR[src].fg} />
        <Text variant="small" style={[styles.chipText, { color: retry ? colors.hotText : SOURCE_COLOR[src].fg }]}>
          {retry ? 'Diulang karena tadi salah' : SOURCE_LABEL[src]}
        </Text>
      </View>
      <View style={[styles.chip, { backgroundColor: colors.muted }]}>
        <Text variant="small" style={[styles.chipText, { color: colors.ink2 }]}>{TYPE_LABEL[q.type]}</Text>
      </View>
      {mode === 'comeback' && idx === 0 ? (
        <View style={[styles.chip, { backgroundColor: colors.blueSoft2 }]}>
          <Text variant="small" style={[styles.chipText, { color: colors.blue }]}>Mode kembali · maks. {FC_MAX_DAILY}</Text>
        </View>
      ) : null}
    </View>
  );

  return (
    <SessionTemplate
      title="Flashcard"
      hideTitle
      onClose={close}
      progress={idx / queue.length}
      right={
        <View style={styles.badge}>
          <Text variant="small" color="#FFFFFF" style={styles.badgeText}>{Math.min(idx + 1, queue.length)}/{queue.length}</Text>
        </View>
      }
      subheader={subheader}
      footer={answer ? <Button title="Lanjut" onPress={next} /> : undefined}>
      {q.meaningPrompt ? (
        <Surface gap={6} style={styles.center}>
          <Text variant="small" tone="muted">{q.prompt}</Text>
          <Text variant="h1" align="center">“{q.meaningPrompt}”</Text>
        </Surface>
      ) : null}

      {q.type === 'dengar' ? (
        <Surface gap={10} style={styles.center}>
          <Text variant="small" tone="muted">{q.prompt}</Text>
          <Button title="Putar audio" icon="volume-high" kind="dark" fullWidth={false} onPress={() => q.audio && speakJa(q.audio)} />
        </Surface>
      ) : null}

      {q.display ? (
        <Surface gap={6} style={styles.center}>
          <Text variant="small" tone="muted">{q.prompt}</Text>
          <JpText size={q.display.length <= 2 ? 76 : q.display.length <= 4 ? 56 : 40} align="center">{q.display}</JpText>
          {q.reading ? <JpText size={16} align="center" style={{ color: colors.ink2 }}>{q.reading}</JpText> : null}
          <Button title="Dengar" icon="volume-high" kind="secondary" size="sm" fullWidth={false} onPress={() => speakJa(q.speak)} style={{ alignSelf: 'center' }} />
        </Surface>
      ) : null}

      <View style={styles.options} accessibilityRole="radiogroup">
        {q.options.map((o, i) => (
          <OptionItem
            key={`${idx}-${i}-${o}`}
            text={o}
            selected={answer?.selected === i}
            state={answer ? (i === q.answerIndex ? 'right' : i === answer.selected ? 'wrong' : undefined) : undefined}
            onPress={answer ? undefined : () => pick(i)}
          />
        ))}
      </View>

      {answer ? (
        <Surface tone={answer.correct ? 'success' : 'warning'} gap={4}>
          <View style={styles.fbHead}>
            <Icon name={answer.correct ? 'checkmark-circle' : 'close-circle'} size={22} color={answer.correct ? colors.green : colors.red} />
            <Text variant="h3" style={{ color: answer.correct ? colors.green : colors.red, flex: 1 }}>
              {answer.correct ? GRADE_WORD[answer.grade] : 'Belum tepat'}
            </Text>
          </View>
          <Text variant="small">{q.explain}</Text>
          <Text variant="small" tone="muted">Muncul lagi: {answer.nextLabel}</Text>
        </Surface>
      ) : null}
    </SessionTemplate>
  );
}

const styles = StyleSheet.create({
  winPic: { width: 150, height: 150 },
  center: { alignItems: 'center' },
  options: { gap: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5 },
  chipText: { fontFamily: fonts.bold, fontSize: 12 },
  badge: { backgroundColor: colors.navy, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5 },
  badgeText: { fontFamily: fonts.extrabold, fontSize: 11.5, lineHeight: 15 },
  fbHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  srcRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.line },
  srcDot: { width: 10, height: 10, borderRadius: 3 },
  srcLabel: { flex: 1, fontFamily: fonts.semibold, color: colors.ink },
  ladder: { flexDirection: 'row', gap: 6 },
  rung: { flex: 1, alignItems: 'center', borderRadius: 12, paddingVertical: 8, gap: 1 },
  tip: { backgroundColor: colors.warningSoft, borderWidth: 1, borderColor: colors.warningLine, borderRadius: 14, padding: 13, marginTop: space.xs },
});