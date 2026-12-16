import { dayKey } from '@/lib/date';
import { MASTERED_STABILITY } from '@/lib/fsrs';
import type { AppContent, Meeting } from '@/types/content';
import { cardLevel, flashStatus, nextMeeting, storyForMeeting, streak, type CardLevel } from './selectors';
import type { AppState } from './types';

/** 46 huruf dasar, urut baris (あかさたなはまやらわ + ん). */
export const HIRAGANA_46 = [...'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん'];
export const KATAKANA_46 = [...'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン'];

export type ScriptKey = 'hiragana' | 'katakana' | 'kanji' | 'kata';

export type CategoryStat = {
  key: ScriptKey;
  label: string;    // "Hiragana"
  jp: string;       // "ひらがな"
  total: number;
  learning: number; // sudah jadi kartu, belum dikuasai
  mature: number;   // dikuasai
  sub: string;      // keterangan singkat
};

/** Tingkat satu huruf berdasarkan karakternya. */
function levelOfChar(s: AppState, content: AppContent, char: string): CardLevel {
  const k = Object.values(content.kana).find((x) => x.char === char);
  return k ? cardLevel(s, `kana:${k.id}`) : 'none';
}

/** Baris huruf yang sudah mulai dipelajari, contoh "あ か さ". */
function rowsStarted(s: AppState, content: AppContent, chars: string[]): string[] {
  const heads: string[] = [];
  for (let i = 0; i < chars.length; i += 5) {
    const row = chars.slice(i, i + 5);
    if (row.some((c) => levelOfChar(s, content, c) !== 'none')) heads.push(row[0]);
  }
  return heads;
}

function count(levels: CardLevel[]) {
  return {
    learning: levels.filter((l) => l === 'learning').length,
    mature: levels.filter((l) => l === 'mature').length,
  };
}

/** Persentase per kategori: Hiragana & Katakana dari 46 huruf dasar, Kanji & Kosakata dari kurikulum. */
export function categoryStats(s: AppState, content: AppContent): CategoryStat[] {
  const hira = count(HIRAGANA_46.map((c) => levelOfChar(s, content, c)));
  const kata = count(KATAKANA_46.map((c) => levelOfChar(s, content, c)));
  const kanjiList = Object.values(content.kana).filter((k) => k.script === 'kanji');
  const kanji = count(kanjiList.map((k) => cardLevel(s, `kana:${k.id}`)));
  const words = Object.values(content.words);
  const vocab = count(words.map((w) => cardLevel(s, `word:${w.id}`)));

  const hRows = rowsStarted(s, content, HIRAGANA_46);
  const kRows = rowsStarted(s, content, KATAKANA_46);
  return [
    { key: 'hiragana', label: 'Hiragana', jp: 'ひらがな', total: 46, ...hira, sub: hRows.length ? `Baris ${hRows.join(' ')}` : 'Fase 1' },
    { key: 'katakana', label: 'Katakana', jp: 'カタカナ', total: 46, ...kata, sub: kRows.length ? `Baris ${kRows.join(' ')}` : 'Mulai di fase 2' },
    {
      key: 'kanji',
      label: 'Kanji',
      jp: '漢字',
      total: Math.max(1, kanjiList.length),
      ...kanji,
      sub: kanji.learning + kanji.mature > 0 ? `${kanjiList.map((k) => k.char).join(' ')}` : `${kanjiList.map((k) => k.char).join(' · ')} di fase 3`,
    },
    { key: 'kata', label: 'Kosakata', jp: 'ことば', total: Math.max(1, words.length), ...vocab, sub: `${vocab.learning + vocab.mature} kata jadi kartu` },
  ];
}

// ---------- kosakata ----------
export type VocabItem = {
  id: string;
  front: string;          // kanji atau kana
  reading?: string;       // kana jika ada kanji
  romaji: string;
  meaning: string;
  level: CardLevel;
  due?: string;           // ISO, jika sudah jadi kartu
  strength: number;       // 0..5 (5 = dikuasai)
  meetingTitle: string;   // pertemuan asal, contoh "Pertemuan 3 · Baris さ"
};

/** Kekuatan ingatan 0..5 dari stability FSRS (5 batang = dikuasai). */
export function strengthOf(s: AppState, cardId: string): number {
  const c = s.cards[cardId];
  if (!c) return 0;
  if (c.stability >= MASTERED_STABILITY) return 5;
  return Math.max(1, Math.min(4, 1 + Math.floor((c.stability / MASTERED_STABILITY) * 4)));
}

/** Semua kosakata kurikulum, urut pertemuan. */
export function vocabList(s: AppState, content: AppContent): VocabItem[] {
  const out: VocabItem[] = [];
  const seen = new Set<string>();
  for (const m of content.meetings) {
    for (const wid of m.wordIds) {
      const w = content.words[wid];
      if (!w || seen.has(wid)) continue;
      seen.add(wid);
      const id = `word:${wid}`;
      out.push({
        id: wid,
        front: w.kanji ?? w.kana,
        reading: w.kanji ? w.kana : undefined,
        romaji: w.romaji,
        meaning: w.meaning,
        level: cardLevel(s, id),
        due: s.cards[id]?.due,
        strength: strengthOf(s, id),
        meetingTitle: meetingLabel(content, m),
      });
    }
  }
  return out;
}

// ---------- huruf ----------
export type KanaItem = { char: string; romaji?: string; meaning?: string; level: CardLevel };

