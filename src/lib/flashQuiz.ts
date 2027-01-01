// FLASHCARD = SOAL DARI LATIHAN (v8) — fungsi murni.
//
// Pengguna TIDAK menilai sendiri (tidak ada tombol Lupa/Sulit/Bisa/Mudah). Setiap kartu muncul sebagai
// soal dengan format latihan (Huruf · Kosakata · Pilih arti · Dengar), lalu indikator kartu dihitung
// otomatis dari CARA MENJAWAB (gradeFor):
//
//   urutan pengecekan (yang pertama cocok dipakai)
//   1. salah, atau menekan "Lihat jawaban"   → Lupa  (Again) · diulang di akhir sesi
//   2. benar + memakai petunjuk (1 atau 2)   → Sulit (Hard)
//   3. benar, lambat (lewat batas lambat)    → Sulit (Hard)
//   4. benar, waktu normal, tanpa petunjuk   → Bisa  (Good)
//   5. benar, cepat, tanpa petunjuk          → Mudah (Easy)
//
// Batas waktu berbeda per jenis soal (TIMING). Soal dengar dihitung setelah suara selesai
// (layar menambahkan jeda AUDIO_GRACE_MS).
//
// Petunjuk bertahap (maks. 2 per soal):
//   petunjuk 1 = bantuan isi (cara baca / huruf pertama / arti)
//   petunjuk 2 = dua pilihan salah dicoret
//
// practiceCardId(): menghubungkan soal latihan pertemuan ke id kartunya. Soal yang salah (Lupa) atau
// benar dengan petunjuk (Sulit) di latihan muncul paling depan di flashcard besok.

import type { AppContent, Meeting } from '@/types/content';
import { cardFace, kanaCardId, wordCardId, type CardFace } from './cards';
import { Rating, State, type Grade, type StoredCard } from './fsrs';
import { shuffle } from './quiz';

/** Jenis soal — sama dengan label latihan (storyPractice.PRACTICE_LABEL). */
export type FlashKind = 'huruf' | 'kosakata' | 'arti' | 'dengar' | 'balasan' | 'susun';

export const KIND_LABEL: Record<FlashKind, string> = {
  huruf: 'Huruf',
  kosakata: 'Kosakata',
  arti: 'Pilih arti',
  dengar: 'Dengar',
  balasan: 'Pilih balasan',
  susun: 'Susun kalimat',
};

export type FlashQuestion = {
  cardId: string;
  kind: FlashKind;
  prompt: string;
  /** teks Jepang besar di kartu soal (kosong untuk soal dengar & soal kosakata) */
  display?: string;
  /** bacaan kecil di bawah teks besar (kata berkanji), hanya jika bantuan masih aktif */
  reading?: string;
  /** teks Indonesia di kartu soal (soal kosakata: artinya ditampilkan) */
  meaningPrompt?: string;
  /** teks yang dibacakan untuk soal dengar */
  audio?: string;
  options: string[];
  answerIndex: number;
  /** petunjuk 1 (bantuan isi) */
  hint: string;
  /** petunjuk 2: indeks dua pilihan salah yang dicoret */
  eliminate: number[];
  /** penjelasan setelah menjawab */
  explain: string;
  /** teks yang dibacakan setelah menjawab */
  speak: string;
};

export const MAX_HINTS = 2;

// ---------------- asal kartu ----------------
export type FlashSource = 'salah-latihan' | 'salah' | 'baru' | 'jatuh-tempo' | 'lebih-awal';

export const SOURCE_LABEL: Record<FlashSource, string> = {
  'salah-latihan': 'Salah di latihan',
  salah: 'Sering salah',
  baru: 'Baru dari latihan',
  'jatuh-tempo': 'Jatuh tempo',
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

function choice(right: string, pool: string[], rand: () => number): { options: string[]; answerIndex: number; eliminate: number[] } {
  const wrong = shuffle(uniq(pool).filter((p) => p !== right), rand).slice(0, 3);
  const options = shuffle([right, ...wrong], rand);
  const answerIndex = options.indexOf(right);
  const wrongIdx = options.map((_, i) => i).filter((i) => i !== answerIndex);
  const eliminate = shuffle(wrongIdx, rand).slice(0, Math.min(2, Math.max(0, options.length - 2)));
  return { options, answerIndex, eliminate };
}

function explainOf(face: CardFace): string {
  const reading = face.reading ? ` (${face.reading})` : '';
  return `${face.front}${reading} dibaca ${face.romaji}${face.meaning ? `, artinya "${face.meaning}"` : ''}.`;
}

/** Petunjuk untuk soal cara baca huruf. */
function kanaHint(romaji: string): string {
  const r = romaji.toLowerCase();
  if (/^[aiueo]$/.test(r)) return 'Ini huruf vokal (a · i · u · e · o).';
  if (r === 'n') return 'Huruf ini dibaca satu bunyi konsonan saja.';
  return `Bunyinya diawali huruf "${r[0]}".`;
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
    return {
      cardId,
      kind: 'huruf',
      prompt: 'Bagaimana cara baca huruf ini?',
      display: face.front,
      ...choice(face.romaji, pool, rand),
      hint: kanaHint(face.romaji),
      explain,
      speak,
    };
  }

  // ----- kanji -----
  if (face.kind === 'kanji') {
    if (face.meaning && index % 2 === 0) {
      return {
        cardId,
        kind: 'arti',
        prompt: 'Apa arti kanji ini?',
        display: face.front,
        ...choice(face.meaning, meaningPool, rand),
        hint: `Dibaca ${face.romaji}.`,
        explain,
        speak,
      };
    }
    const pool = kana.filter((x) => x.script === 'kanji').map((x) => x.romaji);
    return {
      cardId,
      kind: 'huruf',
      prompt: 'Bagaimana cara baca kanji ini?',
      display: face.front,
      ...choice(face.romaji, pool, rand),
      hint: face.meaning ? `Artinya "${face.meaning}".` : `Bunyinya diawali huruf "${face.romaji[0]}".`,
      explain,
      speak,
    };
  }

  // ----- kosakata: bergantian pilih arti → kosakata (pilih kata) → dengar -----
  const meaning = face.meaning ?? face.romaji;
  const pick = index % 3;
  if (pick === 1) {
    const jpPool = words.map((w) => w.kanji ?? w.kana);
    const first = (face.reading ?? face.front)[0];
    return {
      cardId,
      kind: 'kosakata',
      prompt: 'Pilih kata Jepang yang artinya:',
      meaningPrompt: meaning,
      ...choice(face.front, jpPool, rand),
      hint: `Huruf pertamanya ${first} · dibaca ${face.romaji[0]}…`,
      explain,
      speak,
    };
  }
  if (pick === 2) {
    return {
      cardId,
      kind: 'dengar',
      prompt: 'Dengarkan, lalu pilih artinya',
      audio: speak,
      ...choice(meaning, meaningPool, rand),
      hint: `Kata yang kamu dengar: ${face.romaji}.`,
      explain,
      speak,
    };
  }
  return {
    cardId,
    kind: 'arti',
    prompt: 'Apa arti kata ini?',
    display: face.front,
    reading: showReading ? face.reading : undefined,
    ...choice(meaning, meaningPool, rand),
    hint: `Dibaca ${face.romaji}.`,
    explain,
    speak,
  };
}

