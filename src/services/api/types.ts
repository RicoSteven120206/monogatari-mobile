export type LoginRequest = { email: string; password: string };
export type RegisterRequest = { name: string; email: string; password: string };

export type UserDto = {
  id: string;
  name: string;
  email: string;
};

export type AuthResponse = {
  token: string;
  user: UserDto;
};

// ---------- Profil & langganan ----------
export type ProfileDto = {
  exam: 'JFT' | 'N4';
  exam_date: string | null;        // "YYYY-MM-DD"
  daily_minutes: 10 | 15 | 20;
  help_mode: 'auto' | 1 | 2 | 3;
  started_at: string;
};

export type SubscriptionDto = {
  active: boolean;
  plan_code: string | null;        // contoh "premium_3m"
  expires_at: string | null;
};

export type MeResponse = {
  user: UserDto;
  profile: ProfileDto | null;      // null jika pengguna baru belum mengisi
  subscription: SubscriptionDto;
};

// ---------- Konten (dikelola admin) ----------
export type ContentVersionResponse = { version: number; published_at: string };

export type KanaDto = {
  id: string;
  char: string;
  romaji: string;
  meaning: string | null;
  script: 'hiragana' | 'katakana' | 'kanji';
};

export type WordDto = {
  id: string;
  kana: string;
  kanji: string | null;
  romaji: string;
  meaning_id: string;              // arti bahasa Indonesia
  part_of_speech: string;
};

export type MeetingDto = {
  id: string;
  code: string;                    // "m1", "t1", ...
  phase: 1 | 2 | 3;
  kind: 'materi' | 'tes';
  title: string;
  order: number;
  kana_ids: string[];
  word_ids: string[];
  example: { text: string; romaji: string; meaning: string } | null;
};

export type StoryTokenDto = {
  text: string;
  furigana: string | null;
  romaji: string | null;
  meaning: string | null;
  type: 'kotoba' | 'bunpo' | null;
  word_id: string | null;
  note: string | null;
};

export type StoryDto = {
  id: string;
  code: string;                    // "s1"
  title: string;
  part: number;
  unlock_after_meeting_id: string;
  highlight_meeting_id: string;
  illustration_url: string | null;
  lines: { speaker: string; meaning: string; tokens: StoryTokenDto[] }[];
};

export type QuestionDto = {
  id: string;
  section: number;
  prompt: string;
  text_jp: string | null;
  audio_text: string | null;       // dibacakan TTS
  audio_url: string | null;        // atau file audio unggahan admin
  options: string[];
  answer_index: number;
  explanation: string | null;
};

export type QuestionSetDto = {
  id: string;
  exam: 'JFT' | 'N4';
  title: string;
  minutes: number;
  sections: string[];
  questions: QuestionDto[];
};

export type ContentBundleDto = {
  version: number;
  kana: KanaDto[];
  words: WordDto[];
  meetings: MeetingDto[];
  stories: StoryDto[];
  question_sets: QuestionSetDto[];
};

// ---------- Sinkronisasi progres ----------
export type CardDto = {
  card_id: string;                 // "kana:<id>" atau "word:<id>"
  state: number;                   // 0 New, 1 Learning, 2 Review, 3 Relearning
  due: string;
  stability: number;
  difficulty: number;
  scheduled_days: number;
  learning_steps: number;
  reps: number;
  lapses: number;
  last_review: string | null;
  last_rating?: number | null;     // 1 Lupa, 2 Sulit, 3 Bisa, 4 Mudah (v3)
};

export type SyncEventType = 'review' | 'meeting' | 'story' | 'attempt' | 'profile' | 'activity';

export type SyncEventDto = {
  event_id: string;                // unik, dibuat di HP → server menolak duplikat
  type: SyncEventType;
  occurred_at: string;
  payload: Record<string, unknown>;
};

export type SyncRequest = { device_id: string; events: SyncEventDto[] };

export type SyncResponse = {
  accepted: string[];              // event_id yang sudah tersimpan (termasuk duplikat lama)
  server_time: string;
};

/** Semua progres pengguna, dipakai saat login di HP baru. */
export type ProgressResponse = {
  cards: CardDto[];
  meetings_done: { meeting_id: string; done_on: string }[];
  stories_done: { story_id: string; done_on: string }[];
};

// ---------- Pembayaran (sandbox) ----------
export type PlanDto = {
  code: string;                    // "premium_1m", "premium_3m"
  title: string;
  price: number;                   // rupiah
  months: number;
};

export type CheckoutRequest = { plan_code: string; return_url: string };
export type CheckoutResponse = { payment_id: string; redirect_url: string };

export type PaymentStatusDto = {
  payment_id: string;
  status: 'pending' | 'paid' | 'failed' | 'expired';
};

// ---------- Error ----------
export type ErrorBodyDto = {
  message?: string;
  errors?: Record<string, string[]>;
};