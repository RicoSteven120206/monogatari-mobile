// PANGGILAN SERVER UNTUK OPSI B (server menjadi penentu).
// Setiap fungsi mengembalikan JSON server apa adanya (tipe di backendTypes.ts).
// Untuk diubah ke model aplikasi, pakai serverMappers.ts.

import type {
    BeCard,
    BeCardCreate,
    BeKana,
    BeKanji,
    BeMeetingDetail,
    BeMeetingSummary,
    BeProfile,
    BeProfileUpdate,
    BeProgress,
    BeQuestionSet,
    BeStep,
    BeStory,
    BeStorySummary,
    BeWord,
} from '../api/backendTypes';
import { BACKEND_FEATURES, V1 } from '../api/backendV1';
import { apiRequest } from '../api/client';
import { errorOf } from '../api/errors';

export const serverApi = {
  // ----- profil -----
  updateProfile: (body: BeProfileUpdate) => apiRequest<BeProfile>(V1.profile, { method: 'PATCH', body }),

  // ----- pertemuan (server menentukan urutan & kunci) -----
  /** Pertemuan berikutnya yang boleh dikerjakan. null = semua selesai / belum ada. */
  nextMeeting: async (): Promise<BeMeetingSummary | null> => {
    const res = await apiRequest<BeMeetingSummary | null>(V1.meetingNext);
    return res && typeof res === 'object' && 'id' in res ? res : null;
  },

  meeting: (id: string) => apiRequest<BeMeetingDetail>(V1.meeting(id), { timeoutMs: 30_000 }),

  /** Catat mulai pertemuan (dipanggil saat layar materi dibuka). */
  startMeeting: (id: string) => apiRequest<BeProgress>(V1.meetingProgress(id), { method: 'POST' }),

  /** Tandai satu langkah selesai: learn (baca materi) · story (cerita) · exercise (latihan). */
  completeStep: (id: string, step: BeStep) =>
    apiRequest<BeProgress>(V1.meetingCompleteStep(id), { method: 'PATCH', body: { step } }),

  // ----- konten -----
  kanaGroup: (key: string) => apiRequest<BeKana[]>(V1.kanaGroup(key)),
  kanji: (char: string) => apiRequest<BeKanji>(V1.kanji(char)),
  word: (id: string) => apiRequest<BeWord>(V1.word(id)),
  story: (id: string) => apiRequest<BeStory>(V1.story(id)),
  storySimpler: (id: string) => apiRequest<BeStorySummary | BeStory>(V1.storySimpler(id)),
  questionSet: (id: string) => apiRequest<BeQuestionSet>(V1.questionSet(id)),

  // ----- flashcard -----
  dueCards: async (): Promise<BeCard[]> => {
    const res = await apiRequest<BeCard[] | { items?: BeCard[] }>(V1.flashcardsDue);
    return Array.isArray(res) ? res : res?.items ?? [];
  },

  createCard: (body: BeCardCreate) => apiRequest<BeCard>(V1.flashcards, { method: 'POST', body }),

  /** Kirim nilai kartu (1 Lupa · 2 Sulit · 3 Bisa · 4 Mudah). Endpoint BELUM ada di backend tim. */
  reviewCard: (id: string, rating: 1 | 2 | 3 | 4) =>
    BACKEND_FEATURES.flashcardReview
      ? apiRequest<BeCard>(`/v1/flashcards/${encodeURIComponent(id)}/review`, { method: 'POST', body: { rating } })
      : Promise.reject(errorOf('unsupported', 'Server belum bisa menerima nilai kartu.')),
};