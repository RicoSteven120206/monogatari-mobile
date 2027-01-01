// LAYAR LATIHAN SINGKAT sesudah cerita — 4 tipe soal seperti monogatari_2.apk:
// pilih arti → dengar → pilih balasan → susun kalimat. Soal dibuat dari isi cerita
// (lib/storyPractice.ts). Setiap jawaban langsung diberi umpan balik.
// Selesai → lanjut ke pertemuan berikutnya (maks. 3 per hari) atau kembali ke Beranda.
// v4.8: layar selesai merinci cerita + hasil tiap tipe latihan + sesi hari ini.
// v6.1 — DUA MODE:
//   /latihan/<pertemuan>?pertemuan=1 : LATIHAN PERTEMUAN, langkah 3 dari materi dasar → cerita → latihan.
//       Soal: huruf/kanji + kosakata + soal dari cerita (lib/storyPractice.ts buildMeetingPractice).
//       Selesai → pertemuan dicatat selesai & kartu baru masuk flashcard (completeMeeting).
//   /latihan/<cerita>                : latihan cerita saja (baca ulang cerita yang pertemuannya sudah selesai).
// v7: - soal huruf/kosakata yang SALAH di latihan pertemuan dicatat → kartunya diberi nilai "Lupa"
//       sehingga muncul paling depan di flashcard interaktif BESOK (bukan hari ini).
//     - tidak ada lagi "Kenalan dengan flashcard" di hari pertama.
//     - layar selesai: tombol "Lanjut ke Pertemuan berikutnya" selama target 3 pertemuan hari ini belum tercapai.
// v8: - tombol PETUNJUK di soal pilihan ganda (maks. 2: bantuan isi, lalu 2 pilihan dicoret), aturan sama
//       dengan flashcard. Soal susun kalimat tanpa petunjuk.
//     - soal huruf/kosakata yang SALAH (→ Lupa) atau BENAR DENGAN PETUNJUK (→ Sulit) masuk flashcard besok
//       dan muncul paling depan. Setelah menjawab tampil "Soal ini masuk ke flashcard-mu".
// v8 · Paket C — MODE UJI COBA (EXPO_PUBLIC_USER_TEST=true), langkah 5:
//     - hasil latihan Pertemuan 1 (benar dari total) + kartu yang SALAH disimpan ke services/userTest.ts
//     - layar selesai hanya punya satu tombol: "Lanjut · kartu flashcard pertamamu" (langkah 6)

import { Button, Icon, JpText, Surface, Text } from '@/components/atoms';
import { StatTile, TopBar } from '@/components/molecules';
import {
  DoneList,
  DoneSeal,
  FinishHeader,
  HintBox,
  QuestionCard,
  scoreTone,
  SessionTracker,
  StampCard,
  type DoneItem,
} from '@/components/organisms';
import { ScreenTemplate, SessionTemplate } from '@/components/templates';
import { USER_TEST, UT_MEETING_ID } from '@/config/userTest';
import { useContent } from '@/hooks/useContent';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { cardIdsForMeeting, findMeeting } from '@/lib/cards';
import { eliminateFor, MAX_HINTS, practiceCardId, practiceGrade, practiceHint } from '@/lib/flashQuiz';
import { Rating, type Grade } from '@/lib/fsrs';
import { speakJa } from '@/lib/speech';
import { buildMeetingPractice, buildStoryPractice, PRACTICE_LABEL, type ArrangePractice, type Practice } from '@/lib/storyPractice';
import { saveLatihanResult } from '@/services/userTest';
import { useApp } from '@/store/AppStore';
import { firstMeetingStamp, firstStoryStamp, meetingLabel, todaySession } from '@/store/progressSelectors';
import { meetingLock, MEETINGS_PER_DAY, meetingsDoneToday, meetingStage, nextMeeting, storyForMeeting } from '@/store/selectors';
import { colors, fonts, radius } from '@/theme/index';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, Text as RNText, StyleSheet, View } from 'react-native';

