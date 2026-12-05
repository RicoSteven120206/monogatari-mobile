import { Text } from '@/components/atoms';
import { MeetingList, type MeetingItem } from '@/components/organisms';
import { ScreenTemplate } from '@/components/templates';
import { PHASE_TITLE } from '@/data/content';
import { useContent } from '@/hooks/useContent';
import { useApp } from '@/store/AppStore';
import { MAX_NEW_PER_DAY, meetingLock, meetingMastery, meetingsDoneToday, nextMeeting } from '@/store/selectors';
import { router } from 'expo-router';
import { View } from 'react-native';

export default function BelajarScreen() {
  const { state } = useApp();
  const { content } = useContent();
  const current = nextMeeting(state, content);

  const items: Record<string, MeetingItem> = {};
  for (const m of content.meetings) {
    const done = !!state.meetingsDone[m.id];
    const lock = meetingLock(state, content, m);
    items[m.id] = {
      badge: m.kind === 'tes' ? m.code : content.kana[m.kanaIds[0]]?.char ?? m.code,
      status: done ? 'done' : lock.locked ? 'locked' : m.id === current?.id ? 'current' : 'open',
      subtitle: done ? (m.kind === 'tes' ? 'Selesai' : undefined) : lock.locked ? lock.reason : 'Siap dibuka',
      mastery: done ? meetingMastery(state, content, m.id) : undefined,
    };
  }

  return (
    <ScreenTemplate edges={['top']}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <Text variant="h1">Belajar</Text>
        <Text variant="small" tone="muted">
          Baru hari ini: {meetingsDoneToday(state)}/{MAX_NEW_PER_DAY}
        </Text>
      </View>
      <MeetingList meetings={content.meetings} items={items} phaseTitle={PHASE_TITLE} onOpen={(id) => router.push(`/materi/${id}`)} />
      <Text variant="small" tone="muted">Bar hijau = porsi kartu yang dikuasai (stability ≥ 21 hari).</Text>
    </ScreenTemplate>
  );
}