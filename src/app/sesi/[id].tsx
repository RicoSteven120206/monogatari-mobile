// LAYAR PERTEMUAN MODE SERVER (opsi B) — dibuka dari Beranda mode server.
// Semua isi dari GET /meetings/{id}:
//   1. MATERI  : huruf dari learningContent.group.kana (romaji, tip, contoh kata)
//   2. LATIHAN : soal dari meeting.exercise (pilihan ganda)
//   3. SELESAI : ringkasan + tombol Baca cerita (/sesi/cerita/{id})
// Progres dikirim ke server:
//   buka layar        → POST  /meetings/progress/{id}                 (jika belum dimulai)
//   materi selesai    → PATCH /meetings/progress/{id}/complete-step  { step: "learn" }
//   latihan selesai   → PATCH .../complete-step                       { step: "exercise" }
// Jika server menolak / koneksi putus, pengguna tetap di langkah itu dan bisa mencoba lagi.

import { Button, JpText, Surface, Text } from '@/components/atoms';
import { StatTile, TopBar } from '@/components/molecules';
import { DoneList, DoneSeal, FinishHeader, QuestionCard, scoreTone } from '@/components/organisms';
import { ScreenTemplate, SessionTemplate } from '@/components/templates';
import { useMeetingDetail } from '@/hooks/useServerMeeting';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { useToast } from '@/hooks/useToast';
import { speakJa } from '@/lib/speech';
import type { BeStep } from '@/services/api/backendTypes';
import { userMessage } from '@/services/api/errors';
import { serverApi } from '@/services/server/serverApi';
import { colors, radius } from '@/theme/index';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

type Phase = 'materi' | 'latihan' | 'selesai';