// ---------------- penilaian otomatis ----------------
/** Batas waktu (ms) per jenis soal: di bawah `fast` = cepat, di atas `slow` = lambat. */
export const TIMING: Record<FlashKind, { fast: number; slow: number }> = {
  huruf: { fast: 3_000, slow: 8_000 },
  kosakata: { fast: 4_000, slow: 10_000 },
  arti: { fast: 4_000, slow: 10_000 },
  dengar: { fast: 4_000, slow: 10_000 },
  balasan: { fast: 6_000, slow: 15_000 },
  susun: { fast: 8_000, slow: 20_000 },
};

/** Jeda sebelum waktu soal dengar mulai dihitung (perkiraan lama suara diputar). */
export const AUDIO_GRACE_MS = 1_500;

export type Speed = 'cepat' | 'normal' | 'lambat';

export function speedOf(kind: FlashKind, ms: number): Speed {
  const t = TIMING[kind];
  if (ms < t.fast) return 'cepat';
  if (ms > t.slow) return 'lambat';
  return 'normal';
}

export type GradeInput = {
  correct: boolean;
  ms: number;
  hints: number;
  /** pengguna menekan "Lihat jawaban" */
  revealed?: boolean;
  kind: FlashKind;
};

export type GradeResult = {
  grade: Grade;
  speed: Speed;
  /** alasan singkat, mis. "Cepat, benar, tanpa petunjuk" */
  reason: string;
};

/** Indikator kartu dari cara menjawab (lihat urutan di atas file). */
export function gradeFor({ correct, ms, hints, revealed = false, kind }: GradeInput): GradeResult {
  const speed = speedOf(kind, ms);
  if (revealed) return { grade: Rating.Again, speed, reason: 'Menekan "Lihat jawaban"' };
  if (!correct) return { grade: Rating.Again, speed, reason: 'Jawaban salah' };
  if (hints > 0) return { grade: Rating.Hard, speed, reason: 'Benar, tapi memakai petunjuk' };
  if (speed === 'lambat') return { grade: Rating.Hard, speed, reason: 'Benar, tapi lambat' };
  if (speed === 'cepat') return { grade: Rating.Easy, speed, reason: 'Cepat, benar, tanpa petunjuk' };
  return { grade: Rating.Good, speed, reason: 'Benar, waktu normal, tanpa petunjuk' };
}

/** Indikator kartu untuk soal LATIHAN pertemuan (tanpa hitungan waktu). null = tidak perlu dicatat. */
export function practiceGrade(correct: boolean, hints: number): Grade | null {
  if (!correct) return Rating.Again;
  if (hints > 0) return Rating.Hard;
  return null;
}

/** Petunjuk 1 untuk soal latihan (pilihan ganda). */
export function practiceHint(
  content: AppContent,
  cardId: string | null,
  p: { kind: FlashKind; context?: { meaning: string } },
): string {
  if (cardId) {
    const face = cardFace(content, cardId);
    if (face) return face.kind === 'huruf' ? kanaHint(face.romaji) : `Dibaca ${face.romaji}${face.meaning && p.kind !== 'arti' && p.kind !== 'dengar' ? ` · artinya "${face.meaning}"` : ''}.`;
  }
  if (p.kind === 'balasan' && p.context) return `Baris sebelumnya artinya: "${p.context.meaning}".`;
  return 'Baca soal pelan-pelan, lalu pikirkan kata yang paling cocok.';
}

/** Petunjuk 2: indeks dua pilihan salah yang dicoret (urutan acak). */
export function eliminateFor(optionCount: number, answerIndex: number, rand: () => number = Math.random): number[] {
  const wrong = Array.from({ length: optionCount }, (_, i) => i).filter((i) => i !== answerIndex);
  return shuffle(wrong, rand).slice(0, Math.min(2, Math.max(0, optionCount - 2)));
}

/** "2,4 dtk" */
export function secondsLabel(ms: number): string {
  return `${(ms / 1000).toFixed(1).replace('.', ',')} dtk`;
}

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