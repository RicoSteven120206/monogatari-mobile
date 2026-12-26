// LAYAR MATERI DASAR — langkah 1 dari satu pertemuan (v6.1):
//   1. MATERI DASAR (layar ini): huruf/kanji baru satu per satu + KOSAKATA per huruf
//      (ketuk あ → kosakata berawalan あ; ketuk い → berawalan い; masing-masing 🔊 suara)
//      Fase Lanjut (A1–A2) juga menampilkan POLA KALIMAT dengan contoh yang bisa didengar.
//   2. CERITA  → app/cerita/[id].tsx?m=<pertemuan>
//   3. LATIHAN → app/latihan/[id].tsx?pertemuan=1 (huruf + kosakata + soal cerita),
//      di akhir latihan pertemuan dicatat selesai & kartu baru masuk flashcard.
//   Pertemuan tanpa cerita: materi dasar → latihan.
// MINI TES (t1/t2/t3) tetap dikerjakan di layar ini: langsung soal → selesai.
// v6: energi (sekarang di-hold, lihat ENERGY_ENABLED) · "Contoh kata" diganti KOSAKATA per huruf.

import { Button, Icon, JpText, Surface, Text } from '@/components/atoms';
import { StatTile, TopBar } from '@/components/molecules';
import { DoneList, DoneSeal, EnergyGate, FinishHeader, QuestionCard, scoreTone, SessionTracker, StampCard } from '@/components/organisms';
import { ScreenTemplate, SessionTemplate } from '@/components/templates';
import { ENV } from '@/config/env';
import { useContent } from '@/hooks/useContent';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { findMeeting } from '@/lib/cards';
import { otherMeetingWords, vocabForKana, type KanaVocabItem } from '@/lib/kanaVocab';
import { buildQuiz, type QuizQuestion } from '@/lib/quiz';
import { speakJa } from '@/lib/speech';
import { useApp } from '@/store/AppStore';
import { firstMeetingStamp, todaySession } from '@/store/progressSelectors';
import {
  energyLeft,
  energyMax,
  firstFlashcardReady,
  flashcardOwed,
  flashStatus,
  isFirstDayFlow,
  isPremium,
  lockedByEnergy,
  meetingLock,
  needsUnlock,
  storyForMeeting,
} from '@/store/selectors';
import { colors, fonts, radius } from '@/theme/index';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

type Phase = 'materi' | 'tes' | 'selesai';

/** Satu baris kosakata dengan tombol 🔊. */
function VocabRow({ v }: { v: KanaVocabItem }) {
  return (
    <Pressable
      onPress={() => speakJa(v.reading)}
      accessibilityRole="button"
      accessibilityLabel={`${v.text}, ${v.romaji}, ${v.meaning}. Ketuk untuk dengar`}
      style={({ pressed }) => [styles.vocab, pressed && { opacity: 0.7 }]}>
      <View style={{ flex: 1 }}>
        <View style={styles.vocabTop}>
          <JpText size={20}>{v.text}</JpText>
          {v.isCard ? (
            <View style={styles.newTag}>
              <Text variant="small" tone="red" style={styles.newTagText}>kartu baru</Text>
            </View>
          ) : null}
        </View>
        <Text variant="small" tone="muted">{v.romaji} · {v.meaning}</Text>
      </View>
      <View style={styles.spk}>
        <Icon name="volume-high" size={18} color={colors.red} />
      </View>
    </Pressable>
  );
}

