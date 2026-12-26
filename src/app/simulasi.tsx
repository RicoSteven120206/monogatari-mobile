// LAYAR SIMULASI (v4.6, mengikuti monogatari_2.apk):
//   1. PENGANTAR: 4 bagian, jumlah soal, waktu, aturan. Waktu baru berjalan setelah "Mulai".
//   2. SOAL: pilih jawaban lalu tekan "Jawab" (jawaban terkunci & pindah ke soal berikutnya).
//      Soal boleh dilewati dan dibuka lagi; jawaban bisa diganti lalu "Jawab" lagi.
//   3. Waktu habis → otomatis dikumpulkan. Hasil dinilai lib/exam (scoreAttempt) lalu disimpan.
// Jatah simulasi gratis baru terpakai setelah dikumpulkan, bukan saat membuka pengantar.
// v6.1: hak memulai (simulationAccess): Premium → bebas · jatah gratis 1× · selain itu 1 TIKET
//       terpakai saat menekan "Mulai". Tidak punya tiket → layar "Butuh 1 tiket".
//       Tryout per jenis (?jenis=...) sudah dihapus.

import { Button, ProgressBar, Surface, Text } from '@/components/atoms';
import { TopBar } from '@/components/molecules';
import { ExamResult, QuestionCard } from '@/components/organisms';
import { ScreenTemplate, SessionTemplate } from '@/components/templates';
import { rupiah, TICKET_PRICE } from '@/config/pricing';
import { useContent } from '@/hooks/useContent';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { scoreAttempt, type AttemptResult } from '@/lib/exam';
import { speakJa } from '@/lib/speech';
import { useApp } from '@/store/AppStore';
import { isPremium, questionSetsFor, simulationAccess } from '@/store/selectors';
import { colors } from '@/theme/index';
import type { QuestionSet } from '@/types/content';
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
  const { state, saveAttempt, spendTicket } = useApp();
  const { content } = useContent();
  const [set] = useState<QuestionSet | undefined>(() => questionSetsFor(content, 'JFT')[0]);
  const premium = isPremium(state);

  // dicek sekali saat masuk: premium / jatah gratis / tiket / tidak boleh
  const [access] = useState(() => simulationAccess(state));
  const allowed = access !== 'none';
  const viaTicket = access === 'ticket';
  const [answers, setAnswers] = useState<(number | null)[]>(() => (set ? set.questions.map(() => null) : []));
  const [qi, setQi] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(() => (set ? set.minutes * 60 : 0));
  const [result, setResult] = useState<AttemptResult | null>(null);
  const [started, setStarted] = useState(false);
  const [choice, setChoice] = useState<number | null>(null); // pilihan yang belum ditekan "Jawab"
  const submitted = useRef(false);
  const answersRef = useRef(answers);
  answersRef.current = answers;

  const close = () => (router.canGoBack() ? router.back() : router.replace('/tes'));

  const submit = useCallback(() => {
    if (!set || submitted.current) return;
    submitted.current = true;
    const r = scoreAttempt(set, answersRef.current);
    saveAttempt(r);
    setResult(r);
  }, [set, saveAttempt]);

  // hitung mundur
  useEffect(() => {
    if (!set || result || !allowed || !started) return;
    if (secondsLeft <= 0) {
      submit();
      return;
    }
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [set, secondsLeft, result, allowed, started, submit]);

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
        <Surface gap={6}>
          <Text variant="h3">🎟 Butuh 1 tiket</Text>
          <Text variant="small" tone="muted">
            Simulasi gratis sudah dipakai. 1 tiket ({rupiah(TICKET_PRICE)}) = 1 kali Simulasi lengkap JFT-Basic. Langganan Premium membuka
            simulasi tanpa batas, tanpa tiket.
          </Text>
        </Surface>
        <Button title={`Beli tiket ${rupiah(TICKET_PRICE)}`} onPress={() => router.replace({ pathname: '/tiket', params: { dari: 'simulasi' } })} />
        <Button title="Lihat Premium" kind="gold" onPress={() => router.replace('/premium')} />
      </ScreenTemplate>
    );
  }

  // ----- hasil -----
  if (result) {
    return (
      <ScreenTemplate
        header={<TopBar title={`Hasil · ${set.title}`} onBack={() => router.dismissTo('/tes')} backIcon="close" />}
        footer={<Button title="Selesai" kind="secondary" onPress={() => router.dismissTo('/tes')} />}>
        <ExamResult result={result} questions={set.questions} premium={premium} onUpgrade={() => router.push('/premium')} />
      </ScreenTemplate>
    );
  }

  // ----- pengantar -----
  if (!started) {
    const perSection = set.sections.map((name, i) => ({ name, n: set.questions.filter((x) => x.section === i).length }));
    return (
      <ScreenTemplate
        header={<TopBar title="Simulasi" onBack={close} />}
        footer={
          <Button
            title={viaTicket ? 'Mulai simulasi · pakai 1 tiket' : 'Mulai simulasi'}
            onPress={() => {
              // tiket terpakai saat simulasi dimulai
              if (viaTicket && !spendTicket()) {
                router.replace({ pathname: '/tiket', params: { dari: 'simulasi' } });
                return;
              }
              setStarted(true);
              setChoice(answers[0] ?? null);
            }}
          />
        }>
        <Text variant="h1">{set.title}</Text>
        <Text tone="muted">
          {set.questions.length} soal · {set.minutes} menit · tanpa romaji dan arti, seperti ujian sungguhan.
        </Text>
        <Surface gap={10}>
          <Text variant="label">{set.sections.length} BAGIAN</Text>
          {perSection.map((x, i) => (
            <View key={x.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: colors.redSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Text variant="bodyBold" tone="red">{i + 1}</Text>
              </View>
              <Text style={{ flex: 1 }}>{x.name}</Text>
              <Text variant="small" tone="muted">{x.n} soal</Text>
            </View>
          ))}
        </Surface>
        <Surface tone="warning" gap={4}>
          <Text variant="small">• Pilih jawaban, lalu tekan <Text variant="small" style={{ fontWeight: '800' }}>Jawab</Text>.</Text>
          <Text variant="small">• Soal boleh dilewati dan dibuka lagi sebelum dikumpulkan.</Text>
          <Text variant="small">• Waktu habis → jawaban otomatis dikumpulkan.</Text>
          <Text variant="small">• Soal mendengar: tekan Putar audio (boleh diulang).</Text>
        </Surface>
        {viaTicket ? (
          <Text variant="small" tone="faint" align="center">
            Sisa tiket: {state.entitlements.tickets}. 1 tiket terpakai saat kamu menekan Mulai.
          </Text>
        ) : access === 'free' ? (
          <Text variant="small" tone="faint" align="center">Simulasi gratis 1 kali. Jatah terpakai setelah jawaban dikumpulkan.</Text>
        ) : (
          <Text variant="small" tone="faint" align="center">Termasuk Premium: simulasi bisa diulang tanpa tiket.</Text>
        )}
      </ScreenTemplate>
    );
  }

  // ----- soal -----
  const q = set.questions[qi];
  const goTo = (i: number) => {
    setQi(i);
    setChoice(answers[i] ?? null);
  };
  const pendingAnswer = choice !== null && choice !== answers[qi];
  const answer = () => {
    if (choice === null) return;
    setAnswers((a) => a.map((v, j) => (j === qi ? choice : v)));
    if (qi + 1 < set.questions.length) goTo(qi + 1);
  };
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
          <Button title="‹ Sebelumnya" kind="secondary" style={{ flex: 1 }} disabled={qi === 0} onPress={() => goTo(qi - 1)} />
          {pendingAnswer ? (
            <Button title="Jawab" style={{ flex: 1 }} onPress={answer} />
          ) : last ? (
            <Button title="Kumpulkan" kind="dark" style={{ flex: 1 }} onPress={() => confirmSubmit(unanswered, submit)} />
          ) : (
            <Button title={answers[qi] === null ? 'Lewati ›' : 'Berikutnya ›'} kind={answers[qi] === null ? 'secondary' : 'primary'} style={{ flex: 1 }} onPress={() => goTo(qi + 1)} />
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
        selected={choice}
        onSelect={setChoice}
        onPlayAudio={q.audioText ? () => speakJa(q.audioText!) : undefined}
      />
    </SessionTemplate>
  );
}