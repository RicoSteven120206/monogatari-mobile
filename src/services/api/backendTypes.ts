// BENTUK JSON BACKEND TIM (FastAPI /api/v1), disalin dari Swagger (video 17 Des 2026).
// Nama field camelCase, SAMA PERSIS dengan server. Jika backend mengubah field,
// ubah di sini lalu sesuaikan pembacanya di src/services/server/serverMappers.ts.
//
// Catatan dari Swagger:
// - id pertemuan/cerita/kata = string; id fase/adegan/baris/token/soal = number
// - "options" soal latihan berupa STRING (bukan array) → dipecah oleh serverMappers
// - field yang di Swagger tertulis {} (kanaChar/kanjiChar/wordId di kartu) bisa null

// ---------- Profil (PATCH /users/profile) ----------
export type BeExam = 'JFT-Basic' | 'JLPT-N4' | string;
export type BeDay = 'Sen' | 'Sel' | 'Rab' | 'Kam' | 'Jum' | 'Sab' | 'Min';

export type BeProfileUpdate = {
  exam?: BeExam;
  examDate?: string | null;        // "YYYY-MM-DD"
  studyDays?: BeDay[] | string[];
  remindAt?: string | null;        // "HH:MM"
  heardFrom?: string[];
  helpStage?: number | null;       // 1 | 2 | 3
};

export type BeProfile = {
  userId: string;
  exam: BeExam;
  examDate: string | null;
  studyDays: string[];
  remindAt: string | null;
  heardFrom: string[];
  helpStage: number | null;
  onboardedAt: string | null;
  introSeen: boolean;
  tutorialSeen: boolean;
  simFreeUsed: boolean;
  updatedAt: string;
};

// ---------- Konten ----------
export type BePhase = { id: number; name: string; subtitle: string };

/** GET /kana-groups/{key} → BeKana[]; juga di learningContent.group.kana */
export type BeKana = {
  char: string;
  romaji: string;
  tip: string | null;
  exampleWord: string | null;
  exampleGloss: string | null;
};

export type BeKanaGroup = {
  key: string;
  script: 'hiragana' | 'katakana' | string;
  rowChar: string;
  kana: BeKana[];
};

export type BeWordForm = { form: string; formType: string; romaji: string; note: string | null };

/** GET /words/{word_id}; juga di token cerita (token.word) */
export type BeWord = {
  id: string;
  text: string;                    // tulisan (bisa kanji)
  reading: string | null;          // bacaan kana
  romaji: string;
  category: string;                // "k" = kotoba (contoh Swagger)
  meaning: string;
  usageNote: string | null;
  extraNote: string | null;
  pos: string | null;              // kelas kata
  level: string | null;
  jmdictId: number | null;
  forms: BeWordForm[];
};

/** GET /kanji/{kanji_char} */
export type BeKanji = {
  char: string;
  meaning: string;
  story: string | null;
  exampleSentence: string | null;
  exampleTranslation: string | null;
  level: string | null;
  parts: { part: string; note: string }[];
  examples: { word: string; reading: string; romaji: string; meaning: string }[];
};

export type BeToken = {
  id: number;
  surface: string;
  furigana: string | null;
  romaji: string | null;
  word: BeWord | null;
};

export type BeLine = { id: number; speaker: string; translation: string; tokens: BeToken[] };
export type BeScene = { id: number; bg: string | null; caption: string | null; lines: BeLine[] };

/** Ringkasan cerita (di /meetings/next dan /stories/{id}/simpler) */
export type BeStorySummary = {
  id: string;
  title: string;
  tag: string | null;
  series: string | null;
  partNo: number;
  tip: string | null;
  image: string | null;
};

/** GET /stories/{id}; juga meeting.story di /meetings/{id} */
export type BeStory = BeStorySummary & { scenes: BeScene[] };

export type BeQuestion = {
  id: number;
  type: 'choice' | string;
  label: string | null;
  prompt: string;
  options: string | string[];      // Swagger: string → dipecah serverMappers
  answer: string;                  // teks pilihan benar (atau indeks)
  explanation: string | null;
  wordId: string | null;
};

/** GET /question-sets/{set_id}; juga meeting.exercise */
export type BeQuestionSet = {
  id: string;
  kind: 'latihan' | string;
  title: string;
  isPremium: boolean;
  timeLimitSec: number;
  questions: BeQuestion[];
};

export type BeLearningContent = {
  type: 'kana' | string;
  group?: BeKanaGroup | null;
};

/** Ringkasan pertemuan (GET /meetings/next) */
export type BeMeetingSummary = {
  id: string;
  phase: BePhase;
  title: string;
  subtitle: string | null;
  status: 'draft' | 'published' | string;
  learnType: string;
  newChars: string;                // huruf baru, contoh "あいうえお"
  story: BeStorySummary | null;
};

export type BeMeeting = Omit<BeMeetingSummary, 'story'> & {
  learningContent: BeLearningContent | null;
  story: BeStory | null;
  exercise: BeQuestionSet | null;
};

/** Progres satu pertemuan. Langkah: learn → story → exercise. */
export type BeProgress = {
  startedOn: string | null;        // "YYYY-MM-DD"
  learnDoneAt: string | null;
  storyDoneAt: string | null;
  exerciseDoneAt: string | null;
};

/** GET /meetings/{id} */
export type BeMeetingDetail = { meeting: BeMeeting; progress: BeProgress | null };

export type BeStep = 'learn' | 'story' | 'exercise';

// ---------- Flashcard ----------
export type BeCardKind = 'word' | 'kana' | 'kanji' | 'custom';

/** POST /flashcards/ (body) */
export type BeCardCreate = {
  source: 'meeting' | string;
  sourceMeetingId?: string | null;
  kind: BeCardKind;
  wordId?: string | null;
  kanaChar?: string | null;
  kanjiChar?: string | null;
  front?: string;
  back?: string;
};

/** Kartu (respons POST /flashcards/ dan isi GET /flashcards/due). Field FSRS dihitung server. */
export type BeCard = {
  id: string;
  cardKey: string;
  source: string;
  sourceMeetingId: string | null;
  addedAt: string;
  due: string;
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  learningSteps: number;
  reps: number;
  lapses: number;
  state: number;                   // 0 New, 1 Learning, 2 Review, 3 Relearning
  lastReview: string | null;
  updatedAt: string;
  deletedAt: string | null;
  kind: BeCardKind;
  wordId: string | null;
  kanaChar: string | null;
  kanjiChar: string | null;
  front: string;
  back: string;
};