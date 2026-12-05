import { Button, Pill, Surface, Text } from '@/components/atoms';
import { ListRow } from '@/components/molecules';
import { ScreenTemplate } from '@/components/templates';
import { useContent } from '@/hooks/useContent';
import { formatDate } from '@/lib/date';
import { JFT, N4 } from '@/lib/exam';
import { useApp } from '@/store/AppStore';
import { canStartSimulation, meetingLock, questionSetsFor } from '@/store/selectors';
import { router } from 'expo-router';
import { View } from 'react-native';

export default function UjianScreen() {
  const { state, updateProfile } = useApp();
  const { content } = useContent();
  const { exam, premium } = state.profile;
  const set = questionSetsFor(content, exam)[0];
  const canStart = canStartSimulation(state);
  const tests = content.meetings.filter((m) => m.kind === 'tes');

  return (
    <ScreenTemplate edges={['top']}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text variant="h1">Ujian</Text>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {(['JFT', 'N4'] as const).map((e) => (
            <Button key={e} title={e} size="sm" fullWidth={false} kind={exam === e ? 'dark' : 'secondary'} onPress={() => updateProfile({ exam: e })} />
          ))}
        </View>
      </View>

      {set ? (
        <Surface tone="premium" gap={4}>
          <Text variant="label" tone="inverseMuted">{set.title}</Text>
          <Text variant="h3" tone="inverse">
            {set.questions.length} soal · {set.sections.length} bagian · {set.minutes} menit
          </Text>
          <Text variant="small" tone="inverseMuted">
            {exam === 'JFT' ? `Skor perkiraan ${JFT.min}–${JFT.max} · lulus A2 = ${JFT.pass}` : `Lulus ${N4.pass}/${N4.total} + batas tiap bagian`}
          </Text>
          <Button
            title={premium ? 'Mulai simulasi' : canStart ? 'Mulai (gratis 1 kali)' : 'Buka dengan Premium'}
            kind={canStart ? 'primary' : 'gold'}
            onPress={() => router.push(canStart ? '/simulasi' : '/premium')}
            style={{ marginTop: 8 }}
          />
        </Surface>
      ) : (
        <Surface tone="warning">
          <Text variant="h3">Simulasi {exam === 'N4' ? 'JLPT N4' : 'JFT-Basic'} sedang disiapkan</Text>
          <Text variant="small" tone="muted">
            {exam === 'N4'
              ? `Penilaian N4: lulus jika total ≥ ${N4.pass}/${N4.total} dan tiap bagian di atas batas minimal (${N4.sections[0].min}/${N4.sections[0].max} dan ${N4.sections[1].min}/${N4.sections[1].max}). Bank soal belum tersedia; sementara berlatih dengan simulasi JFT.`
              : 'Bank soal belum tersedia.'}
          </Text>
        </Surface>
      )}

      <Text variant="label">Mini tes</Text>
      {tests.map((t) => {
        const done = state.meetingsDone[t.id];
        const lock = meetingLock(state, content, t);
        return (
          <ListRow
            key={t.id}
            badge={t.code}
            title={t.title}
            subtitle={done ? 'Selesai' : lock.locked ? lock.reason : 'Siap'}
            status={done ? 'done' : lock.locked ? 'locked' : 'open'}
            onPress={() => router.push(`/materi/${t.id}`)}
          />
        );
      })}

      <Text variant="label">Riwayat simulasi</Text>
      {state.attempts.length === 0 ? <Text variant="small" tone="muted">Belum ada simulasi.</Text> : null}
      {state.attempts.map((a, i) => (
        <Surface key={a.id} row gap={12}>
          <View style={{ flex: 1 }}>
            <Text variant="h3">Simulasi #{state.attempts.length - i} · {a.exam}</Text>
            <Text variant="small" tone="muted">{formatDate(new Date(a.at))} · benar {a.correct}/{a.total}</Text>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 4 }}>
            <Text variant="h2">{a.score}</Text>
            <Pill text={a.passed ? 'Lulus' : 'Belum'} tone={a.passed ? 'green' : 'red'} />
          </View>
        </Surface>
      ))}
    </ScreenTemplate>
  );
}