export default function MateriScreen() {
  useStudyTimer();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, completeMeeting, unlockMeeting, refillEnergy, markBasics } = useApp();
  const { content } = useContent();
  const meeting = findMeeting(content, id ?? '');

  const [phase, setPhase] = useState<Phase>(meeting?.kind === 'tes' ? 'tes' : 'materi');
  // soal mini tes dibuat sekali saat layar dibuka
  const [tesQs] = useState<QuizQuestion[]>(() => (meeting?.kind === 'tes' ? buildQuiz(content, meeting) : []));
  const [qi, setQi] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [focus, setFocus] = useState(0);
  const [wasDone] = useState(() => !!(meeting && state.meetingsDone[meeting.id]));

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  // ----- energi (di-hold: needsUnlock selalu false selama ENERGY_ENABLED = false) -----
  const premium = isPremium(state);
  const lock = meeting ? meetingLock(state, content, meeting) : ({ locked: false } as const);
  const mustUnlock = !!meeting && needsUnlock(state, meeting);
  useEffect(() => {
    if (meeting && mustUnlock && premium && !lock.locked) unlockMeeting(meeting.id, false);
  }, [meeting, mustUnlock, premium, lock.locked, unlockMeeting]);

  // mini tes tanpa soal (konten belum lengkap) langsung dicatat selesai
  useEffect(() => {
    if (meeting?.kind === 'tes' && tesQs.length === 0 && !lock.locked) completeMeeting(meeting.id);
  }, [meeting, tesQs.length, lock.locked, completeMeeting]);

  // huruf pertama langsung dibacakan
  useEffect(() => {
    const first = meeting?.kanaIds[0] ? content.kana[meeting.kanaIds[0]] : undefined;
    if (phase === 'materi' && first && !lock.locked) speakJa(first.char);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!meeting) {
    return (
      <ScreenTemplate header={<TopBar title="Tidak ditemukan" onBack={close} />}>
        <Text>Pertemuan "{id}" tidak ada.</Text>
      </ScreenTemplate>
    );
  }

  const energyLock = lockedByEnergy(state, content, meeting);
  if (lock.locked && !energyLock && phase !== 'selesai') {
    // tombol menuju langkah yang membuka kunci (flashcard dulu)
    const fc = flashStatus(state, content);
    const needFlash = flashcardOwed(state, content) || (!isFirstDayFlow(state) && fc.kind === 'todo');
    const firstFlash = firstFlashcardReady(state, content);
    return (
      <ScreenTemplate header={<TopBar title={`${meeting.code} · ${meeting.title}`} onBack={close} />}>
        <Surface tone="warning">
          <Text variant="h3">🔒 Belum terbuka</Text>
          <Text variant="small" tone="muted">{lock.reason}.</Text>
        </Surface>
        {firstFlash ? <Button title="Kenalan dengan flashcard" onPress={() => router.replace('/flashcard')} /> : null}
        {needFlash ? <Button title="Mulai flashcard" onPress={() => router.replace('/flashcard')} /> : null}
        <Button title="Kembali" kind="secondary" onPress={close} />
      </ScreenTemplate>
    );
  }

  // pertemuan baru: buka dengan 1 energi (hanya jika energi aktif)
  if ((energyLock || (mustUnlock && !premium)) && phase !== 'selesai') {
    return (
      <ScreenTemplate header={<TopBar title={`${meeting.code} · ${meeting.title}`} onBack={close} />}>
        <EnergyGate
          title={`Buka ${meeting.title}`}
          subtitle={`${meeting.kanaIds.length} huruf baru${meeting.wordIds.length ? ` · ${meeting.wordIds.length} kosakata` : ''}`}
          left={energyLeft(state)}
          max={energyMax(state)}
          onOpen={() => unlockMeeting(meeting.id, true)}
          onPremium={() => router.push('/premium')}
          onBack={close}
          onDemoRefill={ENV.demo ? () => refillEnergy(2) : undefined}
        />
      </ScreenTemplate>
    );
  }

  // ----- 1. materi dasar -----
  if (phase === 'materi') {
    const kana = meeting.kanaIds.map((k) => content.kana[k]).filter(Boolean);
    const k = kana[focus];
    const lastKana = kana.length === 0 || focus >= kana.length - 1;
    const isKanji = k?.script === 'kanji';
    const story = storyForMeeting(content, meeting.id);
    const vocab = k ? vocabForKana(content, meeting, k.char) : [];
    const others = otherMeetingWords(content, meeting);

    const goNext = () => {
      markBasics(meeting.id);
      if (story) router.replace({ pathname: '/cerita/[id]', params: { id: story.id, m: meeting.id } });
      else router.replace({ pathname: '/latihan/[id]', params: { id: meeting.id, pertemuan: '1' } });
    };

    return (
      <SessionTemplate
        title={`Materi dasar${meeting.level ? ` · ${meeting.level}` : ''} · ${isKanji ? 'kanji' : 'huruf'} ${Math.min(focus + 1, kana.length)} dari ${kana.length}`}
        onClose={close}
        progress={kana.length ? (focus + 1) / kana.length : 1}
        footer={
          lastKana ? (
            <Button title={story ? `Lanjut ke cerita: ${story.title} ›` : 'Lanjut ke latihan ›'} onPress={goNext} />
          ) : (
            <Button title="Lanjut" onPress={() => { setFocus(focus + 1); speakJa(kana[focus + 1].char); }} />
          )
        }>
        {k ? (
          <Pressable onPress={() => speakJa(k.char)} accessibilityRole="button" accessibilityLabel={`${k.char}, ${k.romaji}. Ketuk untuk dengar`}>
            <Surface style={styles.big}>
              <JpText size={96}>{k.char}</JpText>
              <Text variant="h2" tone="red">{k.romaji}</Text>
              {k.meaning ? <Text>{k.meaning}</Text> : null}
              <Text variant="small" tone="muted">🔊 ketuk untuk dengar</Text>
            </Surface>
          </Pressable>
        ) : null}

        <View style={styles.grid}>
          {kana.map((x, i) => (
            <Pressable
              key={x.id}
              onPress={() => { setFocus(i); speakJa(x.char); }}
              accessibilityRole="button"
              accessibilityLabel={`${x.char}, ${x.romaji}`}
              style={[styles.cell, i === focus && styles.cellOn]}>
              <JpText size={22}>{x.char}</JpText>
              <Text variant="small" tone="muted" style={{ marginTop: -4 }}>{x.romaji.split(' ')[0]}</Text>
            </Pressable>
          ))}
        </View>

        {/* kosakata yang berawalan (hiragana/katakana) atau memakai (kanji) huruf yang sedang dipilih */}
        {k ? (
          <Surface gap={6}>
            <Text variant="label">KOSAKATA · {isKanji ? `memakai ${k.char}` : `berawalan ${k.char}`}</Text>
            {vocab.map((v) => (
              <VocabRow key={v.text} v={v} />
            ))}
            {vocab.length === 0 ? <Text variant="small" tone="muted">Belum ada kosakata untuk huruf ini.</Text> : null}
          </Surface>
        ) : null}

        {others.length > 0 ? (
          <Surface gap={4}>
            <Text variant="label">KOSAKATA LAIN DI PERTEMUAN INI</Text>
            {others.map((v) => (
              <VocabRow key={v.text} v={v} />
            ))}
          </Surface>
        ) : null}

        {/* Fase Lanjut: pola kalimat */}
        {meeting.grammar?.length ? (
          <Surface gap={10}>
            <Text variant="label">POLA KALIMAT</Text>
            {meeting.grammar.map((g) => (
              <Pressable
                key={g.pattern}
                onPress={() => speakJa(g.reading ?? g.example)}
                accessibilityRole="button"
                accessibilityLabel={`${g.pattern}: ${g.meaning}. Contoh: ${g.exampleMeaning}. Ketuk untuk dengar`}
                style={({ pressed }) => [styles.grammar, pressed && { opacity: 0.7 }]}>
                <View style={{ flex: 1, gap: 2 }}>
                  <JpText size={17} style={{ fontWeight: '800', color: colors.blue }}>{g.pattern}</JpText>
                  <Text variant="small" tone="muted">{g.meaning}</Text>
                  <JpText size={18}>{g.example}</JpText>
                  <Text variant="small" tone="muted">{g.exampleMeaning}</Text>
                </View>
                <View style={styles.spk}>
                  <Icon name="volume-high" size={18} color={colors.red} />
                </View>
              </Pressable>
            ))}
          </Surface>
        ) : null}

        {lastKana ? (
          <Text variant="small" tone="faint" align="center">
            Berikutnya: {story ? `cerita "${story.title}", lalu latihan.` : 'latihan.'}
          </Text>
        ) : null}
      </SessionTemplate>
    );
  }

  // ----- mini tes -----
  if (phase === 'tes' && tesQs.length > 0) {
    const q = tesQs[qi];
    const answered = picked !== null;
    const last = qi + 1 >= tesQs.length;
    const next = () => {
      if (last) {
        completeMeeting(meeting.id);
        setPhase('selesai');
      } else {
        setQi(qi + 1);
        setPicked(null);
      }
    };
    return (
      <SessionTemplate
        title={meeting.title}
        onClose={close}
        progress={qi / tesQs.length}
        right={
          <View style={styles.badge}>
            <Text variant="small" color="#FFFFFF" style={styles.badgeText}>{qi + 1}/{tesQs.length}</Text>
          </View>
        }
        footer={answered ? <Button title={last ? 'Selesai' : 'Lanjut'} onPress={next} /> : undefined}>
        <QuestionCard
          prompt={q.prompt}
          textJp={q.textJp}
          options={q.options}
          selected={picked}
          answerIndex={q.answerIndex}
          reveal
          bigJp
          onSelect={(i) => {
            setPicked(i);
            if (i === q.answerIndex) setCorrect((c) => c + 1);
            speakJa(q.speak);
          }}
        />
      </SessionTemplate>
    );
  }

  // ----- mini tes selesai (atau mini tes tanpa soal) -----
  const session = todaySession(state, content);
  const stamp = firstMeetingStamp(state, !wasDone);
  return (
    <ScreenTemplate footer={<Button title="Kembali ke Beranda" onPress={() => router.dismissTo('/')} />}>
      <FinishHeader kind="tes" tag={meeting.title.toUpperCase()} title={`${meeting.title} selesai!`} sub="Semua huruf di fase ini sudah dicek." art={<DoneSeal />} />
      <DoneList
        title="Yang baru saja kamu selesaikan"
        items={[{ title: meeting.title, detail: `${tesQs.length} soal`, score: `${correct}/${tesQs.length}`, scoreTone: scoreTone(correct, tesQs.length) }]}
      />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <StatTile value={`${correct}/${tesQs.length}`} label="soal benar" tone="green" />
      </View>
      <SessionTracker session={session} />
      {stamp ? <StampCard stamp={stamp} /> : null}
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  big: { alignItems: 'center', paddingVertical: 26, borderRadius: 26 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: {
    width: 58,
    height: 58,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellOn: { borderColor: colors.red, backgroundColor: colors.redSoft },
  vocab: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  vocabTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  newTag: { backgroundColor: colors.redSoft, borderRadius: 99, paddingHorizontal: 7, paddingVertical: 1 },
  newTagText: { fontSize: 10.5, fontFamily: fonts.extrabold },
  spk: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.redSoft, alignItems: 'center', justifyContent: 'center' },
  grammar: { flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 10 },
  badge: { backgroundColor: colors.navy, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5 },
  badgeText: { fontSize: 11.5, lineHeight: 15, fontFamily: fonts.extrabold },
});