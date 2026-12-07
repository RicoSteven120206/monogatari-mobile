import { FC_MAX_COMEBACK, FC_MIN } from '@/lib/flashQueue';
import type { NextStep } from '@/store/selectors';
import { Button, Surface, Text } from '../atoms';

export type NextStepCardProps = {
  step: NextStep;
  onStart: () => void;
};

function describeFlashcard(step: Extract<NextStep, { kind: 'flashcard' }>): { label: string; title: string; sub: string } {
  const { plan, minutes } = step;
  const n = plan.sessionIds.length;
  const due = plan.dueIds.length;
  const earlyN = plan.earlyIds.length;

  if (plan.mode === 'comeback') {
    if (due > FC_MAX_COMEBACK) {
      return {
        label: 'Flashcard hari ini',
        title: 'Selamat datang kembali! 👋',
        sub: `Ada ${due} kartu tertunda. Hari ini cukup ${n} kartu, mulai dari yang paling rawan lupa. Sisanya dicicil.`,
      };
    }
    return {
      label: 'Flashcard hari ini',
      title: 'Yuk lanjut lagi 👋',
      sub: `Flashcard kemarin terlewat. ${due} kartu tertunda diulang hari ini${earlyN ? ` + ${earlyN} ulang lebih awal (minimal ${FC_MIN})` : ''}.`,
    };
  }

  return {
    label: 'Flashcard hari ini',
    title: `${n} kartu hari ini`,
    sub: earlyN
      ? `${due} jatuh tempo + ${earlyN} ulang lebih awal (minimal ${FC_MIN}) · ± ${minutes} menit`
      : `± ${minutes} menit · materi kemarin dan sebelumnya`,
  };
}

function describe(step: NextStep): { label: string; title: string; sub: string } {
  switch (step.kind) {
    case 'flashcard':
      return describeFlashcard(step);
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
      <Button
        title={step.kind === 'flashcard' ? 'Mulai flashcard' : 'Mulai'}
        icon="play"
        onPress={onStart}
        style={{ marginTop: 8 }}
      />
    </Surface>
  );
}