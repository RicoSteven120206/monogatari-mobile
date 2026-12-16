import { Button, JpText, Surface, Text } from '@/components/atoms';
import { StatTile, TopBar } from '@/components/molecules';
import { QuestionCard } from '@/components/organisms';
import { ScreenTemplate, SessionTemplate } from '@/components/templates';
import { useContent } from '@/hooks/useContent';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { cardIdsForMeeting, findMeeting } from '@/lib/cards';
import { buildKanaQuiz, buildQuiz, buildWordQuiz, type QuizQuestion } from '@/lib/quiz';
import { speakJa } from '@/lib/speech';
import { useApp } from '@/store/AppStore';
import { meetingLock } from '@/store/selectors';
import { colors, radius } from '@/theme/index';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';

type Phase = 'materi' | 'kuis' | 'latihan' | 'selesai';

const gutspose = require('../../../assets/img/gutspose.webp');

export default function MateriScreen() {
  useStudyTimer();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, completeMeeting } = useApp();
  const { content } = useContent();
  const meeting = findMeeting(content, id ?? '');

  const [phase, setPhase] = useState<Phase>(meeting?.kind === 'tes' ? 'latihan' : 'materi');
  // kuis singkat (huruf) dan latihan (kosakata) dibuat sekali saat layar dibuka
  const [kuisQs] = useState<QuizQuestion[]>(() => (meeting && meeting.kind !== 'tes' ? buildKanaQuiz(content, meeting, 3) : []));
  const [latQs] = useState<QuizQuestion[]>(() =>
    !meeting ? [] : meeting.kind === 'tes' ? buildQuiz(content, meeting) : buildWordQuiz(content, meeting, 5),
  );
  const totalQs = kuisQs.length + latQs.length;
  const [qi, setQi] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [focus, setFocus] = useState(0);
  const [wasDone] = useState(() => !!(meeting && state.meetingsDone[meeting.id]));

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (!meeting) {
    return (
      <ScreenTemplate header={<TopBar title="Tidak ditemukan" onBack={close} />}>
        <Text>Pertemuan "{id}" tidak ada.</Text>
      </ScreenTemplate>
    );
  }

  const lock = meetingLock(state, content, meeting);
  if (lock.locked && phase !== 'selesai') {
    return (
      <ScreenTemplate header={<TopBar title={`${meeting.code} · ${meeting.title}`} onBack={close} />}>
        <Surface tone="warning">
          <Text variant="h3">🔒 Belum terbuka</Text>
          <Text variant="small" tone="muted">{lock.reason}.</Text>
        </Surface>
        <Button title="Kembali" kind="secondary" onPress={close} />
      </ScreenTemplate>
    );
  }

  // ----- materi -----
  if (phase === 'materi') {
    const kana = meeting.kanaIds.map((k) => content.kana[k]).filter(Boolean);
    const k = kana[focus];
    const lastKana = focus >= kana.length - 1;
    const script = k ? (k.script === 'kanji' ? 'kanji' : k.script) : '';
    return (
      <SessionTemplate
        title={`Baca materi · ${script} · ${script === 'kanji' ? 'kanji' : 'huruf'} ${focus + 1} dari ${kana.length}`}
        onClose={close}
        progress={kana.length ? (focus + 1) / kana.length : 1}
        footer={
          lastKana || kana.length === 0 ? (
            <Button
              title={kuisQs.length > 0 ? `Lanjut ke kuis singkat (${kuisQs.length} soal)` : 'Lanjut ke latihan'}
              onPress={() => {
                if (kuisQs.length > 0) return setPhase('kuis');
                if (latQs.length > 0) return setPhase('latihan');
                completeMeeting(meeting.id); // pertemuan tanpa soal: langsung selesai
                setPhase('selesai');
              }}
            />
          ) : (
            <Button title="Lanjut" onPress={() => { setFocus(focus + 1); speakJa(kana[focus + 1].char); }} />
          )
        }>
        {k ? (
          <Pressable onPress={() => speakJa(k.char)} accessibilityRole="button" accessibilityLabel={`${k.char}, ${k.romaji}. Ketuk untuk dengar`}>
            <Surface style={{ alignItems: 'center', paddingVertical: 26, borderRadius: 26 }}>
              <JpText size={96}>{k.char}</JpText>
              <Text variant="h2" tone="red">{k.romaji}</Text>
              {k.meaning ? <Text>{k.meaning}</Text> : null}
              <Text variant="small" tone="muted">🔊 ketuk untuk dengar</Text>
            </Surface>
          </Pressable>
        ) : null}

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {kana.map((x, i) => (
            <Pressable
              key={x.id}
              onPress={() => { setFocus(i); speakJa(x.char); }}
              accessibilityRole="button"
              accessibilityLabel={`${x.char}, ${x.romaji}`}
              style={{
                width: 58, height: 58, borderRadius: radius.md, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center',
                borderColor: i === focus ? colors.red : colors.line, backgroundColor: i === focus ? colors.redSoft : colors.surface,
              }}>
              <JpText size={22}>{x.char}</JpText>
              <Text variant="small" tone="muted" style={{ marginTop: -4 }}>{x.romaji.split(' ')[0]}</Text>
            </Pressable>
          ))}
        </View>

        {meeting.example ? (
          <Pressable onPress={() => speakJa(meeting.example!.text)} accessibilityRole="button">
            <Surface>
              <Text variant="label">Contoh kata</Text>
              <JpText size={22}>{meeting.example.text}</JpText>
              <Text variant="small" tone="muted">{meeting.example.romaji} · {meeting.example.meaning} 🔊</Text>
            </Surface>
          </Pressable>
        ) : null}

        {meeting.wordIds.length > 0 ? (
          <Surface>
            <Text variant="label">Kosakata baru ({meeting.wordIds.length})</Text>
            {meeting.wordIds.map((wid) => {
              const w = content.words[wid];
              if (!w) return null;
              return (
                <Pressable key={wid} onPress={() => speakJa(w.kana)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 3 }} accessibilityRole="button">
                  <JpText size={18} style={{ minWidth: 78 }}>{w.kanji ?? w.kana}</JpText>
                  <Text variant="small" tone="muted" style={{ flex: 1 }}>{w.romaji} · {w.meaning}</Text>
                </Pressable>
              );
            })}
          </Surface>
        ) : null}
      </SessionTemplate>
    );
  }

  // ----- kuis singkat / latihan kosakata / mini tes -----
  const questions = phase === 'kuis' ? kuisQs : latQs;
  if ((phase === 'kuis' || phase === 'latihan') && questions.length > 0) {
    const q = questions[qi];
    const answered = picked !== null;
    const last = qi + 1 >= questions.length;
    const next = () => {
      if (last && phase === 'kuis' && latQs.length > 0) {
        setPhase('latihan');
        setQi(0);
        setPicked(null);
      } else if (last) {
        completeMeeting(meeting.id);
        setPhase('selesai');
      } else {
        setQi(qi + 1);
        setPicked(null);
      }
    };
    return (
      <SessionTemplate
        title={meeting.kind === 'tes' ? meeting.title : phase === 'kuis' ? `Kuis singkat · ${kuisQs.length} soal` : 'Latihan kosakata'}
        onClose={close}
        progress={qi / questions.length}
        right={
          <View style={{ backgroundColor: colors.navy, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5 }}>
            <Text variant="small" color="#FFFFFF" style={{ fontSize: 11.5, lineHeight: 15, fontWeight: '800' }}>{qi + 1}/{questions.length}</Text>
          </View>
        }
        footer={answered ? <Button title={last ? (phase === 'kuis' && latQs.length > 0 ? 'Lanjut ke latihan kosakata' : 'Selesai') : 'Lanjut'} onPress={next} /> : undefined}>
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

  // ----- selesai -----
  const newCards = cardIdsForMeeting(content, meeting.id).length;
  const story = content.stories.find((s) => s.unlockAfterMeetingId === meeting.id);
  const firstFlashcard = !state.tutorialDone && newCards > 0;
  return (
    <ScreenTemplate>
      <View style={{ alignItems: 'center', gap: 8, paddingTop: 28 }}>
        <Image source={gutspose} style={{ width: 180, height: 180 }} resizeMode="contain" accessibilityIgnoresInvertColors />
        <Text variant="h1" align="center">{meeting.kind === 'tes' ? 'Mini tes selesai' : 'Pertemuan selesai!'}</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <StatTile value={`${correct}/${totalQs}`} label="benar" tone="green" />
        {newCards > 0 && !wasDone ? <StatTile value={`+${newCards}`} label="kartu baru" /> : null}
      </View>
      {newCards > 0 && !wasDone ? (
        <Surface tone="info">
          <Text variant="small">Kartu baru masuk flashcard dan akan muncul lagi sesuai jadwal FSRS.</Text>
        </Surface>
      ) : null}
      {firstFlashcard ? <Button title="Kenalan dengan flashcard" onPress={() => router.replace('/flashcard')} /> : null}
      {story ? <Button title={`Baca cerita: ${story.title}`} kind="dark" icon="book" onPress={() => router.replace(`/cerita/${story.id}`)} /> : null}
      <Button title="Kembali ke Beranda" kind="secondary" onPress={() => router.dismissTo('/')} />
    </ScreenTemplate>
  );
}