export default function ServerMeetingScreen() {
  useStudyTimer();
  const { id } = useLocalSearchParams<{ id: string }>();
  const toast = useToast();
  const q = useMeetingDetail(id);
  const data = q.data;

  const [phase, setPhase] = useState<Phase>('materi');
  const [focus, setFocus] = useState(0);
  const [qi, setQi] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [saving, setSaving] = useState(false);
  const started = useRef(false);
  const sent = useRef<Record<BeStep, boolean>>({ learn: false, story: false, exercise: false });

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  // catat mulai pertemuan sekali, lalu tandai langkah yang sudah selesai di server
  useEffect(() => {
    if (!data || !id || started.current) return;
    started.current = true;
    sent.current = {
      learn: !!data.progress?.learnDoneAt,
      story: !!data.progress?.storyDoneAt,
      exercise: !!data.progress?.exerciseDoneAt,
    };
    if (!data.progress?.startedOn) {
      serverApi.startMeeting(id).catch((e) => console.warn('[sesi] gagal mencatat mulai:', userMessage(e)));
    }
  }, [data, id]);

  /** Kirim satu langkah ke server. true = berhasil (atau sudah pernah terkirim). */
  const complete = async (step: BeStep): Promise<boolean> => {
    if (!id || sent.current[step]) return true;
    setSaving(true);
    try {
      await serverApi.completeStep(id, step);
      sent.current[step] = true;
      return true;
    } catch (e) {
      toast(`Progres belum tersimpan: ${userMessage(e)}`);
      return false;
    } finally {
      setSaving(false);
    }
  };

  // ----- memuat / gagal -----
  if (q.loading || (!data && !q.error)) {
    return (
      <ScreenTemplate header={<TopBar title="Pertemuan" onBack={close} />}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.red} />
          <Text variant="small" tone="muted">Memuat pertemuan dari server…</Text>
        </View>
      </ScreenTemplate>
    );
  }
  if (!data) {
    return (
      <ScreenTemplate header={<TopBar title="Pertemuan" onBack={close} />}>
        <Surface tone="warning" gap={8}>
          <Text variant="small">Pertemuan tidak bisa dimuat: {q.error}</Text>
          <Button title="Coba lagi" kind="secondary" onPress={q.reload} />
        </Surface>
      </ScreenTemplate>
    );
  }

  const { meeting, kana, quiz, tips, story } = data;

  // ----- 1. materi -----
  if (phase === 'materi') {
    const k = kana[focus];
    const last = focus >= kana.length - 1;
    const tip = k ? tips[k.char] : undefined;
    const finishMateri = async () => {
      if (!(await complete('learn'))) return;
      if (quiz.length > 0) return setPhase('latihan');
      if (await complete('exercise')) setPhase('selesai'); // tanpa soal: langsung selesai
    };
    return (
      <SessionTemplate
        title={`Baca materi · ${meeting.title}${kana.length ? ` · ${focus + 1} dari ${kana.length}` : ''}`}
        onClose={close}
        progress={kana.length ? (focus + 1) / kana.length : 1}
        footer={
          last || kana.length === 0 ? (
            <Button
              title={quiz.length > 0 ? `Lanjut ke latihan (${quiz.length} soal)` : 'Selesai'}
              loading={saving}
              onPress={() => void finishMateri()}
            />
          ) : (
            <Button title="Lanjut" onPress={() => { setFocus(focus + 1); speakJa(kana[focus + 1].char); }} />
          )
        }>
        {k ? (
          <Pressable onPress={() => speakJa(k.char)} accessibilityRole="button" accessibilityLabel={`${k.char}, ${k.romaji}. Ketuk untuk dengar`}>
            <Surface style={styles.big}>
              <JpText size={96}>{k.char}</JpText>
              <Text variant="h2" tone="red">{k.romaji}</Text>
              {tip?.tip ? <Text align="center">{tip.tip}</Text> : null}
              <Text variant="small" tone="muted">🔊 ketuk untuk dengar</Text>
            </Surface>
          </Pressable>
        ) : (
          <Surface tone="warning">
            <Text variant="small">Pertemuan ini belum punya daftar huruf di server.</Text>
          </Surface>
        )}

        {tip?.exampleWord ? (
          <Pressable onPress={() => speakJa(tip.exampleWord!)} accessibilityRole="button">
            <Surface>
              <Text variant="label">Contoh kata</Text>
              <JpText size={22}>{tip.exampleWord}</JpText>
              {tip.exampleGloss ? <Text variant="small" tone="muted">{tip.exampleGloss} 🔊</Text> : null}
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
              <Text variant="small" tone="muted" style={{ marginTop: -4 }}>{x.romaji}</Text>
            </Pressable>
          ))}
        </View>
      </SessionTemplate>
    );
  }

  // ----- 2. latihan -----
  if (phase === 'latihan') {
    const item = quiz[qi];
    const answered = picked !== null;
    const last = qi + 1 >= quiz.length;
    const next = async () => {
      if (!last) {
        setQi(qi + 1);
        setPicked(null);
        return;
      }
      if (await complete('exercise')) setPhase('selesai');
    };
    return (
      <SessionTemplate
        title={`Latihan · ${meeting.title}`}
        onClose={close}
        progress={qi / quiz.length}
        right={
          <View style={styles.badge}>
            <Text variant="small" color="#FFFFFF" style={styles.badgeText}>{qi + 1}/{quiz.length}</Text>
          </View>
        }
        footer={answered ? <Button title={last ? 'Selesai' : 'Lanjut'} loading={saving} onPress={() => void next()} /> : undefined}>
        <QuestionCard
          prompt={item.prompt}
          textJp={item.textJp}
          options={item.options}
          selected={picked}
          answerIndex={item.answerIndex}
          reveal
          bigJp={!!item.textJp}
          onSelect={(i) => {
            setPicked(i);
            if (i === item.answerIndex) setCorrect((c) => c + 1);
            if (item.speak) speakJa(item.speak);
          }}
        />
      </SessionTemplate>
    );
  }

  // ----- 3. selesai -----
  return (
    <ScreenTemplate
      footer={
        <>
          {story ? <Button title={`Baca cerita: ${story.title} ›`} onPress={() => router.replace(`/sesi/cerita/${meeting.id}`)} /> : null}
          <Button title="Kembali ke Beranda" kind={story ? 'secondary' : 'primary'} onPress={() => router.dismissTo('/')} />
        </>
      }>
      <FinishHeader
        kind="pertemuan"
        tag={meeting.title.toUpperCase()}
        title="Materi & latihan selesai!"
        sub="Progres sudah tersimpan di server."
        art={<DoneSeal />}
      />
      <DoneList
        items={[
          { title: 'Baca materi', detail: `${kana.length} huruf baru: ${kana.map((k) => k.char).join(' ')}` },
          ...(quiz.length
            ? [{ title: 'Latihan', detail: `benar ${correct} dari ${quiz.length}`, score: `${correct}/${quiz.length}`, scoreTone: scoreTone(correct, quiz.length) }]
            : []),
        ]}
      />
      {quiz.length ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <StatTile value={`${correct}/${quiz.length}`} label="soal benar" tone="green" />
        </View>
      ) : null}
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', gap: 10, paddingVertical: 40 },
  big: { alignItems: 'center', paddingVertical: 26, borderRadius: 26, gap: 4 },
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
  badge: { backgroundColor: colors.navy, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5 },
  badgeText: { fontSize: 11.5, lineHeight: 15, fontWeight: '800' },
});