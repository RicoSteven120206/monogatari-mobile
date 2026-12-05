import { Button, Surface, Text } from '@/components/atoms';
import { StatTile, TopBar } from '@/components/molecules';
import { FlashCard, RatingBar } from '@/components/organisms';
import { ScreenTemplate, SessionTemplate } from '@/components/templates';
import { useContent } from '@/hooks/useContent';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { cardFace, speakTextFor } from '@/lib/cards';
import { GRADES, previewIntervals, Rating, type Grade } from '@/lib/fsrs';
import { speakJa } from '@/lib/speech';
import { useApp } from '@/store/AppStore';
import { BACKLOG_EXTRA, BACKLOG_SESSION, dueCardIds, isBacklog, meetingLock, nextMeeting, sessionQueue } from '@/store/selectors';
import { colors, gradeColors } from '@/theme/index';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, View } from 'react-native';

export default function FlashcardScreen() {
  useStudyTimer();
  const { state, reviewCard, setTutorialDone } = useApp();
  const { content } = useContent();

  // antrean & mode backlog dihitung SEKALI di awal sesi
  const [backlog] = useState(() => isBacklog(state, content));
  const [queue, setQueue] = useState<string[]>(() => sessionQueue(state, content));
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [stats, setStats] = useState({ reviewed: 0, remembered: 0 });
  const [showTutorial, setShowTutorial] = useState(!state.tutorialDone);
  const repeated = useRef(new Set<string>());

  const id = queue[idx];
  const face = id ? cardFace(content, id) : null;
  const card = id ? state.cards[id] : undefined;
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const intervals = useMemo(
    () => (card ? previewIntervals(card, { premium: state.profile.premium, examDate: state.profile.examDate }) : null),
    [card, state.profile.premium, state.profile.examDate],
  );

  const flip = () => {
    if (flipped || !face) return;
    setFlipped(true);
    speakJa(speakTextFor(face));
  };

  const rate = (grade: Grade) => {
    if (!id || !flipped) return;
    reviewCard(id, grade);
    setStats((s) => ({ reviewed: s.reviewed + 1, remembered: s.remembered + (grade === Rating.Again ? 0 : 1) }));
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

  // ----- tutorial pertama kali -----
  if (showTutorial) {
    return (
      <ScreenTemplate
        header={<TopBar title="Kenalan dengan flashcard" onBack={close} backIcon="close" />}
        footer={<Button title="Mengerti, mulai" onPress={() => { setTutorialDone(); setShowTutorial(false); }} />}>
        <Surface gap={10}>
          <Text>1. Lihat kartu, coba ingat bacaan dan artinya.</Text>
          <Text>2. Ketuk kartu untuk melihat jawaban.</Text>
          <Text>3. Nilai dirimu dengan jujur:</Text>
          {GRADES.map((g) => (
            <View key={g.key} style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
              <View style={{ width: 64, paddingVertical: 4, borderRadius: 8, backgroundColor: gradeColors[g.key], alignItems: 'center' }}>
                <Text variant="bodyBold" color="#FFFFFF">{g.label}</Text>
              </View>
              <Text variant="small" tone="muted" style={{ flex: 1 }}>{g.hint}</Text>
            </View>
          ))}
          <Text variant="small" tone="muted">Aplikasi menghitung kapan kartu muncul lagi, tepat sebelum kamu lupa.</Text>
        </Surface>
      </ScreenTemplate>
    );
  }

  // ----- sesi selesai -----
  if (!face) {
    const remaining = dueCardIds(state, content).length;
    const next = nextMeeting(state, content);
    const unlocked = next && !meetingLock(state, content, next).locked;
    const pct = stats.reviewed ? Math.round((stats.remembered / stats.reviewed) * 100) : 0;
    return (
      <ScreenTemplate header={<TopBar title="Flashcard" onBack={close} backIcon="close" />}>
        <View style={{ alignItems: 'center', gap: 10, marginTop: 16 }}>
          <Text style={{ fontSize: 22, letterSpacing: 6 }} color={colors.red}>✦ • ✧ • ✦</Text>
          <View style={{ width: 76, height: 76, borderRadius: 14, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-4deg' }] }}>
            <Text color="#FFFFFF" style={{ fontSize: 34, lineHeight: 40 }}>✓</Text>
          </View>
          <Text variant="h1">{stats.reviewed === 0 ? 'Tidak ada kartu' : 'Flashcard selesai!'}</Text>
          {stats.reviewed === 0 ? <Text tone="muted">Belum ada kartu yang jatuh tempo.</Text> : null}
        </View>
        {stats.reviewed > 0 ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <StatTile value={stats.reviewed} label="kartu" />
            <StatTile value={`${pct}%`} label="ingat" tone="green" />
          </View>
        ) : null}
        {backlog && remaining > 0 ? (
          <Surface>
            <Text variant="h3">Bagus! Sisa {remaining} kartu.</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
              <Button title="Cukup hari ini" kind="secondary" style={{ flex: 1 }} onPress={close} />
              <Button
                title={`Lanjut ${BACKLOG_EXTRA} lagi`}
                style={{ flex: 1 }}
                onPress={() => {
                  setQueue(dueCardIds(state, content).slice(0, BACKLOG_EXTRA));
                  setIdx(0);
                  repeated.current.clear();
                }}
              />
            </View>
          </Surface>
        ) : null}
        {next && unlocked ? (
          <Surface tone="success">
            <Text variant="h3" tone="green">🔓 {next.code} · {next.title} terbuka</Text>
            <Button title="Lanjut ke materi" onPress={() => router.replace(`/materi/${next.id}`)} style={{ marginTop: 6 }} />
          </Surface>
        ) : null}
        <Button title="Kembali ke Beranda" kind="secondary" onPress={() => router.replace('/')} />
      </ScreenTemplate>
    );
  }

  // ----- kartu -----
  return (
    <SessionTemplate
      title="Flashcard"
      onClose={close}
      scroll={false}
      progress={idx / queue.length}
      right={<Text variant="small" tone="muted">{Math.min(idx + 1, queue.length)} / {queue.length}</Text>}
      subheader={backlog ? <Text variant="small" tone="muted">Mode cicil: {BACKLOG_SESSION} kartu paling mendesak dulu.</Text> : undefined}
      footer={
        flipped ? (
          <RatingBar intervals={intervals} alreadyRepeated={repeated.current.has(id)} onRate={rate} />
        ) : (
          <Button title="Lihat jawaban" kind="dark" onPress={flip} />
        )
      }>
      <FlashCard face={face} flipped={flipped} onFlip={flip} onSpeak={() => speakJa(speakTextFor(face))} />
    </SessionTemplate>
  );
}