export default function LatihanScreen() {
  useStudyTimer();
  const { id, pertemuan } = useLocalSearchParams<{ id: string; pertemuan?: string }>();
  const { state, completeMeeting, completeStory, reviewCard } = useApp();
  const { content } = useContent();
  // mode pertemuan: id = id pertemuan; mode cerita: id = id cerita
  const meeting = pertemuan === '1' ? findMeeting(content, id ?? '') : undefined;
  const story = meeting ? storyForMeeting(content, meeting.id) : content.stories.find((s) => s.id === id);

  const [items] = useState<Practice[]>(() =>
    meeting ? buildMeetingPractice(content, meeting, story) : story ? buildStoryPractice(content, story) : [],
  );
  const [wasDone] = useState(() => !!(meeting && state.meetingsDone[meeting.id]));
  const [qi, setQi] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [arranged, setArranged] = useState<number[]>([]); // indeks potongan yang sudah dipilih
  const [checked, setChecked] = useState(false); // soal susun sudah diperiksa
  const [results, setResults] = useState<boolean[]>([]); // benar/salah per soal
  const correct = results.filter(Boolean).length;
  const [done, setDone] = useState(false);
  // v8: id kartu → indikator dari latihan (Lupa = salah, Sulit = benar dengan petunjuk) + petunjuk yang dipakai
  const missed = useRef(new Map<string, { grade: Grade; hints: number }>());
  const [hints, setHints] = useState(0);
  const [elim, setElim] = useState<number[]>([]);
  const [noted, setNoted] = useState(false); // soal ini masuk flashcard

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const q = items[qi];

  // soal dengar: audio langsung diputar saat soal muncul
  useEffect(() => {
    if (q?.kind === 'dengar' && q.audio) speakJa(q.audio);
  }, [q]);

  // latihan selesai → mode pertemuan: pertemuan selesai (kartu baru dibuat) & cerita tercatat dibaca
  useEffect(() => {
    if (!done || !meeting) return;
    if (story && !state.storiesDone[story.id]) completeStory(story.id);
    completeMeeting(meeting.id);
    // soal yang salah → "Lupa", benar dengan petunjuk → "Sulit" → muncul paling depan di flashcard besok
    if (!wasDone) for (const [cid, m] of missed.current) reviewCard(cid, m.grade, { ms: 0, hints: m.hints, from: 'latihan' });
    // mode uji coba: simpan hasil asli & kartu yang salah → langkah 6 (pengenalan flashcard)
    if (USER_TEST && meeting.id === UT_MEETING_ID && !wasDone) {
      const wrong = [...missed.current].filter(([, m]) => m.grade === Rating.Again).map(([cid]) => cid);
      saveLatihanResult({ benar: correct, total: items.length }, wrong);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  // ----- mode pertemuan: langkah sebelumnya belum dikerjakan -----
  if (meeting && !wasDone && !done) {
    const stage = meetingStage(state, content, meeting);
    if (stage === 'materi' || (stage === 'cerita' && story)) {
      return (
        <ScreenTemplate header={<TopBar title={`Latihan · ${meeting.title}`} onBack={close} />}>
          <Surface tone="warning">
            <Text variant="h3">Belum waktunya latihan</Text>
            <Text variant="small" tone="muted">
              {stage === 'materi'
                ? 'Baca materi dasar dulu, lalu cerita, baru latihan.'
                : `Baca cerita "${story?.title}" dulu, baru latihan.`}
            </Text>
          </Surface>
          {stage === 'materi' ? (
            <Button title="Baca materi dasar" onPress={() => router.replace(`/materi/${meeting.id}`)} />
          ) : story ? (
            <Button
              title={`Baca cerita: ${story.title}`}
              onPress={() => router.replace({ pathname: '/cerita/[id]', params: { id: story.id, m: meeting.id } })}
            />
          ) : null}
        </ScreenTemplate>
      );
    }
  }

  if ((!story && !meeting) || items.length === 0) {
    return (
      <ScreenTemplate header={<TopBar title="Latihan" onBack={close} />}>
        <Text>Latihan untuk "{id}" tidak tersedia.</Text>
      </ScreenTemplate>
    );
  }

  // ----- selesai · mode pertemuan -----
  if (done && meeting) {
    const session = todaySession(state, content);
    const label = meetingLabel(content, meeting);
    const nextM = nextMeeting(state, content);
    const nextOpen = !!nextM && !meetingLock(state, content, nextM).locked;
    const doneToday = Math.min(MEETINGS_PER_DAY, meetingsDoneToday(state));
    const targetMet = doneToday >= MEETINGS_PER_DAY;
    const newCards = cardIdsForMeeting(content, meeting.id).length;
    const stamp = firstMeetingStamp(state, !wasDone);
    const kanaNew = meeting.kanaIds.map((k) => content.kana[k]).filter(Boolean);
    const wordsNew = meeting.wordIds.map((w) => content.words[w]).filter(Boolean);
    const doneItems: DoneItem[] = [
      {
        title: 'Materi dasar',
        detail: `${kanaNew.length} ${kanaNew.some((k) => k.script === 'kanji') ? 'kanji' : 'huruf'} baru: ${kanaNew.map((k) => k.char).join(' ')}${wordsNew.length ? ` · ${wordsNew.length} kosakata` : ''}`,
      },
      ...(story ? [{ title: `Cerita · ${story.title}`, detail: `${story.lines.length} kalimat dibaca` }] : []),
      {
        title: `Latihan · ${items.length} soal`,
        detail: [...new Set(items.map((it) => PRACTICE_LABEL[it.kind].toLowerCase()))].join(' · '),
        score: `${correct}/${items.length}`,
        scoreTone: scoreTone(correct, items.length),
      },
    ];
    return (
      <ScreenTemplate
        footer={
          USER_TEST ? (
            <Button title="Lanjut · kartu flashcard pertamamu" icon="chevron-forward" onPress={() => router.replace('/uji/kartu')} />
          ) : (
            <>
              {nextM && nextOpen ? (
                <Button
                  title={`Lanjut ke ${meetingLabel(content, nextM).split(' · ')[0]} (${doneToday + 1}/${MEETINGS_PER_DAY})`}
                  onPress={() => router.replace(`/materi/${nextM.id}`)}
                />
              ) : null}
              <Button title="Kembali ke Beranda" kind={nextM && nextOpen ? 'secondary' : 'primary'} onPress={() => router.dismissTo('/')} />
            </>
          )
        }>
        <FinishHeader
          kind="pertemuan"
          tag={label.toUpperCase()}
          title={`${label.split(' · ')[0]} selesai!`}
          sub={story ? 'Materi dasar → cerita → latihan, semua beres.' : 'Materi dasar → latihan, semua beres.'}
          art={<DoneSeal />}
        />
        <DoneList title="Isi pertemuan ini · semua ✓" items={doneItems} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {newCards > 0 && !wasDone ? <StatTile value={`+${newCards}`} label="kartu baru masuk flashcard" /> : null}
          <StatTile value={`${correct}/${items.length}`} label="soal benar" tone="green" />
        </View>
        <Surface tone={targetMet || USER_TEST ? 'success' : 'info'}>
          <Text variant="small">
            {USER_TEST
              ? 'Huruf dan kosakata pertemuan ini sudah jadi kartu flashcard. Soal yang salah muncul paling dulu. Di uji coba, flashcard dicoba sekarang juga.'
              : targetMet
                ? `Target hari ini tercapai: ${MEETINGS_PER_DAY} pertemuan. Besok mulai dengan flashcard interaktif dari soal-soal hari ini.`
                : `${doneToday} dari ${MEETINGS_PER_DAY} pertemuan hari ini selesai.${missed.current.size > 0 && !wasDone ? ` ${missed.current.size} soal (salah atau pakai petunjuk) jadi flashcard prioritas besok.` : ''}`}
          </Text>
        </Surface>
        <SessionTracker session={session} />
        {stamp ? <StampCard stamp={stamp} /> : null}
      </ScreenTemplate>
    );
  }

  // ----- selesai · mode cerita -----
  if (done && story) {
    const session = todaySession(state, content);
    const allDone = session.total > 0 && session.done === session.total;
    const stamp = firstStoryStamp(state, story.id);
    return (
      <ScreenTemplate
        footer={
          <>
            <Button title="Kembali ke Beranda" onPress={() => router.dismissTo('/')} />
            <Pressable onPress={() => router.replace('/progres')} accessibilityRole="link" style={{ alignSelf: 'center', padding: 6 }}>
              <Text variant="bodyBold" tone="muted">
                Lihat progres
              </Text>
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
    setHints(0);
    setElim([]);
    setNoted(false);
  };

  // kartu yang terhubung dengan soal ini (hanya mode pertemuan, soal huruf/kosakata/arti/dengar)
  const cid = meeting && q.kind !== 'susun' ? practiceCardId(content, meeting, q.textJp ?? q.audio) : null;
  const takeHint = () => {
    if (q.kind === 'susun' || picked !== null || hints >= MAX_HINTS) return;
    const n = hints + 1;
    setHints(n);
    if (n >= 2) setElim(eliminateFor(q.options.length, q.answerIndex));
  };

  return (
    <SessionTemplate
      title={`Latihan · ${PRACTICE_LABEL[q.kind]}${meeting ? ` · ${meeting.title}` : ''}`}
      onClose={close}
      progress={qi / items.length}
      right={
        <View style={styles.badge}>
          <Text variant="small" color="#FFFFFF" style={styles.badgeText}>
            {qi + 1}/{items.length}
          </Text>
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
            <Text variant="small" color="#FFFFFF" style={{ fontFamily: fonts.bold }}>
              {q.context.speaker}
            </Text>
          </View>
          <Pressable
            onPress={() => speakJa(q.context!.text)}
            accessibilityRole="button"
            accessibilityLabel={`Dengar: ${q.context.meaning}`}>
            <JpText size={22}>{q.context.text} 🔊</JpText>
          </Pressable>
          <Text variant="small" tone="muted">
            {q.context.meaning}
          </Text>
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
        <>
          <HintBox
            used={hints}
            max={MAX_HINTS}
            hint={practiceHint(content, cid, q)}
            answered={picked !== null}
            onHint={takeHint}
            effect={cid ? 'Masuk flashcard' : 'Bantuan'}
          />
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
            eliminated={elim}
            answerNote={
              noted ? (
                <View style={styles.note}>
                  <Icon name="albums-outline" size={16} color={colors.kotobaText} />
                  <Text variant="small" style={styles.noteText}>
                    {USER_TEST ? 'Soal ini masuk ke flashcard-mu' : 'Soal ini masuk ke flashcard-mu dan muncul paling dulu besok'}
                  </Text>
                </View>
              ) : null
            }
            onSelect={(i) => {
              setPicked(i);
              const right = i === q.answerIndex;
              setResults((r) => [...r, right]);
              const grade = practiceGrade(right, hints);
              if (cid && grade !== null && !wasDone) {
                const prev = missed.current.get(cid);
                // Lupa mengalahkan Sulit bila kartu yang sama muncul di dua soal
                const g = prev && prev.grade === Rating.Again ? prev.grade : grade;
                missed.current.set(cid, { grade: g, hints: Math.max(prev?.hints ?? 0, hints) });
                setNoted(true);
              }
              speakJa(q.speak);
            }}
          />
        </>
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
          {arranged.length === 0 ? (
            <Text variant="small" tone="faint">
              Ketuk potongan kata di bawah
            </Text>
          ) : null}
          {arranged.map((pi, pos) => (
            <Pressable
              key={`${pi}-${pos}`}
              disabled={checked}
              onPress={() => onRemove(pos)}
              style={styles.piece}
              accessibilityRole="button"
              accessibilityLabel={`Lepas ${q.pieces[pi]}`}>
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
              <JpText size={18} style={used ? { opacity: 0 } : undefined}>
                {p}
              </JpText>
            </Pressable>
          );
        })}
      </View>

      {checked ? (
        <Surface tone={right ? 'success' : 'warning'}>
          <Text variant="h3" tone={right ? 'green' : 'warning'}>
            {right ? 'Benar!' : 'Urutan yang benar:'}
          </Text>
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
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.kotobaSoft,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 4,
  },
  noteText: { flex: 1, fontFamily: fonts.bold, color: colors.kotobaText },
});