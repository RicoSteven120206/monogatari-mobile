import { Pill, Text } from '@/components/atoms';
import { ListRow } from '@/components/molecules';
import { DailyTargetCard, NextStepCard } from '@/components/organisms';
import { ScreenTemplate } from '@/components/templates';
import { useContent } from '@/hooks/useContent';
import { sapaan } from '@/lib/date';
import { useApp } from '@/store/AppStore';
import {
    activeDaysLast7,
    availableStories,
    daysToExam,
    meetingLock,
    nextMeeting,
    nextStep,
    streak,
    todayMinutes,
} from '@/store/selectors';
import { router } from 'expo-router';
import { View } from 'react-native';

export default function BerandaScreen() {
  const { state } = useApp();
  const { content } = useContent();
  const { profile } = state;

  const step = nextStep(state, content);
  const upcoming = nextMeeting(state, content);
  const lock = upcoming ? meetingLock(state, content, upcoming) : null;
  const stories = availableStories(state, content);

  const start = () => {
    if (step.kind === 'flashcard') router.push('/flashcard');
    if (step.kind === 'meeting') router.push(`/materi/${step.meeting.id}`);
    if (step.kind === 'story') router.push(`/cerita/${step.story.id}`);
  };

  return (
    <ScreenTemplate edges={['top']}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View>
          <Text variant="small" tone="muted">{sapaan()},</Text>
          <Text variant="h2">{profile.name || 'Teman'}</Text>
        </View>
        <Pill text={`🔥 ${streak(state)} hari`} />
      </View>

      <DailyTargetCard
        minutes={todayMinutes(state)}
        target={profile.dailyMinutes}
        examLabel={profile.exam === 'JFT' ? 'JFT-Basic' : 'JLPT N4'}
        daysLeft={daysToExam(state)}
        activeDays7={activeDaysLast7(state)}
      />

      <NextStepCard step={step} onStart={start} />

      {upcoming && !(step.kind === 'meeting' && step.meeting.id === upcoming.id) ? (
        <ListRow
          badge={content.kana[upcoming.kanaIds[0]]?.char ?? upcoming.code}
          title={`${upcoming.code} · ${upcoming.title}`}
          subtitle={lock?.locked ? lock.reason : 'Siap dibuka'}
          status={lock?.locked ? 'locked' : 'open'}
          onPress={() => router.push(`/materi/${upcoming.id}`)}
        />
      ) : null}

      {stories.length > 0 ? <Text variant="label">Cerita</Text> : null}
      {stories.map((s) => (
        <ListRow
          key={s.id}
          icon="book"
          badgeTone="blue"
          title={`${s.title} · Part ${s.part}`}
          subtitle={state.storiesDone[s.id] ? 'Sudah dibaca · baca lagi' : 'Belum dibaca'}
          status={state.storiesDone[s.id] ? 'done' : 'open'}
          onPress={() => router.push(`/cerita/${s.id}`)}
        />
      ))}
    </ScreenTemplate>
  );
}