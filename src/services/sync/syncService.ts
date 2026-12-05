import { ENV } from '@/config/env';
import { uuid } from '@/lib/id';
import type { OutboxEvent, OutboxEventType, SyncedProgress } from '@/types/progress';
import { api } from '../api/endpoints';
import { ApiError, errorOf } from '../api/errors';
import { eventToDto, progressFromDto } from './progressMapper';

/** Buat satu event baru untuk outbox. */
export function createEvent(type: OutboxEventType, payload: Record<string, unknown>, at: Date = new Date()): OutboxEvent {
  return { eventId: uuid(), type, occurredAt: at.toISOString(), payload };
}

/** Hapus event yang sudah diterima server dari outbox. */
export function removeAccepted(outbox: OutboxEvent[], accepted: Iterable<string>): OutboxEvent[] {
  const done = new Set(accepted);
  if (done.size === 0) return outbox;
  return outbox.filter((e) => !done.has(e.eventId));
}

export type PushResult = {
  accepted: string[];     // event_id yang sudah tersimpan di server
  error: ApiError | null; // diisi jika berhenti karena error (sebagian bisa sudah terkirim)
};

let inFlight: Promise<PushResult> | null = null;

/**
 * Kirim outbox ke server per batch (ENV.syncBatchSize).
 * Hanya satu proses kirim berjalan pada satu waktu; panggilan kedua
 * menunggu hasil yang sama. Fungsi ini tidak melempar error.
 */
export function pushOutbox(outbox: OutboxEvent[], deviceId: string): Promise<PushResult> {
  if (inFlight) return inFlight;
  inFlight = (async (): Promise<PushResult> => {
    const accepted: string[] = [];
    if (outbox.length === 0) return { accepted, error: null };
    if (ENV.offlineOnly) return { accepted, error: errorOf('offline') };

    for (let i = 0; i < outbox.length; i += ENV.syncBatchSize) {
      const batch = outbox.slice(i, i + ENV.syncBatchSize);
      try {
        const res = await api.sync({ device_id: deviceId, events: batch.map(eventToDto) });
        accepted.push(...res.accepted);
      } catch (e) {
        return { accepted, error: e instanceof ApiError ? e : errorOf('unknown') };
      }
    }
    return { accepted, error: null };
  })().finally(() => {
    inFlight = null;
  });
  return inFlight;
}

/** Ambil semua progres pengguna dari server (dipakai setelah login). */
export async function pullProgress(): Promise<SyncedProgress> {
  const res = await api.progress();
  return progressFromDto(res);
}