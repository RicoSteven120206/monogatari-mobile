// PENERJEMAH JSON BACKEND TIM → MODEL APLIKASI.
// Layar aplikasi memakai tipe di src/types/content.ts (Kana, Word, Story, ...) dan
// QuizQuestion / CardFace. File ini mengubah JSON server (backendTypes.ts) ke tipe-tipe itu,
// sehingga layar yang sudah ada bisa menampilkan data dari server tanpa ditulis ulang.
// Semua fungsi di sini murni (tidak memanggil server) dan aman terhadap field kosong.

import type { CardFace } from '@/lib/cards';
import type { QuizQuestion } from '@/lib/quiz';
import type { HelpLevel, Profile } from '@/store/types';
import type { AppContent, ExamType, Kana, Meeting, Script, Story, StoryLine, StoryToken, Word } from '@/types/content';
import type {
    BeCard,
    BeExam,
    BeKana,
    BeMeetingDetail,
    BeMeetingSummary,
    BeProfile,
    BeProfileUpdate,
    BeProgress,
    BeQuestion,
    BeQuestionSet,
    BeStory,
    BeToken,
    BeWord,
} from '../api/backendTypes';

const JP_RE = /[\u3040-\u30ff\u3400-\u9fff]/;
const hasJp = (s: string | null | undefined) => !!s && JP_RE.test(s);
const clean = (s: string | null | undefined) => (s && s.trim() ? s.trim() : undefined);

// ---------- profil ----------
/** Nilai "exam" di server. Pastikan sama dengan enum backend (Swagger: "JFT-Basic"). */
export const BE_EXAM: Record<ExamType, BeExam> = { JFT: 'JFT-Basic', N4: 'JLPT-N4' };

export function examFromBe(exam: string | null | undefined): ExamType {
  return exam && /n4/i.test(exam) ? 'N4' : 'JFT';
}

/** "06.00" (aplikasi) ↔ "06:00" (server) */
const timeToBe = (t: string | null) => (t ? t.replace('.', ':') : null);
const timeFromBe = (t: string | null | undefined) => (t ? t.replace(':', '.').slice(0, 5) : null);

/** Isian onboarding opsional. Ada di Profile versi baru (v4.6+), mungkin belum ada di versi lama,
 *  jadi dibaca secara opsional supaya file ini cocok untuk kedua versi. */
type ProfileExtra = { studyDays?: string[]; studyTime?: string | null; sources?: string[] };

/** Profil aplikasi → body PATCH /users/profile */
export function profileToBe(p: Profile): BeProfileUpdate {
  const x = p as Profile & ProfileExtra;
  const body: BeProfileUpdate = {
    exam: BE_EXAM[p.exam],
    examDate: p.examDate,
    helpStage: p.helpMode === 'auto' ? null : p.helpMode,
  };
  if (Array.isArray(x.studyDays)) body.studyDays = x.studyDays;
  if (x.studyTime !== undefined) body.remindAt = timeToBe(x.studyTime);
  if (Array.isArray(x.sources)) body.heardFrom = x.sources;
  return body;
}

export type ProfileFromServer = {
  exam: ExamType;
  examDate: string | null;
  helpMode: 'auto' | HelpLevel;
  studyDays: string[];
  studyTime: string | null;
  sources: string[];
};

/** Respons profil server → nilai profil untuk aplikasi */
export function profileFromBe(b: BeProfile): ProfileFromServer {
  const help = b.helpStage === 1 || b.helpStage === 2 || b.helpStage === 3 ? (b.helpStage as HelpLevel) : 'auto';
  return {
    exam: examFromBe(b.exam),
    examDate: b.examDate ?? null,
    helpMode: help,
    studyDays: Array.isArray(b.studyDays) ? b.studyDays : [],
    studyTime: timeFromBe(b.remindAt),
    sources: Array.isArray(b.heardFrom) ? b.heardFrom : [],
  };
}

// ---------- kana & kata ----------
/** Kana server → Kana aplikasi. Jika huruf sama ada di konten bawaan, id bawaan dipakai lagi
 *  (supaya grid Huruf & kartu lama tetap tersambung). */
export function kanaFromBe(k: BeKana, script: string, content?: AppContent): Kana {
  const s: Script = script === 'katakana' ? 'katakana' : script === 'kanji' ? 'kanji' : 'hiragana';
  const existing = content ? Object.values(content.kana).find((x) => x.char === k.char && x.script === s) : undefined;
  return {
    id: existing?.id ?? `be-${s[0]}-${k.char}`,
    char: k.char,
    romaji: k.romaji,
    meaning: clean(k.exampleGloss) && s === 'kanji' ? clean(k.exampleGloss) : existing?.meaning,
    script: s,
  };
}

