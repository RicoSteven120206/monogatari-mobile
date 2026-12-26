// Pembuat soal latihan & mini tes dari konten (fungsi murni).
// Alur pertemuan (v4.6, sama dengan APK): baca huruf → KUIS SINGKAT 3 soal huruf (buildKanaQuiz)
//   → latihan kosakata pertemuan itu (buildWordQuiz, maks. 5 soal).
// Mini tes: bacaan semua huruf dari fase yang sama (maks. 10 soal, buildQuiz).
// Latihan 4 tipe sesudah cerita ada di lib/storyPractice.ts.

import type { AppContent, Meeting } from '@/types/content';

export type QuizQuestion = {
  prompt: string;
  textJp: string;
  options: string[];
  answerIndex: number;
  speak: string;          // teks yang dibacakan setelah menjawab
};

export function shuffle<T>(arr: T[], rand: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Soal pilihan ganda: jawaban benar + 3 pengecoh unik dari kumpulan yang sama. */
export function makeChoice(
  prompt: string,
  textJp: string,
  right: string,
  pool: string[],
  speak: string,
  rand: () => number = Math.random,
): QuizQuestion {
  const wrong = shuffle([...new Set(pool.filter((p) => p !== right))], rand).slice(0, 3);
  const options = shuffle([right, ...wrong], rand);
  return { prompt, textJp, options, answerIndex: options.indexOf(right), speak };
}

export function buildQuiz(content: AppContent, meeting: Meeting, rand: () => number = Math.random): QuizQuestion[] {
  const allKana = Object.values(content.kana);

  if (meeting.kind === 'tes') {
    const ids = content.meetings
      .filter((m) => m.phase === meeting.phase && m.kind === 'materi')
      .flatMap((m) => m.kanaIds);
    const kana = ids.map((id) => content.kana[id]).filter(Boolean);
    const pool = kana.map((k) => k.romaji);
    return shuffle(kana, rand)
      .slice(0, 10)
      .map((k) => makeChoice('Bacaan yang benar:', k.char, k.romaji, pool, k.char, rand));
  }

  const romajiPool = allKana.map((k) => k.romaji);
  const meaningPool = Object.values(content.words).map((w) => w.meaning);

  const kanaQs = meeting.kanaIds
    .map((id) => content.kana[id])
    .filter(Boolean)
    .map((k) =>
      k.script === 'kanji' && k.meaning
        ? makeChoice('Apa artinya?', k.char, k.meaning, allKana.map((x) => x.meaning ?? '').filter(Boolean).concat(meaningPool), k.char, rand)
        : makeChoice('Bacaan yang benar:', k.char, k.romaji, romajiPool, k.char, rand),
    );

  const wordQs = meeting.wordIds
    .map((id) => content.words[id])
    .filter(Boolean)
    .map((w) => makeChoice('Apa artinya?', w.kanji ?? w.kana, w.meaning, meaningPool, w.kana, rand));

  return shuffle([...kanaQs, ...wordQs], rand).slice(0, 8);
}

/** Kuis singkat sesudah baca huruf: maks. 3 soal dari huruf/kanji pertemuan ini. */
export function buildKanaQuiz(content: AppContent, meeting: Meeting, count = 3, rand: () => number = Math.random): QuizQuestion[] {
  const allKana = Object.values(content.kana);
  const meaningPool = allKana.map((k) => k.meaning ?? '').filter(Boolean).concat(Object.values(content.words).map((w) => w.meaning));
  const kana = meeting.kanaIds.map((id) => content.kana[id]).filter(Boolean);
  return shuffle(kana, rand)
    .slice(0, count)
    .map((k) =>
      k.script === 'kanji' && k.meaning
        ? makeChoice('Apa artinya?', k.char, k.meaning, meaningPool, k.char, rand)
        : // v6.1: pilihan salah dari huruf sejenis (hiragana/katakana), bukan dari bacaan kanji
          makeChoice('Bacaan yang benar:', k.char, k.romaji, allKana.filter((x) => x.script !== 'kanji').map((x) => x.romaji), k.char, rand),
    );
}

/** Latihan kosakata pertemuan ini: maks. 5 soal "apa artinya?". */
export function buildWordQuiz(content: AppContent, meeting: Meeting, count = 5, rand: () => number = Math.random): QuizQuestion[] {
  const meaningPool = Object.values(content.words).map((w) => w.meaning);
  return shuffle(meeting.wordIds.map((id) => content.words[id]).filter(Boolean), rand)
    .slice(0, count)
    .map((w) => makeChoice('Apa artinya?', w.kanji ?? w.kana, w.meaning, meaningPool, w.kana, rand));
}