// FLASHCARD INTERAKTIF (v7) — kartu flashcard diubah menjadi soal pilihan ganda (fungsi murni).
//
// Sumber soal = kartu dari pertemuan & latihan sebelumnya. Urutan kartu tetap dari flashQueue.ts
// (salah → sulit → bisa / baru → mudah, maks. 20 per hari). Kartu itu lalu dijadikan soal:
//   huruf  → "Pilih cara baca yang benar" (pilihan romaji dari huruf sejenis)
//   kanji  → bergantian: arti / cara baca
//   kata   → bergantian: arti (lihat kata) · kata (lihat arti, pilih kata Jepang) · dengar (audio → arti)
//
// Penilaian FSRS dihitung otomatis dari jawaban + lama menjawab (tidak perlu tombol Lupa/Bisa):
//   salah                → Lupa  (Again)  · diulang lagi di akhir sesi & besok
//   benar, > 9 detik     → Sulit (Hard)
//   benar, 3–9 detik     → Bisa  (Good)
//   benar, < 3 detik     → Mudah (Easy)
//
// practiceCardId(): menghubungkan soal latihan pertemuan ke id kartunya, supaya soal yang salah
// di latihan hari ini diberi nilai "Lupa" dan muncul paling depan di flashcard besok.

import type { AppContent, Meeting } from '@/types/content';
import { cardFace, kanaCardId, wordCardId, type CardFace } from './cards';
import { Rating, State, type Grade, type StoredCard } from './fsrs';
import { shuffle } from './quiz';

export type FlashQuestionType = 'baca' | 'arti' | 'kata' | 'dengar';

export type FlashQuestion = {
  cardId: string;
  type: FlashQuestionType;
  prompt: string;
  /** teks Jepang besar di kartu soal (kosong untuk soal dengar & soal "kata") */
  display?: string;
  /** bacaan kecil di bawah teks besar (kata berkanji), hanya jika bantuan masih aktif */
  reading?: string;
  /** teks Indonesia di kartu soal (soal "kata": artinya ditampilkan) */
  meaningPrompt?: string;
  /** teks yang dibacakan untuk soal dengar */
  audio?: string;
  options: string[];
  answerIndex: number;
  /** penjelasan setelah menjawab */
  explain: string;
  /** teks yang dibacakan setelah menjawab */
  speak: string;
};

export const TYPE_LABEL: Record<FlashQuestionType, string> = {
  baca: 'Cara baca',
  arti: 'Arti',
  kata: 'Pilih kata',
  dengar: 'Dengar',
};

// ---------------- asal kartu ----------------
export type FlashSource = 'salah-latihan' | 'salah' | 'baru' | 'jatuh-tempo' | 'lebih-awal';

export const SOURCE_LABEL: Record<FlashSource, string> = {
  'salah-latihan': 'Salah di latihan',
  salah: 'Salah sebelumnya',
  baru: 'Kata / huruf baru',
  'jatuh-tempo': 'Jatuh tempo hari ini',
  'lebih-awal': 'Ulang lebih awal',
};

/** Kenapa kartu ini muncul hari ini. */
export function flashSource(card: StoredCard, early: boolean): FlashSource {
  if (early) return 'lebih-awal';
  if (card.state === State.New) return 'baru';
  if (card.last_rating === Rating.Again) return card.reps <= 1 ? 'salah-latihan' : 'salah';
  return 'jatuh-tempo';
}

// ---------------- pembuat soal ----------------
const uniq = (xs: (string | undefined)[]) => [...new Set(xs.filter((x): x is string => !!x && x.trim() !== ''))];

function choice(right: string, pool: string[], rand: () => number): { options: string[]; answerIndex: number } {
  const wrong = shuffle(uniq(pool).filter((p) => p !== right), rand).slice(0, 3);
  const options = shuffle([right, ...wrong], rand);
  return { options, answerIndex: options.indexOf(right) };
}

function explainOf(face: CardFace): string {
  const reading = face.reading ? ` (${face.reading})` : '';
  return `${face.front}${reading} dibaca ${face.romaji}${face.meaning ? `, artinya "${face.meaning}"` : ''}.`;
}