export function kanaItems(s: AppState, content: AppContent, script: 'hiragana' | 'katakana' | 'kanji'): KanaItem[] {
  if (script === 'kanji') {
    return Object.values(content.kana)
      .filter((k) => k.script === 'kanji')
      .map((k) => ({ char: k.char, romaji: k.romaji, meaning: k.meaning, level: cardLevel(s, `kana:${k.id}`) }));
  }
  const chars = script === 'hiragana' ? HIRAGANA_46 : KATAKANA_46;
  return chars.map((c) => {
    const k = Object.values(content.kana).find((x) => x.char === c);
    return { char: c, romaji: k?.romaji, level: k ? cardLevel(s, `kana:${k.id}`) : 'none' };
  });
}

// ---------- label pertemuan ----------
/** "Pertemuan 3 · Baris さ" untuk materi, atau judul mini tes. */
export function meetingLabel(content: AppContent, m: Meeting): string {
  if (m.kind === 'tes') return m.title;
  const n = content.meetings.filter((x) => x.kind === 'materi').findIndex((x) => x.id === m.id) + 1;
  return `Pertemuan ${n} · ${m.title}`;
}

// ---------- sesi hari ini ----------
export type SessionStepKey = 'flashcard' | 'pertemuan' | 'cerita';
export type SessionStep = {
  key: SessionStepKey;
  icon: string;               // 覚 / 物 / 話
  title: string;
  detail: string;
  status: 'done' | 'next' | 'todo' | 'skip';
};
export type TodaySession = { steps: SessionStep[]; done: number; total: number };

/**
 * Siklus harian: 1 Flashcard → 2 Pertemuan (materi + kuis + latihan) atau mini tes → 3 Cerita (+ latihan).
 * "skip" = tidak ada untuk hari ini (mis. hari pertama belum ada kartu, atau pertemuan hari ini tanpa cerita).
 */
export function todaySession(s: AppState, content: AppContent, now: Date = new Date()): TodaySession {
  const today = dayKey(now);
  const act = s.activity[today];
  const fc = flashStatus(s, content, now);

  // 1. flashcard
  const fcStep: SessionStep =
    fc.kind === 'none' && !act?.fcDone
      ? { key: 'flashcard', icon: '覚', title: 'Flashcard', detail: 'belum ada kartu', status: 'skip' }
      : act?.fcDone
        ? { key: 'flashcard', icon: '覚', title: 'Flashcard', detail: `${act.reviews} kartu diulang`, status: 'done' }
        : { key: 'flashcard', icon: '覚', title: 'Flashcard', detail: fc.kind === 'todo' ? `${fc.plan.sessionIds.length} kartu` : 'siap', status: 'next' };

  // 2. pertemuan / mini tes
  const doneToday = content.meetings.filter((m) => s.meetingsDone[m.id] === today);
  const lastDone = doneToday[doneToday.length - 1];
  const next = nextMeeting(s, content);
  const fcClear = fcStep.status === 'done' || fcStep.status === 'skip';
  const mStep: SessionStep = lastDone
    ? { key: 'pertemuan', icon: lastDone.kind === 'tes' ? '試' : '物', title: meetingLabel(content, lastDone), detail: lastDone.kind === 'tes' ? 'mini tes' : 'materi · kuis · latihan', status: 'done' }
    : next
      ? { key: 'pertemuan', icon: next.kind === 'tes' ? '試' : '物', title: meetingLabel(content, next), detail: next.kind === 'tes' ? 'mini tes' : 'materi · kuis · latihan', status: fcClear ? 'next' : 'todo' }
      : { key: 'pertemuan', icon: '物', title: 'Pertemuan', detail: 'semua pertemuan selesai', status: 'skip' };

  // 3. cerita dari pertemuan hari ini
  const story = doneToday.map((m) => storyForMeeting(content, m.id)).find(Boolean) ?? (next ? storyForMeeting(content, next.id) : undefined);
  const storyDoneToday = story ? s.storiesDone[story.id] === today : false;
  const sStep: SessionStep = !story
    ? { key: 'cerita', icon: '話', title: 'Cerita', detail: 'tidak ada cerita hari ini', status: 'skip' }
    : storyDoneToday
      ? { key: 'cerita', icon: '話', title: `Cerita · ${story.title}`, detail: 'cerita + latihan', status: 'done' }
      : { key: 'cerita', icon: '話', title: `Cerita · ${story.title}`, detail: 'cerita + latihan', status: mStep.status === 'done' ? 'next' : 'todo' };

  const steps = [fcStep, mStep, sStep];
  const counted = steps.filter((x) => x.status !== 'skip');
  return { steps, done: counted.filter((x) => x.status === 'done').length, total: counted.length };
}

// ---------- stempel (pencapaian kecil di layar selesai) ----------
export type Stamp = { char: string; title: string };
const STREAK_MILESTONES = [3, 5, 7, 14, 21, 30];

/** Stempel baru setelah flashcard selesai: streak 3, 5, 7, 14, 21, 30 hari. */
export function streakStamp(s: AppState, now: Date = new Date()): Stamp | null {
  const n = streak(s, now);
  return STREAK_MILESTONES.includes(n) ? { char: `${n}`, title: `${n} hari beruntun` } : null;
}

/** Stempel pertemuan pertama (hanya saat pertemuan pertama baru saja selesai). */
export function firstMeetingStamp(s: AppState, justDone: boolean): Stamp | null {
  return justDone && Object.keys(s.meetingsDone).length === 1 ? { char: '初', title: 'Pertemuan pertama' } : null;
}

/** Stempel cerita pertama (cerita pertama selesai hari ini). */
export function firstStoryStamp(s: AppState, storyId: string, now: Date = new Date()): Stamp | null {
  return Object.keys(s.storiesDone).length === 1 && s.storiesDone[storyId] === dayKey(now) ? { char: '話', title: 'Cerita pertama' } : null;
}