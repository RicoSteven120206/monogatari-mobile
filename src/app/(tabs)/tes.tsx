import { Pill, Surface, Text } from '@/components/atoms';
import { ListRow } from '@/components/molecules';
import { ScreenTemplate } from '@/components/templates';
import { PHASE_TITLE } from '@/data/content';
import { useContent } from '@/hooks/useContent';
import { useToast } from '@/hooks/useToast';
import { formatDate } from '@/lib/date';
import { JFT, N4 } from '@/lib/exam';
import { useApp } from '@/store/AppStore';
import { canStartSimulation, questionSetsFor } from '@/store/selectors';
import { colors, fonts, radius, shadow, space } from '@/theme/index';
import type { AppContent, Meeting } from '@/types/content';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

const EXAM_NAME = { JFT: 'JFT-Basic', N4: 'JLPT N4' } as const;

/** Jumlah soal mini tes = huruf di fase itu, maksimal 10 (sama dengan buildQuiz). */
function miniTestCount(content: AppContent, t: Meeting): number {
  const n = content.meetings
    .filter((m) => m.phase === t.phase && m.kind === 'materi')
    .flatMap((m) => m.kanaIds)
    .filter((id) => content.kana[id]).length;
  return Math.min(10, n);
}

export default function TesScreen() {
  const { state } = useApp();
  const { content } = useContent();
  const toast = useToast();
  const { exam, premium } = state.profile;
  const set = questionSetsFor(content, exam)[0];
  const canStart = canStartSimulation(state);
  const last = state.attempts.find((a) => a.exam === exam);
  const tests = content.meetings.filter((m) => m.kind === 'tes');
  const name = EXAM_NAME[exam];

  const simSub = !set
    ? 'Bank soal sedang disiapkan'
    : premium
      ? 'Premium · tanpa batas'
      : canStart
        ? `Gratis 1 kali · ${set.questions.length} soal · ${set.minutes} menit`
        : 'Jatah gratis sudah dipakai · buka dengan Premium';

  return (
    <ScreenTemplate edges={['top']} gap={space.md}>
      <View style={{ gap: 4 }}>
        <Text variant="h1" accessibilityRole="header">Tes</Text>
        <Text tone="muted">Cek kesiapanmu. Tes selalu tanpa romaji dan arti.</Text>
      </View>

      <ListRow
        badge="模"
        badgeTone="red"
        status="current"
        title={`Simulasi ${name}`}
        subtitle={simSub}
        right={<Pill text={premium ? 'Premium' : 'Gratis 1×'} tone={premium ? 'blue' : 'neutral'} />}
        onPress={() => {
          if (!set) return toast(`Simulasi ${name} sedang disiapkan. Sementara berlatih dengan JFT-Basic.`);
          router.push(canStart ? '/simulasi' : '/premium');
        }}
      />

      {!set && exam === 'N4' ? (
        <Surface tone="warning">
          <Text variant="small">
            Penilaian N4: lulus jika total ≥ {N4.pass}/{N4.total} dan tiap bagian di atas batas minimal ({N4.sections[0].min}/{N4.sections[0].max} dan {N4.sections[1].min}/{N4.sections[1].max}). Bank soal belum tersedia.
          </Text>
        </Surface>
      ) : null}

      {last ? (
        <Surface tone="paper" gap={2}>
          <Text variant="bodyBold">
            Simulasi terakhir: {last.score}/{exam === 'JFT' ? JFT.max : N4.total}
          </Text>
          <Text variant="small" tone="muted">
            {exam === 'N4' ? (last.passed ? 'Lulus' : 'Belum lulus') : `Perkiraan level ${last.level}`} · {formatDate(new Date(last.at))} · benar {last.correct}/{last.total}
          </Text>
        </Surface>
      ) : null}

      <View style={styles.note}>
        <Text variant="small" tone="faint" align="center">Simulasi mengikuti target ujianmu ({name}). </Text>
        <Pressable onPress={() => router.push('/pengaturan')} accessibilityRole="link" hitSlop={8}>
          <Text variant="small" tone="blue" style={{ fontFamily: fonts.bold }}>Ganti</Text>
        </Pressable>
      </View>

      <Text variant="label" style={styles.ch}>MINI TES PER FASE</Text>
      {tests.map((t) => {
        const idx = content.meetings.findIndex((m) => m.id === t.id);
        const prev = idx > 0 ? content.meetings[idx - 1] : undefined;
        const done = !!state.meetingsDone[t.id];
        const open = done || !prev || !!state.meetingsDone[prev.id];
        return (
          <ListRow
            key={t.id}
            badge="試"
            badgeTone="muted"
            title={`Mini tes Fase ${t.phase} · ${PHASE_TITLE[t.phase] ?? ''}`}
            subtitle={`${miniTestCount(content, t)} soal${done ? ' · selesai' : ''}`}
            status={done ? 'done' : open ? 'open' : 'locked'}
            right={done ? <Pill text="✓ Selesai" tone="green" /> : undefined}
            onPress={open ? () => router.push(`/materi/${t.id}`) : () => toast(`Terbuka setelah ${prev?.title ?? 'pertemuan sebelumnya'} selesai.`)}
          />
        );
      })}

      {!premium ? (
        <Pressable
          onPress={() => router.push('/premium')}
          accessibilityRole="button"
          accessibilityLabel="Monogatari Premium"
          style={({ pressed }) => [styles.promo, pressed && { transform: [{ scale: 0.985 }] }]}>
          <View style={{ flex: 1, gap: 3 }}>
            <Text variant="bodyBold" style={{ fontSize: 16 }}>✨ Monogatari Premium</Text>
            <Text variant="small" tone="muted">Simulasi tanpa batas, pembahasan, analisis, dan rencana sampai hari ujian</Text>
          </View>
          <Text variant="h3" tone="faint">›</Text>
        </Pressable>
      ) : null}

      {state.attempts.length > 1 ? (
        <>
          <Text variant="label" style={styles.ch}>RIWAYAT SIMULASI</Text>
          {state.attempts.map((a, i) => (
            <Surface key={a.id} row gap={12}>
              <View style={{ flex: 1 }}>
                <Text variant="bodyBold">Simulasi #{state.attempts.length - i} · {EXAM_NAME[a.exam]}</Text>
                <Text variant="small" tone="muted">{formatDate(new Date(a.at))} · benar {a.correct}/{a.total}</Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                <Text variant="h2">{a.score}</Text>
                <Pill text={a.passed ? 'Lulus' : 'Belum'} tone={a.passed ? 'green' : 'red'} />
              </View>
            </Surface>
          ))}
        </>
      ) : null}
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  ch: { marginTop: 6 },
  note: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap' },
  promo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.promo,
    borderRadius: radius.lg,
    padding: 16,
    marginTop: 4,
    ...shadow.sh1,
  },
});