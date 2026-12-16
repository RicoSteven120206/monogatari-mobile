import { Button, JpText, Surface, Text } from '@/components/atoms';
import { TopBar } from '@/components/molecules';
import { DoneList, FinishHeader, QuestionCard, scoreTone, SessionTracker, StampCard } from '@/components/organisms';
import { ScreenTemplate, SessionTemplate } from '@/components/templates';
import { useContent } from '@/hooks/useContent';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { speakJa } from '@/lib/speech';
import { buildStoryPractice, PRACTICE_LABEL, type ArrangePractice, type Practice } from '@/lib/storyPractice';
import { useApp } from '@/store/AppStore';
import { firstStoryStamp, todaySession } from '@/store/progressSelectors';
import { colors, fonts, radius } from '@/theme/index';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text as RNText, StyleSheet, View } from 'react-native';


export default function LatihanScreen() {
  useStudyTimer();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state } = useApp();
  const { content } = useContent();
  const story = content.stories.find((s) => s.id === id);

  const [items] = useState<Practice[]>(() => (story ? buildStoryPractice(content, story) : []));
  const [qi, setQi] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [arranged, setArranged] = useState<number[]>([]); // indeks potongan yang sudah dipilih
  const [checked, setChecked] = useState(false);          // soal susun sudah diperiksa
  const [results, setResults] = useState<boolean[]>([]); // benar/salah per soal
  const correct = results.filter(Boolean).length;
  const [done, setDone] = useState(false);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const q = items[qi];

  // soal dengar: audio langsung diputar saat soal muncul
  useEffect(() => {
    if (q?.kind === 'dengar' && q.audio) speakJa(q.audio);
  }, [q]);

  if (!story || items.length === 0) {
    return (
      <ScreenTemplate header={<TopBar title="Latihan" onBack={close} />}>
        <Text>Latihan untuk cerita "{id}" tidak tersedia.</Text>
      </ScreenTemplate>
    );
  }

  // ----- selesai -----
  if (done) {
    const firstFlashcard = !state.tutorialDone && Object.keys(state.cards).length > 0;
    const session = todaySession(state, content);
    const allDone = session.total > 0 && session.done === session.total;
    const stamp = firstStoryStamp(state, story.id);
    return (
      <ScreenTemplate
        footer={
          <>
            {firstFlashcard ? <Button title="Kenalan dengan flashcard" onPress={() => router.replace('/flashcard')} /> : null}
            <Button title="Kembali ke Beranda" kind={firstFlashcard ? 'secondary' : 'primary'} onPress={() => router.dismissTo('/')} />
            <Pressable onPress={() => router.replace('/progres')} accessibilityRole="link" style={{ alignSelf: 'center', padding: 6 }}>
              <Text variant="bodyBold" tone="muted">Lihat progres</Text>
            </Pressable>
          </>
        }>
        <FinishHeader
          kind="cerita"
          tag={`CERITA + LATIHAN · ${story.title.toUpperCase()}`}
          title={allDone ? 'Semua langkah hari ini beres!' : 'Latihan cerita selesai!'}
          sub={allDone ? 'Cerita dan latihannya sudah selesai. Sampai besok!' : 'Cerita dan latihannya sudah selesai.'}
          art={<RNText style={{ fontSize: 54 }}>🎉</RNText>}
        />
        <DoneList
          items={[
            { title: `Cerita · Part ${story.part}`, detail: `${story.lines.length} kalimat dibaca` },
            {
              title: `Latihan cerita (${items.length} tipe)`,
              detail: items.map((it, i) => `${PRACTICE_LABEL[it.kind].toLowerCase()} ${results[i] ? '✓' : '✗'}`).join(' · '),
              score: `${correct}/${items.length}`,
              scoreTone: scoreTone(correct, items.length),
            },
          ]}
        />
        <SessionTracker session={session} />
        {stamp ? <StampCard stamp={stamp} /> : null}
      </ScreenTemplate>
    );
  }

  const last = qi + 1 >= items.length;
  const answered = q.kind === 'susun' ? checked : picked !== null;
  const next = () => {
    if (last) return setDone(true);
    setQi(qi + 1);
    setPicked(null);
    setArranged([]);
    setChecked(false);
  };

  return (
    <SessionTemplate
      title={`Latihan · ${PRACTICE_LABEL[q.kind]}`}
      onClose={close}
      progress={qi / items.length}
      right={
        <View style={styles.badge}>
          <Text variant="small" color="#FFFFFF" style={styles.badgeText}>{qi + 1}/{items.length}</Text>
        </View>
      }
      footer={
        q.kind === 'susun' && !checked ? (
          <Button
            title="Periksa"
            disabled={arranged.length !== q.pieces.length}
            onPress={() => {
              setChecked(true);
              setResults((r) => [...r, arranged.map((i) => q.pieces[i]).join('') === q.answer.join('')]);
              speakJa(q.answer.join(''));
            }}
          />
        ) : answered ? (
          <Button title={last ? 'Selesai' : 'Lanjut'} onPress={next} />
        ) : undefined
      }>
      {q.kind === 'balasan' && q.context ? (
        <Surface gap={4}>
          <View style={styles.speaker}>
            <Text variant="small" color="#FFFFFF" style={{ fontFamily: fonts.bold }}>{q.context.speaker}</Text>
          </View>
          <Pressable onPress={() => speakJa(q.context!.text)} accessibilityRole="button" accessibilityLabel={`Dengar: ${q.context.meaning}`}>
            <JpText size={22}>{q.context.text} 🔊</JpText>
          </Pressable>
          <Text variant="small" tone="muted">{q.context.meaning}</Text>
        </Surface>
      ) : null}

      {q.kind === 'susun' ? (
        <Arrange
          q={q}
          arranged={arranged}
          checked={checked}
          onAdd={(i) => setArranged((a) => [...a, i])}
          onRemove={(pos) => setArranged((a) => a.filter((_, j) => j !== pos))}
        />
      ) : (
        <QuestionCard
          prompt={q.prompt}
          textJp={q.textJp}
          audioText={q.audio}
          onPlayAudio={q.audio ? () => speakJa(q.audio!) : undefined}
          options={q.options}
          selected={picked}
          answerIndex={q.answerIndex}
          reveal
          bigJp={q.kind === 'arti'}
          onSelect={(i) => {
            setPicked(i);
            setResults((r) => [...r, i === q.answerIndex]);
            speakJa(q.speak);
          }}
        />
      )}
    </SessionTemplate>
  );
}