/**
 * Soal untuk satu kartu. `index` = urutan kartu di sesi (dipakai supaya jenis soal bergantian).
 * `showReading` = tampilkan bacaan kana di bawah kata berkanji (tahap bantuan 1–2).
 */
export function buildFlashQuestion(
  content: AppContent,
  cardId: string,
  index: number,
  showReading: boolean,
  rand: () => number = Math.random,
): FlashQuestion | null {
  const face = cardFace(content, cardId);
  if (!face) return null;
  const speak = face.reading ?? face.front;
  const explain = explainOf(face);
  const kana = Object.values(content.kana);
  const words = Object.values(content.words);
  const meaningPool = uniq([...words.map((w) => w.meaning), ...kana.map((k) => k.meaning)]);

  // ----- huruf hiragana / katakana -----
  if (face.kind === 'huruf') {
    const k = content.kana[cardId.slice(cardId.indexOf(':') + 1)];
    const pool = kana.filter((x) => x.script === k?.script).map((x) => x.romaji);
    return { cardId, type: 'baca', prompt: 'Pilih cara baca yang benar', display: face.front, ...choice(face.romaji, pool, rand), explain, speak };
  }

  // ----- kanji -----
  if (face.kind === 'kanji') {
    if (face.meaning && index % 2 === 0) {
      return { cardId, type: 'arti', prompt: 'Apa arti kanji ini?', display: face.front, ...choice(face.meaning, meaningPool, rand), explain, speak };
    }
    const pool = kana.filter((x) => x.script === 'kanji').map((x) => x.romaji);
    return { cardId, type: 'baca', prompt: 'Pilih cara baca yang benar', display: face.front, ...choice(face.romaji, pool, rand), explain, speak };
  }

  // ----- kosakata: bergantian arti → kata → dengar -----
  const meaning = face.meaning ?? face.romaji;
  const type: FlashQuestionType = index % 3 === 0 ? 'arti' : index % 3 === 1 ? 'kata' : 'dengar';
  if (type === 'kata') {
    const jpPool = words.map((w) => w.kanji ?? w.kana);
    return { cardId, type, prompt: 'Pilih kata Jepang yang artinya:', meaningPrompt: meaning, ...choice(face.front, jpPool, rand), explain, speak };
  }
  if (type === 'dengar') {
    return { cardId, type, prompt: 'Dengarkan, lalu pilih artinya', audio: speak, ...choice(meaning, meaningPool, rand), explain, speak };
  }
  return {
    cardId,
    type: 'arti',
    prompt: 'Apa arti kata ini?',
    display: face.front,
    reading: showReading ? face.reading : undefined,
    ...choice(meaning, meaningPool, rand),
    explain,
    speak,
  };
}

// ---------------- penilaian otomatis ----------------
export const FAST_MS = 3_000;
export const SLOW_MS = 9_000;

/** Nilai FSRS dari jawaban & lama menjawab. */
export function gradeFor(correct: boolean, ms: number): Grade {
  if (!correct) return Rating.Again;
  if (ms < FAST_MS) return Rating.Easy;
  if (ms > SLOW_MS) return Rating.Hard;
  return Rating.Good;
}

export const GRADE_WORD: Record<number, string> = {
  [Rating.Again]: 'Salah',
  [Rating.Hard]: 'Benar, tapi lama',
  [Rating.Good]: 'Benar',
  [Rating.Easy]: 'Benar & cepat',
};

// ---------------- latihan → kartu ----------------
/**
 * Id kartu untuk soal latihan pertemuan (soal huruf / kosakata / arti), dicari dari teks Jepangnya.
 * null jika soal tidak berhubungan dengan satu kartu (mis. soal balasan / susun kalimat).
 */
export function practiceCardId(content: AppContent, meeting: Meeting, textJp: string | undefined): string | null {
  if (!textJp) return null;
  const t = textJp.trim();
  for (const kid of meeting.kanaIds) {
    if (content.kana[kid]?.char === t) return kanaCardId(kid);
  }
  for (const wid of meeting.wordIds) {
    const w = content.words[wid];
    if (w && (w.kanji === t || w.kana === t)) return wordCardId(wid);
  }
  return null;
}