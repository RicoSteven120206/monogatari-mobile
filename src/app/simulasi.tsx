import { Button, ProgressBar, Surface, Text } from '@/components/atoms';
import { TopBar } from '@/components/molecules';
import { ExamResult, QuestionCard } from '@/components/organisms';
import { ScreenTemplate, SessionTemplate } from '@/components/templates';
import { useContent } from '@/hooks/useContent';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { scoreAttempt, type AttemptResult } from '@/lib/exam';
import { speakJa } from '@/lib/speech';
import { useApp } from '@/store/AppStore';
import { canStartSimulation, questionSetsFor } from '@/store/selectors';
import { colors } from '@/theme/index';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Platform, View } from 'react-native';

function confirmSubmit(unanswered: number, onYes: () => void) {
  if (unanswered === 0) return onYes();
  const msg = `Masih ada ${unanswered} soal kosong. Kumpulkan sekarang?`;
  if (Platform.OS === 'web') {
    if (window.confirm(msg)) onYes();
    return;
  }
  Alert.alert('Kumpulkan jawaban?', msg, [
    { text: 'Periksa lagi', style: 'cancel' },
    { text: 'Kumpulkan', onPress: onYes },
  ]);
}

export default function SimulasiScreen() {
  useStudyTimer();
  const { state, saveAttempt } = useApp();
  const { content } = useContent();
  const set = questionSetsFor(content, state.profile.exam)[0];

  const [allowed] = useState(() => canStartSimulation(state)); // dicek sekali saat masuk
  const [answers, setAnswers] = useState<(number | null)[]>(() => (set ? set.questions.map(() => null) : []));
  const [qi, setQi] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(() => (set ? set.minutes * 60 : 0));
  const [result, setResult] = useState<AttemptResult | null>(null);
  const submitted = useRef(false);
  const answersRef = useRef(answers);
  answersRef.current = answers;

  const close = () => (router.canGoBack() ? router.back() : router.replace('/ujian'));

  const submit = useCallback(() => {
    if (!set || submitted.current) return;
    submitted.current = true;
    const r = scoreAttempt(set, answersRef.current);
    saveAttempt(r);
    setResult(r);
  }, [set, saveAttempt]);

  // hitung mundur
  useEffect(() => {
    if (!set || result || !allowed) return;
    if (secondsLeft <= 0) {
      submit();
      return;
    }
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [set, secondsLeft, result, allowed, submit]);

  if (!set) {
    return (
      <ScreenTemplate header={<TopBar title="Simulasi" onBack={close} />}>
        <Surface tone="warning">
          <Text>Soal simulasi untuk {state.profile.exam} belum tersedia.</Text>
        </Surface>
      </ScreenTemplate>
    );
  }

  if (!allowed) {
    return (
      <ScreenTemplate header={<TopBar title="Simulasi" onBack={close} />}>
        <Surface tone="premium">
          <Text variant="h3" tone="inverse">Simulasi gratis sudah dipakai</Text>
          <Text variant="small" tone="inverseMuted">Premium membuka simulasi tanpa batas dan pembahasan.</Text>
        </Surface>
        <Button title="Lihat Premium" kind="gold" onPress={() => router.replace('/premium')} />
      </ScreenTemplate>
    );
  }

  // ----- hasil -----
  if (result) {
    return (
      <ScreenTemplate
        header={<TopBar title={`Hasil · ${set.title}`} onBack={() => router.replace('/ujian')} backIcon="close" />}
        footer={<Button title="Selesai" kind="secondary" onPress={() => router.replace('/ujian')} />}>
        <ExamResult result={result} questions={set.questions} premium={state.profile.premium} onUpgrade={() => router.push('/premium')} />
      </ScreenTemplate>
    );
  }

  // ----- soal -----
  const q = set.questions[qi];
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const unanswered = answers.filter((a) => a === null).length;
  const last = qi + 1 >= set.questions.length;

  return (
    <SessionTemplate
      title={`Bagian ${q.section + 1} · ${set.sections[q.section] ?? ''}`}
      onClose={close}
      right={<Text variant="h3" tone={secondsLeft < 60 ? 'red' : 'default'} accessibilityLabel={`Sisa waktu ${mm} menit ${ss} detik`}>⏱ {mm}:{ss}</Text>}
      subheader={
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {set.sections.map((name, s) => {
            const idxs = set.questions.map((x, i) => (x.section === s ? i : -1)).filter((i) => i >= 0);
            const done = idxs.length ? idxs.filter((i) => answers[i] !== null).length / idxs.length : 0;
            return (
              <View key={name} style={{ flex: 1 }}>
                <ProgressBar value={done} height={5} color={s === q.section ? colors.red : colors.ink2} />
              </View>
            );
          })}
        </View>
      }
      footer={
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button title="‹ Sebelumnya" kind="secondary" style={{ flex: 1 }} disabled={qi === 0} onPress={() => setQi(qi - 1)} />
          {last ? (
            <Button title="Kumpulkan" kind="dark" style={{ flex: 1 }} onPress={() => confirmSubmit(unanswered, submit)} />
          ) : (
            <Button title="Berikutnya ›" style={{ flex: 1 }} onPress={() => setQi(qi + 1)} />
          )}
        </View>
      }>
      <Text variant="small" tone="muted">
        Soal {qi + 1} dari {set.questions.length} · terjawab {set.questions.length - unanswered}
      </Text>
      <QuestionCard
        prompt={q.prompt}
        textJp={q.textJp}
        audioText={q.audioText}
        options={q.options}
        selected={answers[qi]}
        onSelect={(i) => setAnswers((a) => a.map((v, j) => (j === qi ? i : v)))}
        onPlayAudio={q.audioText ? () => speakJa(q.audioText!) : undefined}
      />
    </SessionTemplate>
  );
}