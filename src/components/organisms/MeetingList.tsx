import { colors } from '@/theme/index';
import type { Meeting } from '@/types/content';
import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';
import { ProgressBar, Text } from '../atoms';
import { ListRow, type ListRowStatus } from '../molecules';

export type MeetingItem = {
  status: ListRowStatus;
  badge: string;          // huruf pertama atau kode tes
  subtitle?: string;
  mastery?: number;       // 0..1, tampil jika status 'done'
};

export type MeetingListProps = {
  meetings: Meeting[];
  items: Record<string, MeetingItem>;
  phaseTitle: Record<number, string>;
  onOpen: (meetingId: string) => void;
};

export function MeetingList({ meetings, items, phaseTitle, onOpen }: MeetingListProps) {
  return (
    <View style={styles.wrap}>
      {meetings.map((m, i) => {
        const it = items[m.id] ?? { status: 'locked' as const, badge: m.code };
        const showPhase = i === 0 || meetings[i - 1].phase !== m.phase;
        return (
          <Fragment key={m.id}>
            {showPhase ? (
              <Text variant="label" style={styles.phase}>
                Fase {m.phase} · {phaseTitle[m.phase] ?? ''}
              </Text>
            ) : null}
            <ListRow
              badge={it.badge}
              title={`${m.code} · ${m.title}`}
              subtitle={it.subtitle}
              status={it.status}
              onPress={() => onOpen(m.id)}>
              {it.status === 'done' && m.kind === 'materi' && it.mastery !== undefined ? (
                <View style={styles.mastery}>
                  <ProgressBar value={it.mastery} height={6} color={colors.green} />
                  <Text variant="small" tone="muted">{Math.round(it.mastery * 100)}% dikuasai</Text>
                </View>
              ) : null}
            </ListRow>
          </Fragment>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  phase: { marginTop: 8 },
  mastery: { gap: 2, marginTop: 2 },
});