/** Soal susun kalimat: ketuk potongan di bawah untuk menyusun, ketuk lagi di atas untuk melepas. */
function Arrange({
  q,
  arranged,
  checked,
  onAdd,
  onRemove,
}: {
  q: ArrangePractice;
  arranged: number[];
  checked: boolean;
  onAdd: (i: number) => void;
  onRemove: (pos: number) => void;
}) {
  const right = arranged.map((i) => q.pieces[i]).join('') === q.answer.join('');
  return (
    <>
      <Surface gap={6}>
        <Text tone="muted">{q.prompt}</Text>
        <Text variant="bodyBold">"{q.meaning}"</Text>
        <View style={[styles.slot, checked && (right ? styles.slotRight : styles.slotWrong)]}>
          {arranged.length === 0 ? <Text variant="small" tone="faint">Ketuk potongan kata di bawah</Text> : null}
          {arranged.map((pi, pos) => (
            <Pressable key={`${pi}-${pos}`} disabled={checked} onPress={() => onRemove(pos)} style={styles.piece} accessibilityRole="button" accessibilityLabel={`Lepas ${q.pieces[pi]}`}>
              <JpText size={18}>{q.pieces[pi]}</JpText>
            </Pressable>
          ))}
        </View>
      </Surface>

      <View style={styles.pool}>
        {q.pieces.map((p, i) => {
          const used = arranged.includes(i);
          return (
            <Pressable
              key={`${p}-${i}`}
              disabled={used || checked}
              onPress={() => onAdd(i)}
              style={[styles.piece, used && styles.pieceUsed]}
              accessibilityRole="button"
              accessibilityLabel={p}>
              <JpText size={18} style={used ? { opacity: 0 } : undefined}>{p}</JpText>
            </Pressable>
          );
        })}
      </View>

      {checked ? (
        <Surface tone={right ? 'success' : 'warning'}>
          <Text variant="h3" tone={right ? 'green' : 'warning'}>{right ? 'Benar!' : 'Urutan yang benar:'}</Text>
          {!right ? <JpText size={20}>{q.answer.join(' ')}</JpText> : null}
        </Surface>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  badge: { backgroundColor: colors.navy, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5 },
  badgeText: { fontSize: 11.5, lineHeight: 15, fontFamily: fonts.extrabold },
  speaker: { alignSelf: 'flex-start', backgroundColor: colors.navy, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3 },
  slot: {
    minHeight: 58,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.line2,
    borderRadius: radius.md,
    padding: 8,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  slotRight: { borderStyle: 'solid', borderColor: colors.green, backgroundColor: colors.greenSoft },
  slotWrong: { borderStyle: 'solid', borderColor: colors.red, backgroundColor: colors.redSoft },
  pool: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', marginTop: 4 },
  piece: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.line2,
    borderBottomWidth: 3,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  pieceUsed: { backgroundColor: colors.muted, borderColor: colors.muted },
});