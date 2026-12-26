// DATA PERTEMUAN DARI SERVER (opsi B).
// useNextMeeting()      → GET /meetings/next, sudah diterjemahkan (NextMeetingInfo | null)
// useMeetingDetail(id)  → GET /meetings/{id}, sudah diterjemahkan (ServerMeeting): huruf, latihan, cerita, progres
// useDueCount()         → jumlah kartu jatuh tempo (GET /flashcards/due)
// Semua hook hanya memanggil server jika `enabled` (biasanya = useServerMode()).

import { useContent } from '@/hooks/useContent';
import { serverApi } from '@/services/server/serverApi';
import { meetingFromBe, nextMeetingFromBe, type NextMeetingInfo, type ServerMeeting } from '@/services/server/serverMappers';
import { useServerQuery, type ServerQuery } from './useServer';

export function useNextMeeting(enabled = true): ServerQuery<NextMeetingInfo | null> {
  return useServerQuery(async () => nextMeetingFromBe(await serverApi.nextMeeting()), [], { enabled });
}

export function useMeetingDetail(id: string | undefined, enabled = true): ServerQuery<ServerMeeting> {
  const { content } = useContent();
  return useServerQuery(async () => meetingFromBe(await serverApi.meeting(id ?? ''), content), [id], { enabled: enabled && !!id });
}

export function useDueCount(enabled = true): ServerQuery<number> {
  return useServerQuery(async () => (await serverApi.dueCards()).length, [], { enabled });
}