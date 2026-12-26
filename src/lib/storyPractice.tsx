// LATIHAN SINGKAT 4 TIPE sesudah cerita (sama dengan monogatari_2.apk):
//   1. arti    : pilih arti kata dari cerita
//   2. dengar  : dengar audio (TTS), pilih artinya
//   3. balasan : pilih balasan yang tepat untuk satu baris percakapan
//   4. susun   : susun potongan kata menjadi kalimat Jepang
// Semua soal dibuat dari isi cerita itu sendiri (fungsi murni), jadi cerita baru dari admin
// otomatis punya latihan tanpa perlu menulis soal manual.
//
// v6.1 — LATIHAN PERTEMUAN (buildMeetingPractice): langkah ke-3 dari materi dasar → cerita →
// latihan. Isinya: soal huruf/kanji (maks. 3) + soal kosakata (maks. 3) + soal dari cerita (4 tipe).

import { buildKanaQuiz, buildWordQuiz, shuffle, type QuizQuestion } from '@/lib/quiz';
import type { AppContent, Meeting, Story, StoryLine, StoryToken } from '@/types/content';

export type PracticeKind = 'huruf' | 'kosakata' | 'arti' | 'dengar' | 'balasan' | 'susun';

export type ChoicePractice = {
  kind: 'huruf' | 'kosakata' | 'arti' | 'dengar' | 'balasan';
  prompt: string;
  textJp?: string;                                          // arti: kata yang ditanya
  audio?: string;                                           // dengar: teks yang dibacakan
  context?: { speaker: string; text: string; meaning: string }; // balasan: baris sebelumnya
  options: string[];
  answerIndex: number;
  speak: string;                                            // dibacakan setelah menjawab
};

export type ArrangePractice = {
  kind: 'susun';
  prompt: string;
  meaning: string;     // arti kalimat (petunjuk)
  pieces: string[];    // potongan yang sudah diacak
  answer: string[];    // urutan yang benar
};

export type Practice = ChoicePractice | ArrangePractice;

export const PRACTICE_LABEL: Record<PracticeKind, string> = {
  huruf: 'Huruf',
  kosakata: 'Kosakata',
  arti: 'Pilih arti',
  dengar: 'Dengar',
  balasan: 'Pilih balasan',
  susun: 'Susun kalimat',
};

const PUNCT = /^[。、！？!?・…「」]+$/;

export const lineText = (l: StoryLine) => l.tokens.map((t) => t.text).join('');
const readingOf = (t: StoryToken) => t.furigana ?? t.text;

function choice(right: string, pool: string[], rand: () => number): { options: string[]; answerIndex: number } {
  const wrong = shuffle([...new Set(pool.filter((p) => p && p !== right))], rand).slice(0, 3);
  const options = shuffle([right, ...wrong], rand);
  return { options, answerIndex: options.indexOf(right) };
}

/** Kata (kotoba) unik dari cerita yang punya arti. */
function kotobaOf(story: Story): StoryToken[] {
  const seen = new Set<string>();
  const out: StoryToken[] = [];
  for (const l of story.lines) {
    for (const t of l.tokens) {
      if (t.type === 'kotoba' && t.meaning && !seen.has(t.text)) {
        seen.add(t.text);
        out.push(t);
      }
    }
  }
  return out;
}

export function buildStoryPractice(content: AppContent, story: Story, rand: () => number = Math.random): Practice[] {
  const words = shuffle(kotobaOf(story), rand);
  const meaningPool = [
    ...content.stories.flatMap((s) => kotobaOf(s).map((t) => t.meaning ?? '')),
    ...Object.values(content.words).map((w) => w.meaning),
  ];
  const out: Practice[] = [];

  // 1. pilih arti
  const w1 = words[0];
  if (w1) {
    out.push({ kind: 'arti', prompt: 'Apa arti kata ini?', textJp: w1.text, speak: readingOf(w1), ...choice(w1.meaning!, meaningPool, rand) });
  }

  // 2. dengar (kata lain jika ada)
  const w2 = words[1] ?? words[0];
  if (w2) {
    out.push({ kind: 'dengar', prompt: 'Dengarkan, lalu pilih artinya.', audio: readingOf(w2), speak: readingOf(w2), ...choice(w2.meaning!, meaningPool, rand) });
  }

  // 3. pilih balasan: baris i lalu baris i+1 dari pembicara lain
  const pairs = story.lines
    .map((l, i) => ({ l, next: story.lines[i + 1] }))
    .filter((p): p is { l: StoryLine; next: StoryLine } => !!p.next && p.next.speaker !== p.l.speaker);
  const pair = shuffle(pairs, rand)[0];
  if (pair) {
    const right = lineText(pair.next);
    const pool = content.stories.flatMap((s) => s.lines.map(lineText)).filter((t) => t !== lineText(pair.l));
    out.push({
      kind: 'balasan',
      prompt: `Pilih balasan ${pair.next.speaker} yang tepat.`,
      context: { speaker: pair.l.speaker, text: lineText(pair.l), meaning: pair.l.meaning },
      speak: right,
      ...choice(right, pool, rand),
    });
  }

  // 4. susun kalimat: baris dengan 3–6 potongan (tanda baca tidak ikut diacak)
  const arrangeable = story.lines.filter((l) => {
    const n = l.tokens.filter((t) => !PUNCT.test(t.text)).length;
    return n >= 3 && n <= 6;
  });
  const line = shuffle(arrangeable, rand)[0] ?? story.lines.find((l) => l.tokens.filter((t) => !PUNCT.test(t.text)).length >= 2);
  if (line) {
    const answer = line.tokens.filter((t) => !PUNCT.test(t.text)).map((t) => t.text);
    let pieces = shuffle(answer, rand);
    for (let i = 0; i < 5 && pieces.join('|') === answer.join('|'); i++) pieces = shuffle(answer, rand);
    out.push({ kind: 'susun', prompt: 'Susun menjadi kalimat yang benar.', meaning: line.meaning, pieces, answer });
  }

  return out;
}

// ---------- v6.1: latihan satu pertemuan ----------
const fromQuiz = (kind: 'huruf' | 'kosakata', q: QuizQuestion): ChoicePractice => ({
  kind,
  prompt: q.prompt,
  textJp: q.textJp,
  options: q.options,
  answerIndex: q.answerIndex,
  speak: q.speak,
});

/**
 * Soal latihan untuk satu pertemuan (sesudah materi dasar & cerita):
 * huruf/kanji baru (maks. 3) → kosakata baru (maks. 3) → soal dari cerita (4 tipe, jika ada cerita).
 */
export function buildMeetingPractice(content: AppContent, meeting: Meeting, story?: Story, rand: () => number = Math.random): Practice[] {
  return [
    ...buildKanaQuiz(content, meeting, 3, rand).map((q) => fromQuiz('huruf', q)),
    ...buildWordQuiz(content, meeting, 3, rand).map((q) => fromQuiz('kosakata', q)),
    ...(story ? buildStoryPractice(content, story, rand) : []),
  ];
}