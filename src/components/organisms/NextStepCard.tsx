import type { NextStep } from '@/store/selectors';
import { Button, Surface, Text } from '../atoms';

export type NextStepCardProps = {
  step: NextStep;
  onStart: () => void;
};

function describe(step: NextStep): { label: string; title: string; sub: string } {
  switch (step.kind) {
    case 'flashcard':
      return {
        label: 'Langkah berikutnya',
        title: 'Flashcard hari ini',
        sub: `${step.due} kartu jatuh tempo · ± ${Math.max(1, Math.round(step.due / 4))} menit`,
      };
    case 'meeting':
      return {
        label: 'Pertemuan baru',
        title: `${step.meeting.code} · ${step.meeting.title}`,
        sub: step.meeting.kind === 'tes' ? 'Mini tes' : 'Materi → latihan',
      };
    case 'story':
      return {
        label: 'Cerita',
        title: `${step.story.title} · Part ${step.story.part}`,
        sub: 'Baca cerita dari huruf yang sudah kamu pelajari',
      };
    case 'done':
      return {
        label: 'Hari ini',
        title: 'Semua tugas hari ini selesai ✓',
        sub: step.lockedMeeting
          ? `${step.lockedMeeting.code} · ${step.lockedMeeting.title}: ${step.reason ?? 'belum terbuka'}.`
          : 'Kembali besok untuk mengulang kartu.',
      };
  }
}

export function NextStepCard({ step, onStart }: NextStepCardProps) {
  const d = describe(step);
  if (step.kind === 'done') {
    return (
      <Surface tone="success" gap={4}>
        <Text variant="h3" tone="green">{d.title}</Text>
        <Text variant="small" tone="muted">{d.sub}</Text>
      </Surface>
    );
  }
  return (
    <Surface tone="highlight" gap={4}>
      <Text variant="label" tone="red">{d.label}</Text>
      <Text variant="h2">{d.title}</Text>
      <Text variant="small" tone="muted">{d.sub}</Text>
      <Button title="Mulai" icon="play" onPress={onStart} style={{ marginTop: 8 }} />
    </Surface>
  );
}