export function wordFromBe(w: BeWord): Word {
  const reading = clean(w.reading);
  const hasKanji = !!reading && reading !== w.text;
  return {
    id: w.id,
    kana: hasKanji ? reading! : w.text,
    kanji: hasKanji ? w.text : undefined,
    romaji: w.romaji ?? '',
    meaning: w.meaning ?? '',
    partOfSpeech: w.pos ?? '',
  };
}

// ---------- cerita ----------
/** category "k" = kotoba (kuning). Kategori tata bahasa (g/b/grammar) = bunpo (biru). */
function tokenType(w: BeWord | null): StoryToken['type'] {
  if (!w) return undefined;
  return /^(g|b|gram|bunpo)/i.test(w.category ?? '') ? 'bunpo' : 'kotoba';
}

function tokenFromBe(t: BeToken): StoryToken {
  const furi = clean(t.furigana);
  return {
    text: t.surface,
    furigana: furi && furi !== t.surface ? furi : undefined,
    romaji: clean(t.romaji),
    meaning: clean(t.word?.meaning),
    type: tokenType(t.word),
    wordId: t.word?.id,
    note: clean(t.word?.usageNote) ?? clean(t.word?.extraNote),
  };
}

/** Cerita server (adegan → baris) → Story aplikasi (baris berurutan). */
export function storyFromBe(s: BeStory, meetingId: string): { story: Story; words: Word[] } {
  const lines: StoryLine[] = [];
  const words = new Map<string, Word>();
  for (const scene of s.scenes ?? []) {
    for (const l of scene.lines ?? []) {
      for (const t of l.tokens ?? []) if (t.word) words.set(t.word.id, wordFromBe(t.word));
      lines.push({ speaker: l.speaker, meaning: l.translation ?? '', tokens: (l.tokens ?? []).map(tokenFromBe) });
    }
  }
  const image = clean(s.image);
  return {
    story: {
      id: s.id,
      code: clean(s.series) ?? `s-${s.id}`,
      title: s.title,
      part: s.partNo || 1,
      unlockAfterMeetingId: meetingId,
      highlightMeetingId: meetingId,
      illustrationUrl: image && /^https?:\/\//.test(image) ? image : undefined,
      lines,
    },
    words: [...words.values()],
  };
}

// ---------- soal ----------
/** "options" di Swagger berupa string. Diterima: array, JSON array, atau dipisah | ; baris baru / koma. */
export function parseOptions(o: string | string[] | null | undefined): string[] {
  if (Array.isArray(o)) return o.map(String).map((x) => x.trim()).filter(Boolean);
  if (!o) return [];
  const s = o.trim();
  if (s.startsWith('[')) {
    try {
      const arr = JSON.parse(s);
      if (Array.isArray(arr)) return arr.map(String).map((x) => x.trim()).filter(Boolean);
    } catch {
      // bukan JSON, lanjut dipecah
    }
  }
  const sep = ['\n', '|', ';', ','].find((c) => s.includes(c));
  return (sep ? s.split(sep) : [s]).map((x) => x.trim()).filter(Boolean);
}

/** Indeks jawaban benar: cocokkan teks; atau angka (0/1-based); atau huruf A–D. -1 jika tidak ketemu. */
export function answerIndexOf(options: string[], answer: string | null | undefined): number {
  if (answer == null) return -1;
  const a = String(answer).trim();
  const exact = options.findIndex((o) => o === a);
  if (exact >= 0) return exact;
  const loose = options.findIndex((o) => o.toLowerCase() === a.toLowerCase());
  if (loose >= 0) return loose;
  if (/^\d+$/.test(a)) {
    const n = Number(a);
    if (n < options.length) return n;
    if (n - 1 < options.length && n >= 1) return n - 1;
  }
  if (/^[A-Da-d]$/.test(a)) {
    const n = a.toUpperCase().charCodeAt(0) - 65;
    if (n < options.length) return n;
  }
  return -1;
}

export function questionFromBe(q: BeQuestion): QuizQuestion | null {
  const options = parseOptions(q.options);
  const answerIndex = answerIndexOf(options, q.answer);
  if (options.length < 2 || answerIndex < 0) return null;
  // Teks Jepang yang ditampilkan besar: prompt jika berisi huruf Jepang, atau label.
  const jpInPrompt = hasJp(q.prompt);
  const textJp = jpInPrompt ? q.prompt : hasJp(q.label) ? q.label! : '';
  const prompt = jpInPrompt ? clean(q.label) ?? 'Pilih jawaban yang benar' : clean(q.prompt) ?? clean(q.label) ?? 'Pilih jawaban yang benar';
  const answerText = options[answerIndex];
  return { prompt, textJp, options, answerIndex, speak: textJp || (hasJp(answerText) ? answerText : '') };
}

