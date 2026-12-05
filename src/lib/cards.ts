import type { AppContent, Meeting } from '@/types/content';

export type CardFace = {
  id: string;
  front: string;       
  reading?: string;    
  romaji: string;
  meaning?: string;
  kind: 'huruf' | 'kanji' | 'kata';
  partOfSpeech?: string;
};

export const kanaCardId = (kanaId: string) => `kana:${kanaId}`;
export const wordCardId = (wordId: string) => `word:${wordId}`;

export function parseCardId(id: string): { type: 'kana' | 'word'; key: string } | null {
  const sep = id.indexOf(':');
  if (sep < 0) return null;
  const type = id.slice(0, sep);
  const key = id.slice(sep + 1);
  if ((type === 'kana' || type === 'word') && key) return { type, key };
  return null;
}

export function findMeeting(content: AppContent, meetingId: string): Meeting | undefined {
  return content.meetings.find((m) => m.id === meetingId);
}

/** Semua id kartu yang lahir dari satu pertemuan. */
export function cardIdsForMeeting(content: AppContent, meetingId: string): string[] {
  const m = findMeeting(content, meetingId);
  if (!m) return [];
  return [...m.kanaIds.map(kanaCardId), ...m.wordIds.map(wordCardId)];
}

/** Isi tampilan kartu. null jika kontennya sudah dihapus admin. */
export function cardFace(content: AppContent, id: string): CardFace | null {
  const parsed = parseCardId(id);
  if (!parsed) return null;

  if (parsed.type === 'kana') {
    const k = content.kana[parsed.key];
    if (!k) return null;
    return {
      id,
      front: k.char,
      romaji: k.romaji,
      meaning: k.meaning,
      kind: k.script === 'kanji' ? 'kanji' : 'huruf',
    };
  }

  const w = content.words[parsed.key];
  if (!w) return null;
  return {
    id,
    front: w.kanji ?? w.kana,
    reading: w.kanji ? w.kana : undefined,
    romaji: w.romaji,
    meaning: w.meaning,
    kind: 'kata',
    partOfSpeech: w.partOfSpeech,
  };
}

export function speakTextFor(face: CardFace): string {
  return face.reading ?? face.front;
}

/** Huruf baru dari sebuah pertemuan (untuk diberi warna merah di cerita). */
export function newCharsOf(content: AppContent, meetingId: string): Set<string> {
  const m = findMeeting(content, meetingId);
  if (!m) return new Set();
  return new Set(m.kanaIds.map((id) => content.kana[id]?.char).filter((c): c is string => !!c));
}