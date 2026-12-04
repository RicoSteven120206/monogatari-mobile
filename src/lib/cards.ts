import { MEETINGS, WORDS } from "@/data/content";

export type CardFace = {
    id: string;
    front: string;
    reading?: string;
    ro: string;
    arti?: string;
    jenis: string;
};

export const kanaCardId = (kanaId: string) => `kana:${kanaId}`;
export const wordCardId = (wordId: string) => `word:${wordId}`;

type KanaInfo = {
    ch: string;
    ro: string;
    arti?: string;
    kanji: boolean;
};

const KANA_INDEX: Record<string, KanaInfo> = {};
for (const m of MEETINGS) {
    for (const k of m.kana) KANA_INDEX[k.ch] = { ch: k.ch, ro: k.ro, arti: k.arti, kanji: m.fase === 3 };
}

export function cardIdsForMeeting(meetingId: string): string[] {
  const m = MEETINGS.find((x) => x.id === meetingId);
  if (!m) return [];
  return [...m.kana.map((k) => `k:${k.ch}`), ...m.words.map((w) => `w:${w}`)];
}

export function cardFace(id: string): CardFace | null {
  const [type, key] = [id.slice(0, 1), id.slice(2)];
  if (type === 'k') {
    const k = KANA_INDEX[key];
    if (!k) return null;
    return { id, front: key, ro: k.ro, arti: k.arti, jenis: k.kanji ? 'kanji' : 'huruf' };
  }
  const w = WORDS[key];
  if (!w) return null;
  return { id, front: w.kanji ?? w.kana, reading: w.kanji ? w.kana : undefined, ro: w.ro, arti: w.arti, jenis: w.jenis };
}

export function speakText(face: CardFace): string {
  return face.reading ?? face.front;
}