export function quizFromBe(set: BeQuestionSet | null | undefined): QuizQuestion[] {
  return (set?.questions ?? []).map(questionFromBe).filter((q): q is QuizQuestion => q !== null);
}

// ---------- pertemuan ----------
/** Pertemuan dianggap selesai jika langkah belajar DAN latihan sudah selesai. */
export function isProgressDone(p: BeProgress | null | undefined): boolean {
  return !!p?.learnDoneAt && !!p?.exerciseDoneAt;
}

const clampPhase = (n: number | undefined): 1 | 2 | 3 => (n === 2 ? 2 : n === 3 ? 3 : 1);

export type ServerMeeting = {
  meeting: Meeting;
  kana: Kana[];
  words: Word[];
  story: Story | null;
  quiz: QuizQuestion[];
  /** contoh kata per huruf (dari kana-group) untuk layar materi */
  tips: Record<string, { tip?: string; exampleWord?: string; exampleGloss?: string }>;
  progress: BeProgress | null;
  isPremium: boolean;
};

/** GET /meetings/{id} → semua yang dibutuhkan layar Materi, Latihan, dan Cerita. */
export function meetingFromBe(d: BeMeetingDetail, content?: AppContent, order = 0): ServerMeeting {
  const m = d.meeting;
  const group = m.learningContent?.group ?? null;
  const kana = (group?.kana ?? []).map((k) => kanaFromBe(k, group?.script ?? 'hiragana', content));
  const tips: ServerMeeting['tips'] = {};
  for (const k of group?.kana ?? []) {
    tips[k.char] = { tip: clean(k.tip), exampleWord: clean(k.exampleWord), exampleGloss: clean(k.exampleGloss) };
  }
  const storyPart = m.story ? storyFromBe(m.story, m.id) : null;
  const words = new Map<string, Word>();
  for (const w of storyPart?.words ?? []) words.set(w.id, w);
  const quizWordIds = (m.exercise?.questions ?? []).map((q) => q.wordId).filter((x): x is string => !!x);
  const firstExample = (group?.kana ?? []).find((k) => clean(k.exampleWord));

  const meeting: Meeting = {
    id: m.id,
    code: `F${m.phase?.id ?? 1}`,
    phase: clampPhase(m.phase?.id),
    kind: 'materi',
    title: m.title,
    order,
    kanaIds: kana.map((k) => k.id),
    wordIds: [...new Set([...quizWordIds, ...words.keys()])],
    example: firstExample
      ? { text: firstExample.exampleWord!, romaji: '', meaning: clean(firstExample.exampleGloss) ?? '' }
      : undefined,
  };

  return {
    meeting,
    kana,
    words: [...words.values()],
    story: storyPart?.story ?? null,
    quiz: quizFromBe(m.exercise),
    tips,
    progress: d.progress ?? null,
    isPremium: !!m.exercise?.isPremium,
  };
}

export type NextMeetingInfo = {
  id: string;
  title: string;
  subtitle: string;
  phaseName: string;
  newChars: string;
  storyTitle: string | null;
};

/** GET /meetings/next → kartu "Sesi hari ini" di Beranda. null = tidak ada pertemuan berikutnya. */
export function nextMeetingFromBe(n: BeMeetingSummary | null | undefined): NextMeetingInfo | null {
  if (!n || !n.id) return null;
  return {
    id: n.id,
    title: n.title,
    subtitle: clean(n.subtitle) ?? '',
    phaseName: clean(n.phase?.name) ?? `Fase ${n.phase?.id ?? 1}`,
    newChars: n.newChars ?? '',
    storyTitle: n.story?.title ?? null,
  };
}

// ---------- flashcard ----------
export const serverCardId = (id: string) => `srv:${id}`;

/** Kartu server → wajah kartu untuk komponen FlashCard. */
export function cardFaceFromBe(c: BeCard): CardFace {
  const back = c.back ?? '';
  // "back" bisa berisi "romaji · arti" atau hanya arti
  const [first, ...rest] = back.split(/\s[·|-]\s/);
  const romaji = rest.length > 0 && /^[a-z\s'.-]+$/i.test(first) ? first : '';
  const meaning = rest.length > 0 && romaji ? rest.join(' · ') : back;
  return {
    id: serverCardId(c.id),
    front: c.front,
    romaji,
    meaning,
    kind: c.kind === 'kana' ? 'huruf' : c.kind === 'kanji' ? 'kanji' : 'kata',
  };
}