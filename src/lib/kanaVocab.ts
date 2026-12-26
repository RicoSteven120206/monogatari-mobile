// KOSAKATA PER HURUF (v6) — dipakai layar materi saat sebuah huruf diketuk.
// Urutan: kosakata pertemuan ini (jadi kartu flashcard) → kosakata lain dari konten →
// contoh kata pertemuan → daftar kosakata dasar per huruf (data/kanaWords.ts).
// Hiragana/katakana: kata yang BERAWALAN huruf itu. Kanji: kata yang MEMAKAI kanji itu.
// v6.1: untuk huruf hiragana/katakana, kata ditulis dalam kana (いち, bukan 一) supaya mudah dibaca.

import { KANA_WORDS } from '@/data/kanaWords';
import type { AppContent, Meeting } from '@/types/content';

export type KanaVocabItem = {
  text: string;     // tulisan yang ditampilkan
  reading: string;  // kana untuk suara
  romaji: string;
  meaning: string;
  isCard: boolean;  // kosakata pertemuan ini (masuk flashcard)
};

const MAX = 5;
const isKanji = (c: string) => /[\u3400-\u9fff]/.test(c);

function matches(char: string, text: string, reading: string): boolean {
  return isKanji(char) ? text.includes(char) : reading.startsWith(char) || text.startsWith(char);
}

export function vocabForKana(content: AppContent, meeting: Meeting, char: string): KanaVocabItem[] {
  const out: KanaVocabItem[] = [];
  const seen = new Set<string>();
  const add = (it: KanaVocabItem) => {
    if (seen.has(it.reading) || seen.has(it.text) || !matches(char, it.text, it.reading)) return;
    seen.add(it.reading);
    seen.add(it.text);
    out.push(it);
  };

  const shown = (w: { kana: string; kanji?: string }) => (isKanji(char) ? w.kanji ?? w.kana : w.kana);
  for (const id of meeting.wordIds) {
    const w = content.words[id];
    if (w) add({ text: shown(w), reading: w.kana, romaji: w.romaji, meaning: w.meaning, isCard: true });
  }
  for (const w of Object.values(content.words)) {
    add({ text: shown(w), reading: w.kana, romaji: w.romaji, meaning: w.meaning, isCard: false });
  }
  if (meeting.example) {
    const e = meeting.example;
    add({ text: e.text, reading: e.text, romaji: e.romaji, meaning: e.meaning, isCard: false });
  }
  for (const k of KANA_WORDS[char] ?? []) {
    add({ text: k.text, reading: k.reading ?? k.text, romaji: k.romaji, meaning: k.meaning, isCard: false });
  }
  // kosakata pertemuan ini selalu ikut, lalu sisanya dibatasi supaya layar tetap ringkas
  const cards = out.filter((x) => x.isCard);
  const rest = out.filter((x) => !x.isCard).slice(0, Math.max(0, MAX - cards.length));
  return [...cards, ...rest];
}

/** Kosakata pertemuan ini yang tidak berawalan huruf mana pun di pertemuan ini. */
export function otherMeetingWords(content: AppContent, meeting: Meeting): KanaVocabItem[] {
  const chars = meeting.kanaIds.map((id) => content.kana[id]?.char).filter((c): c is string => !!c);
  return meeting.wordIds
    .map((id) => content.words[id])
    .filter((w) => !!w && !chars.some((c) => matches(c, w.kanji ?? w.kana, w.kana)))
    .map((w) => ({ text: w.kanji ?? w.kana, reading: w.kana, romaji: w.romaji, meaning: w.meaning, isCard: true }));
}