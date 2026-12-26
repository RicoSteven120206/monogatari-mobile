// KONTEN BAWAAN (cadangan offline).
// Dipakai saat backend belum ada atau HP belum pernah mengunduh konten dari server.
// Isinya contoh ringkas; isi lengkap dipindahkan dari web/src/data.js (v1.1).
// Bentuk datanya sama dengan konten dari admin (lihat src/types/content.ts),
// dan id-nya harus SAMA dengan id di database agar progres pengguna tetap cocok.
//
// v6.1:
// - Fase 3 = FASE LANJUT (A1–A2): perkenalan, angka & jam, belanja (A1), meminta tolong di
//   tempat kerja (A2). Kanji dikenalkan sedikit demi sedikit di dalamnya, selalu dengan furigana.
//   (Contoh materi; isi lengkap nanti dari admin/backend.)
// - SETIAP pertemuan materi punya cerita pendek, karena urutan pertemuan sekarang:
//   materi dasar → cerita → latihan.

import type { AppContent, Kana, Meeting, QuestionSet, Script, Story, Word } from '@/types/content';

// ---------- Huruf ----------
const VOWEL = ['a', 'i', 'u', 'e', 'o'];
const KA = ['ka', 'ki', 'ku', 'ke', 'ko'];
const SA = ['sa', 'shi', 'su', 'se', 'so'];

/** Buat satu baris huruf. prefix "h" = hiragana, "k" = katakana. */
function row(prefix: 'h' | 'k', chars: string, romaji: string[]): Kana[] {
  const script: Script = prefix === 'h' ? 'hiragana' : 'katakana';
  return [...chars].map((char, i) => ({ id: `${prefix}-${romaji[i]}`, char, romaji: romaji[i], script }));
}

const KANA_LIST: Kana[] = [
  ...row('h', 'あいうえお', VOWEL),
  ...row('h', 'かきくけこ', KA),
  ...row('h', 'さしすせそ', SA),
  ...row('k', 'アイウエオ', VOWEL),
  ...row('k', 'カキクケコ', KA),
  { id: 'kj-nichi', char: '日', romaji: 'nichi / hi', meaning: 'hari, matahari', script: 'kanji' },
  { id: 'kj-jin', char: '人', romaji: 'jin / hito', meaning: 'orang', script: 'kanji' },
  // fase lanjut A1–A2
  { id: 'kj-ichi', char: '一', romaji: 'ichi', meaning: 'satu', script: 'kanji' },
  { id: 'kj-ni', char: '二', romaji: 'ni', meaning: 'dua', script: 'kanji' },
  { id: 'kj-san', char: '三', romaji: 'san', meaning: 'tiga', script: 'kanji' },
  { id: 'kj-ji', char: '時', romaji: 'ji / toki', meaning: 'jam, waktu', script: 'kanji' },
  { id: 'kj-nan', char: '何', romaji: 'nan / nani', meaning: 'apa', script: 'kanji' },
  { id: 'kj-en', char: '円', romaji: 'en', meaning: 'yen (uang Jepang)', script: 'kanji' },
  { id: 'kj-kai', char: '会', romaji: 'kai / a(u)', meaning: 'bertemu, perkumpulan', script: 'kanji' },
  { id: 'kj-kyu', char: '休', romaji: 'kyū / yasu(mu)', meaning: 'istirahat, libur', script: 'kanji' },
];

const ids = (prefix: 'h' | 'k', romaji: string[]) => romaji.map((r) => `${prefix}-${r}`);

// ---------- Kosakata ----------
const WORD_LIST: Word[] = [
  // m1 · あ
  { id: 'ai', kana: 'あい', romaji: 'ai', meaning: 'cinta', partOfSpeech: 'kata benda' },
  { id: 'ie', kana: 'いえ', romaji: 'ie', meaning: 'rumah', partOfSpeech: 'kata benda' },
  { id: 'ue', kana: 'うえ', romaji: 'ue', meaning: 'atas', partOfSpeech: 'kata benda' },
  { id: 'ao', kana: 'あお', romaji: 'ao', meaning: 'biru', partOfSpeech: 'kata benda' },
  // m2 · か
  { id: 'kao', kana: 'かお', romaji: 'kao', meaning: 'wajah', partOfSpeech: 'kata benda' },
  { id: 'aka', kana: 'あか', romaji: 'aka', meaning: 'merah', partOfSpeech: 'kata benda' },
  { id: 'koko', kana: 'ここ', romaji: 'koko', meaning: 'di sini', partOfSpeech: 'kata tunjuk' },
  { id: 'kiku', kana: 'きく', romaji: 'kiku', meaning: 'mendengar; bertanya', partOfSpeech: 'kata kerja' },
  // m3 · さ
  { id: 'asa', kana: 'あさ', romaji: 'asa', meaning: 'pagi', partOfSpeech: 'kata benda' },
  { id: 'kasa', kana: 'かさ', romaji: 'kasa', meaning: 'payung', partOfSpeech: 'kata benda' },
  { id: 'isu', kana: 'いす', romaji: 'isu', meaning: 'kursi', partOfSpeech: 'kata benda' },
  { id: 'soko', kana: 'そこ', romaji: 'soko', meaning: 'di situ', partOfSpeech: 'kata tunjuk' },
  // m5 · カ
  { id: 'kokoa', kana: 'ココア', romaji: 'kokoa', meaning: 'cokelat panas', partOfSpeech: 'kata benda' },
  { id: 'keeki', kana: 'ケーキ', romaji: 'kēki', meaning: 'kue', partOfSpeech: 'kata benda' },
  // m6 · kanji
  { id: 'nihon', kana: 'にほん', kanji: '日本', romaji: 'nihon', meaning: 'Jepang', partOfSpeech: 'kata benda' },
  { id: 'hito', kana: 'ひと', kanji: '人', romaji: 'hito', meaning: 'orang', partOfSpeech: 'kata benda' },
  { id: 'nihonjin', kana: 'にほんじん', kanji: '日本人', romaji: 'nihonjin', meaning: 'orang Jepang', partOfSpeech: 'kata benda' },
  { id: 'watashi', kana: 'わたし', romaji: 'watashi', meaning: 'saya', partOfSpeech: 'kata ganti' },
  // m7 · A1 angka & jam
  { id: 'ichi', kana: 'いち', kanji: '一', romaji: 'ichi', meaning: 'satu', partOfSpeech: 'angka' },
  { id: 'ni', kana: 'に', kanji: '二', romaji: 'ni', meaning: 'dua', partOfSpeech: 'angka' },
  { id: 'san', kana: 'さん', kanji: '三', romaji: 'san', meaning: 'tiga', partOfSpeech: 'angka' },
  { id: 'sanji', kana: 'さんじ', kanji: '三時', romaji: 'sanji', meaning: 'jam tiga', partOfSpeech: 'kata benda' },
  { id: 'ima', kana: 'いま', romaji: 'ima', meaning: 'sekarang', partOfSpeech: 'kata benda' },
  { id: 'shigoto', kana: 'しごと', romaji: 'shigoto', meaning: 'pekerjaan', partOfSpeech: 'kata benda' },
  // m8 · A1 belanja
  { id: 'kore', kana: 'これ', romaji: 'kore', meaning: 'ini', partOfSpeech: 'kata tunjuk' },
  { id: 'nan', kana: 'なん', kanji: '何', romaji: 'nan', meaning: 'apa', partOfSpeech: 'kata tanya' },
  { id: 'ikura', kana: 'いくら', romaji: 'ikura', meaning: 'berapa (harga)', partOfSpeech: 'kata tanya' },
  { id: 'hyakuen', kana: 'ひゃくえん', kanji: 'ひゃく円', romaji: 'hyaku en', meaning: '100 yen', partOfSpeech: 'kata benda' },
  { id: 'kudasai', kana: 'ください', romaji: 'kudasai', meaning: 'tolong beri; saya minta', partOfSpeech: 'ungkapan' },
  // m9 · A2 tempat kerja
  { id: 'kaisha', kana: 'かいしゃ', kanji: '会社', romaji: 'kaisha', meaning: 'perusahaan, kantor', partOfSpeech: 'kata benda' },
  { id: 'isogashii', kana: 'いそがしい', romaji: 'isogashii', meaning: 'sibuk', partOfSpeech: 'kata sifat' },
  { id: 'tetsudau', kana: 'てつだう', romaji: 'tetsudau', meaning: 'membantu', partOfSpeech: 'kata kerja' },
  { id: 'ashita', kana: 'あした', romaji: 'ashita', meaning: 'besok', partOfSpeech: 'kata benda' },
  { id: 'yasumu', kana: 'やすむ', kanji: '休む', romaji: 'yasumu', meaning: 'beristirahat; libur', partOfSpeech: 'kata kerja' },
];

// ---------- Pertemuan ----------
const MEETINGS: Meeting[] = [
  { id: 'm1', code: 'm1', phase: 1, kind: 'materi', title: 'Baris あ', order: 1,
    kanaIds: ids('h', VOWEL), wordIds: ['ai', 'ie', 'ue', 'ao'],
    example: { text: 'あお', romaji: 'ao', meaning: 'biru' } },
  { id: 'm2', code: 'm2', phase: 1, kind: 'materi', title: 'Baris か', order: 2,
    kanaIds: ids('h', KA), wordIds: ['kao', 'aka', 'koko', 'kiku'],
    example: { text: 'あか', romaji: 'aka', meaning: 'merah' } },
  { id: 'm3', code: 'm3', phase: 1, kind: 'materi', title: 'Baris さ', order: 3,
    kanaIds: ids('h', SA), wordIds: ['asa', 'kasa', 'isu', 'soko'],
    example: { text: 'かさ', romaji: 'kasa', meaning: 'payung' } },
  { id: 't1', code: 't1', phase: 1, kind: 'tes', title: 'Mini tes hiragana', order: 4, kanaIds: [], wordIds: [] },
  { id: 'm4', code: 'm4', phase: 2, kind: 'materi', title: 'Baris ア', order: 5,
    kanaIds: ids('k', VOWEL), wordIds: [] },
  { id: 'm5', code: 'm5', phase: 2, kind: 'materi', title: 'Baris カ', order: 6,
    kanaIds: ids('k', KA), wordIds: ['kokoa', 'keeki'],
    example: { text: 'ココア', romaji: 'kokoa', meaning: 'cokelat panas' } },
  { id: 't2', code: 't2', phase: 2, kind: 'tes', title: 'Mini tes katakana', order: 7, kanaIds: [], wordIds: [] },
  // ----- FASE LANJUT (A1–A2) -----
  { id: 'm6', code: 'm6', phase: 3, kind: 'materi', level: 'A1', title: 'A1 · Perkenalan diri', order: 8,
    kanaIds: ['kj-nichi', 'kj-jin'], wordIds: ['watashi', 'nihon', 'hito', 'nihonjin'],
    grammar: [
      { pattern: 'A は B です', meaning: 'A adalah B (kalimat sopan)', example: 'わたしは アユです。', exampleMeaning: 'Saya Ayu.' },
      { pattern: '〜じん', meaning: 'orang (negara) ~', example: 'わたしは インドネシア人です。', reading: 'わたしは インドネシアじんです。', exampleMeaning: 'Saya orang Indonesia.' },
    ] },
  { id: 'm7', code: 'm7', phase: 3, kind: 'materi', level: 'A1', title: 'A1 · Angka & jam', order: 9,
    kanaIds: ['kj-ichi', 'kj-ni', 'kj-san', 'kj-ji'], wordIds: ['ichi', 'ni', 'san', 'sanji', 'ima', 'shigoto'],
    grammar: [
      { pattern: 'いま なんじ ですか', meaning: 'Sekarang jam berapa?', example: 'いま なんじですか。', exampleMeaning: 'Sekarang jam berapa?' },
      { pattern: '〜時 から', meaning: 'mulai jam ~', example: 'しごとは 三時からです。', reading: 'しごとは さんじからです。', exampleMeaning: 'Kerjanya mulai jam tiga.' },
    ] },
  { id: 'm8', code: 'm8', phase: 3, kind: 'materi', level: 'A1', title: 'A1 · Belanja', order: 10,
    kanaIds: ['kj-nan', 'kj-en'], wordIds: ['kore', 'nan', 'ikura', 'hyakuen', 'kudasai'],
    grammar: [
      { pattern: 'これは 何ですか', meaning: 'Ini apa?', example: 'これは 何ですか。', reading: 'これは なんですか。', exampleMeaning: 'Ini apa?' },
      { pattern: '〜を ください', meaning: 'Saya minta ~ / tolong beri ~', example: 'これを ください。', exampleMeaning: 'Saya minta (beli) ini.' },
    ] },
  { id: 'm9', code: 'm9', phase: 3, kind: 'materi', level: 'A2', title: 'A2 · Meminta tolong di tempat kerja', order: 11,
    kanaIds: ['kj-kai', 'kj-kyu'], wordIds: ['kaisha', 'isogashii', 'tetsudau', 'ashita', 'yasumu'],
    grammar: [
      { pattern: '〜て ください', meaning: 'Tolong ~ (permintaan sopan)', example: 'ちょっと てつだって ください。', exampleMeaning: 'Tolong bantu sebentar.' },
      { pattern: '〜ても いいですか', meaning: 'Bolehkah saya ~?', example: 'あした 休んでも いいですか。', reading: 'あした やすんでも いいですか。', exampleMeaning: 'Bolehkah saya libur besok?' },
    ] },
  { id: 't3', code: 't3', phase: 3, kind: 'tes', title: 'Mini tes lanjut A1–A2', order: 12, kanaIds: [], wordIds: [] },
];

export const PHASE_TITLE: Record<number, string> = { 1: 'Hiragana', 2: 'Katakana', 3: 'Lanjut A1–A2' };

/** Nama fase di peta belajar: "FASE 1 · HIRAGANA", "FASE 2 · KATAKANA", "FASE LANJUT · A1–A2". */
export function phaseHeading(phase: number): string {
  return phase === 3 ? 'FASE LANJUT · A1–A2' : `FASE ${phase} · ${(PHASE_TITLE[phase] ?? '').toUpperCase()}`;
}

// ---------- Cerita ----------
const DESU = { text: 'です', romaji: 'desu', meaning: 'adalah (sopan)', type: 'bunpo', note: 'Penutup kalimat sopan.' } as const;
const WA = { text: 'は', romaji: 'wa', meaning: 'penanda topik', type: 'bunpo', note: 'Partikel は dibaca "wa" saat menandai topik.' } as const;

const NE = { text: 'ね', romaji: 'ne', meaning: '…ya, kan?', type: 'bunpo', note: 'Partikel di akhir kalimat untuk mencari persetujuan.' } as const;
const KA_Q = { text: 'か', romaji: 'ka', meaning: 'penanda tanya', type: 'bunpo', note: 'Partikel か di akhir kalimat mengubahnya jadi pertanyaan.' } as const;
const WO = { text: 'を', romaji: 'o', meaning: 'penanda objek', type: 'bunpo', note: 'Partikel を dibaca "o", menandai benda yang dikenai kegiatan.' } as const;
const DOT = { text: '。' } as const;
const COMMA = { text: '、' } as const;

const STORIES: Story[] = [
  {
    id: 's-m1', code: 's-m1', title: 'Rumah Sato-san', part: 1,
    unlockAfterMeetingId: 'm1', highlightMeetingId: 'm1',
    lines: [
      { speaker: 'Sato-san', meaning: 'Ini rumah(ku).', tokens: [
        { text: 'いえ', romaji: 'ie', meaning: 'rumah', type: 'kotoba', wordId: 'ie' }, DESU, DOT] },
      { speaker: 'Ayu', meaning: 'Biru, ya.', tokens: [
        { text: 'あお', romaji: 'ao', meaning: 'biru', type: 'kotoba', wordId: 'ao' }, DESU, NE, DOT] },
      { speaker: 'Sato-san', meaning: 'Bagian atasnya juga biru.', tokens: [
        { text: 'うえ', romaji: 'ue', meaning: 'atas', type: 'kotoba', wordId: 'ue' },
        { text: 'も', romaji: 'mo', meaning: 'juga', type: 'bunpo', note: 'Partikel も = "juga", menggantikan は.' },
        { text: 'あお', romaji: 'ao', meaning: 'biru', type: 'kotoba', wordId: 'ao' }, DESU, DOT] },
      { speaker: 'Ayu', meaning: 'Rumah yang bagus, ya!', tokens: [
        { text: 'いい', romaji: 'ii', meaning: 'bagus, baik', type: 'kotoba' },
        { text: 'いえ', romaji: 'ie', meaning: 'rumah', type: 'kotoba', wordId: 'ie' }, DESU, NE, { text: '！' }] },
    ],
  },
  {
    id: 's-m2', code: 's-m2', title: 'Wajah merah', part: 1,
    unlockAfterMeetingId: 'm2', highlightMeetingId: 'm2',
    lines: [
      { speaker: 'Ayu', meaning: 'Di sini?', tokens: [
        { text: 'ここ', romaji: 'koko', meaning: 'di sini', type: 'kotoba', wordId: 'koko' }, DESU, KA_Q, { text: '？' }] },
      { speaker: 'Sato-san', meaning: 'Ya, di sini.', tokens: [
        { text: 'はい', romaji: 'hai', meaning: 'ya', type: 'kotoba' }, COMMA,
        { text: 'ここ', romaji: 'koko', meaning: 'di sini', type: 'kotoba', wordId: 'koko' }, DESU, DOT] },
      { speaker: 'Sato-san', meaning: 'Wajahmu merah, lho.', tokens: [
        { text: 'かお', romaji: 'kao', meaning: 'wajah', type: 'kotoba', wordId: 'kao' },
        { text: 'が', romaji: 'ga', meaning: 'penanda subjek', type: 'bunpo', note: 'Partikel が menandai siapa/apa yang dibicarakan sifatnya.' },
        { text: 'あかい', romaji: 'akai', meaning: 'merah (kata sifat dari あか)', type: 'kotoba', wordId: 'aka' }, DESU,
        { text: 'よ', romaji: 'yo', meaning: '…lho', type: 'bunpo', note: 'Partikel よ memberi tahu hal baru kepada lawan bicara.' }, DOT] },
      { speaker: 'Ayu', meaning: 'Panas!', tokens: [
        { text: 'あつい', romaji: 'atsui', meaning: 'panas', type: 'kotoba' }, DESU, { text: '！' }] },
    ],
  },
  {
    id: 's1', code: 's1', title: 'Pagi di asrama', part: 1,
    unlockAfterMeetingId: 'm3', highlightMeetingId: 'm3',
    lines: [
      { speaker: 'Sato-san', meaning: 'Selamat pagi!', tokens: [
        { text: 'おはよう', romaji: 'ohayō', meaning: 'selamat pagi (akrab)', type: 'kotoba' }, { text: '！' }] },
      { speaker: 'Ayu', meaning: 'Sudah pagi, ya.', tokens: [
        { text: 'あさ', romaji: 'asa', meaning: 'pagi', type: 'kotoba', wordId: 'asa' }, DESU, NE, DOT] },
      { speaker: 'Sato-san', meaning: 'Payungnya (di mana)?', tokens: [
        { text: 'かさ', romaji: 'kasa', meaning: 'payung', type: 'kotoba', wordId: 'kasa' }, WA, { text: '？' }] },
      { speaker: 'Ayu', meaning: 'Di sini.', tokens: [
        { text: 'ここ', romaji: 'koko', meaning: 'di sini', type: 'kotoba', wordId: 'koko' }, DESU, DOT] },
    ],
  },
  {
    id: 's-m4', code: 's-m4', title: 'Es krim pertama', part: 1,
    unlockAfterMeetingId: 'm4', highlightMeetingId: 'm4',
    lines: [
      { speaker: 'Ayu', meaning: 'Saya minta es krim.', tokens: [
        { text: 'アイス', romaji: 'aisu', meaning: 'es krim', type: 'kotoba' }, COMMA,
        { text: 'ください', romaji: 'kudasai', meaning: 'tolong beri; saya minta', type: 'kotoba' }, DOT] },
      { speaker: 'Penjual', meaning: 'Baik. Ini es krimnya.', tokens: [
        { text: 'はい', romaji: 'hai', meaning: 'ya, baik', type: 'kotoba' }, COMMA,
        { text: 'アイス', romaji: 'aisu', meaning: 'es krim', type: 'kotoba' }, DESU, DOT] },
      { speaker: 'Ayu', meaning: 'Terima kasih!', tokens: [
        { text: 'ありがとう', romaji: 'arigatō', meaning: 'terima kasih (akrab)', type: 'kotoba' }, { text: '！' }] },
    ],
  },
  {
    id: 's-m5', code: 's-m5', title: 'Di kafe', part: 1,
    unlockAfterMeetingId: 'm5', highlightMeetingId: 'm5',
    lines: [
      { speaker: 'Penjual', meaning: 'Selamat datang.', tokens: [
        { text: 'いらっしゃいませ', romaji: 'irasshaimase', meaning: 'selamat datang (di toko)', type: 'kotoba' }, DOT] },
      { speaker: 'Ayu', meaning: 'Saya minta cokelat panas dan kue.', tokens: [
        { text: 'ココア', romaji: 'kokoa', meaning: 'cokelat panas', type: 'kotoba', wordId: 'kokoa' },
        { text: 'と', romaji: 'to', meaning: 'dan', type: 'bunpo', note: 'Partikel と menyambung dua kata benda: A と B = A dan B.' },
        { text: 'ケーキ', romaji: 'kēki', meaning: 'kue', type: 'kotoba', wordId: 'keeki' }, COMMA,
        { text: 'ください', romaji: 'kudasai', meaning: 'tolong beri; saya minta', type: 'kotoba' }, DOT] },
      { speaker: 'Penjual', meaning: 'Cokelatnya panas, lho.', tokens: [
        { text: 'ココア', romaji: 'kokoa', meaning: 'cokelat panas', type: 'kotoba', wordId: 'kokoa' }, WA,
        { text: 'あつい', romaji: 'atsui', meaning: 'panas', type: 'kotoba' }, DESU,
        { text: 'よ', romaji: 'yo', meaning: '…lho', type: 'bunpo', note: 'Partikel よ memberi tahu hal baru kepada lawan bicara.' }, DOT] },
      { speaker: 'Ayu', meaning: 'Ya, tidak apa-apa.', tokens: [
        { text: 'はい', romaji: 'hai', meaning: 'ya', type: 'kotoba' }, COMMA,
        { text: 'だいじょうぶ', romaji: 'daijōbu', meaning: 'tidak apa-apa', type: 'kotoba' }, DESU, DOT] },
    ],
  },
  {
    id: 's2', code: 's2', title: 'Hari pertama di Jepang', part: 1,
    unlockAfterMeetingId: 'm6', highlightMeetingId: 'm6',
    lines: [
      { speaker: 'Sato-san', meaning: 'Apakah ini pertama kali ke Jepang?', tokens: [
        { text: '日本', furigana: 'にほん', romaji: 'nihon', meaning: 'Jepang', type: 'kotoba', wordId: 'nihon' },
        WA,
        { text: 'はじめて', romaji: 'hajimete', meaning: 'pertama kali', type: 'kotoba' },
        DESU,
        { text: 'か', romaji: 'ka', meaning: 'penanda tanya', type: 'bunpo', note: 'Partikel か di akhir kalimat mengubahnya jadi pertanyaan.' },
        { text: '？' }] },
      { speaker: 'Ayu', meaning: 'Ya. Saya orang Indonesia.', tokens: [
        { text: 'はい', romaji: 'hai', meaning: 'ya', type: 'kotoba' }, { text: '。' },
        { text: 'インドネシア', romaji: 'indoneshia', meaning: 'Indonesia', type: 'kotoba' },
        { text: 'の', romaji: 'no', meaning: 'milik / dari', type: 'bunpo', note: 'Partikel の menghubungkan dua kata benda (A の B = B dari A).' },
        { text: '人', furigana: 'ひと', romaji: 'hito', meaning: 'orang', type: 'kotoba', wordId: 'hito' },
        DESU, { text: '。' }] },
      { speaker: 'Sato-san', meaning: 'Mohon kerja samanya.', tokens: [
        { text: 'よろしく', romaji: 'yoroshiku', meaning: 'mohon bantuannya', type: 'kotoba' },
        { text: 'おねがいします', romaji: 'onegaishimasu', meaning: 'saya mohon', type: 'kotoba' }, { text: '。' }] },
    ],
  },
  {
    id: 's3', code: 's3', title: 'Jam berapa sekarang?', part: 1,
    unlockAfterMeetingId: 'm7', highlightMeetingId: 'm7',
    lines: [
      { speaker: 'Ayu', meaning: 'Sekarang jam berapa?', tokens: [
        { text: 'いま', romaji: 'ima', meaning: 'sekarang', type: 'kotoba', wordId: 'ima' },
        { text: 'なんじ', romaji: 'nanji', meaning: 'jam berapa', type: 'kotoba' }, DESU, KA_Q, { text: '？' }] },
      { speaker: 'Sato-san', meaning: 'Jam tiga.', tokens: [
        { text: '三時', furigana: 'さんじ', romaji: 'sanji', meaning: 'jam tiga', type: 'kotoba', wordId: 'sanji' }, DESU, DOT] },
      { speaker: 'Ayu', meaning: 'Eh! Kerjanya mulai jam tiga!', tokens: [
        { text: 'え', romaji: 'e', meaning: 'eh! (kaget)', type: 'kotoba' }, { text: '！' },
        { text: 'しごと', romaji: 'shigoto', meaning: 'pekerjaan', type: 'kotoba', wordId: 'shigoto' }, WA,
        { text: '三時', furigana: 'さんじ', romaji: 'sanji', meaning: 'jam tiga', type: 'kotoba', wordId: 'sanji' },
        { text: 'から', romaji: 'kara', meaning: 'mulai, dari', type: 'bunpo', note: 'から setelah waktu = mulai jam itu.' }, DESU, { text: '！' }] },
      { speaker: 'Sato-san', meaning: 'Ayo cepat!', tokens: [
        { text: 'いそいで', romaji: 'isoide', meaning: 'cepat! (bergegaslah)', type: 'kotoba' }, { text: '！' }] },
    ],
  },
  {
    id: 's4', code: 's4', title: 'Di minimarket', part: 1,
    unlockAfterMeetingId: 'm8', highlightMeetingId: 'm8',
    lines: [
      { speaker: 'Ayu', meaning: 'Ini apa?', tokens: [
        { text: 'これ', romaji: 'kore', meaning: 'ini', type: 'kotoba', wordId: 'kore' }, WA,
        { text: '何', furigana: 'なん', romaji: 'nan', meaning: 'apa', type: 'kotoba', wordId: 'nan' }, DESU, KA_Q, { text: '？' }] },
      { speaker: 'Penjual', meaning: 'Ini onigiri.', tokens: [
        { text: 'おにぎり', romaji: 'onigiri', meaning: 'nasi kepal', type: 'kotoba' }, DESU, DOT] },
      { speaker: 'Ayu', meaning: 'Berapa harganya?', tokens: [
        { text: 'いくら', romaji: 'ikura', meaning: 'berapa (harga)', type: 'kotoba', wordId: 'ikura' }, DESU, KA_Q, { text: '？' }] },
      { speaker: 'Penjual', meaning: '100 yen.', tokens: [
        { text: 'ひゃく円', furigana: 'ひゃくえん', romaji: 'hyaku en', meaning: '100 yen', type: 'kotoba', wordId: 'hyakuen' }, DESU, DOT] },
      { speaker: 'Ayu', meaning: 'Kalau begitu, saya beli ini.', tokens: [
        { text: 'じゃあ', romaji: 'jā', meaning: 'kalau begitu', type: 'kotoba' }, COMMA,
        { text: 'これ', romaji: 'kore', meaning: 'ini', type: 'kotoba', wordId: 'kore' }, WO,
        { text: 'ください', romaji: 'kudasai', meaning: 'tolong beri; saya minta', type: 'kotoba', wordId: 'kudasai' }, DOT] },
    ],
  },
  {
    id: 's5', code: 's5', title: 'Hari sibuk di kantor', part: 1,
    unlockAfterMeetingId: 'm9', highlightMeetingId: 'm9',
    lines: [
      { speaker: 'Tanaka-san', meaning: 'Hari ini kantor sibuk.', tokens: [
        { text: 'きょう', romaji: 'kyō', meaning: 'hari ini', type: 'kotoba' }, COMMA,
        { text: '会社', furigana: 'かいしゃ', romaji: 'kaisha', meaning: 'perusahaan, kantor', type: 'kotoba', wordId: 'kaisha' }, WA,
        { text: 'いそがしい', romaji: 'isogashii', meaning: 'sibuk', type: 'kotoba', wordId: 'isogashii' }, DESU, DOT] },
      { speaker: 'Tanaka-san', meaning: 'Tolong bantu sebentar.', tokens: [
        { text: 'ちょっと', romaji: 'chotto', meaning: 'sebentar, sedikit', type: 'kotoba' },
        { text: 'てつだって', romaji: 'tetsudatte', meaning: 'bantu (bentuk て dari てつだう)', type: 'kotoba', wordId: 'tetsudau' },
        { text: 'ください', romaji: 'kudasai', meaning: 'tolong…', type: 'bunpo', note: 'Kata kerja bentuk て + ください = permintaan sopan "tolong ~".' }, DOT] },
      { speaker: 'Ayu', meaning: 'Baik, saya mengerti.', tokens: [
        { text: 'はい', romaji: 'hai', meaning: 'ya, baik', type: 'kotoba' }, COMMA,
        { text: 'わかりました', romaji: 'wakarimashita', meaning: 'saya mengerti', type: 'kotoba' }, DOT] },
      { speaker: 'Ayu', meaning: 'Maaf, bolehkah saya libur besok?', tokens: [
        { text: 'すみません', romaji: 'sumimasen', meaning: 'maaf, permisi', type: 'kotoba' }, COMMA,
        { text: 'あした', romaji: 'ashita', meaning: 'besok', type: 'kotoba', wordId: 'ashita' },
        { text: '休んで', furigana: 'やすんで', romaji: 'yasunde', meaning: 'libur (bentuk て dari 休む)', type: 'kotoba', wordId: 'yasumu' },
        { text: 'も いいですか', romaji: 'mo ii desu ka', meaning: 'bolehkah…?', type: 'bunpo', note: 'Kata kerja bentuk て + も いいですか = meminta izin "bolehkah saya ~?".' }, { text: '？' }] },
      { speaker: 'Tanaka-san', meaning: 'Boleh.', tokens: [
        { text: 'いいですよ', romaji: 'ii desu yo', meaning: 'boleh', type: 'kotoba' }, DOT] },
    ],
  },
];

// ---------- Simulasi JFT-Basic: 12 soal, 4 bagian, 15 menit ----------
const JFT_SET: QuestionSet = {
  id: 'jft-sim-1',
  exam: 'JFT',
  title: 'Simulasi JFT-Basic 1',
  minutes: 15,
  sections: ['Huruf & kosakata', 'Percakapan & ekspresi', 'Mendengar', 'Membaca'],
  questions: [
    { id: 'q1', section: 0, prompt: 'Bacaan yang benar:', textJp: 'かさ', options: ['sake', 'kasa', 'kusa', 'sasa'], answerIndex: 1,
      explanation: 'か = ka, さ = sa → kasa (payung).' },
    { id: 'q2', section: 0, prompt: 'Arti kata ini:', textJp: 'あさ', options: ['pagi', 'malam', 'payung', 'kursi'], answerIndex: 0,
      explanation: 'あさ (asa) artinya pagi.' },
    { id: 'q3', section: 0, prompt: 'Cara baca kanji ini:', textJp: '日本', options: ['ひと', 'にちよう', 'にほん', 'ほんじつ'], answerIndex: 2,
      explanation: '日本 dibaca にほん (nihon), artinya Jepang.' },
    { id: 'q4', section: 1, prompt: 'Pilih jawaban B yang tepat.', textJp: 'A：おはようございます。\nB：（　　）',
      options: ['こんばんは。', 'おはようございます。', 'さようなら。', 'いただきます。'], answerIndex: 1,
      explanation: 'Salam pagi dibalas dengan salam pagi juga.' },
    { id: 'q5', section: 1, prompt: 'Ucapan saat bertemu seseorang untuk pertama kali:',
      options: ['おやすみなさい。', 'ごちそうさま。', 'はじめまして。', 'いってきます。'], answerIndex: 2,
      explanation: 'はじめまして = senang berkenalan (pertemuan pertama).' },
    { id: 'q6', section: 1, prompt: 'Ucapan untuk berterima kasih:',
      options: ['ごめんなさい。', 'ありがとうございます。', 'おはようございます。', 'さようなら。'], answerIndex: 1,
      explanation: 'ありがとうございます = terima kasih (sopan).' },
    { id: 'q7', section: 2, prompt: 'Dengarkan, lalu pilih artinya.', audioText: 'かさ',
      options: ['pagi', 'kursi', 'payung', 'wajah'], answerIndex: 2, explanation: 'Yang dibacakan: かさ (kasa) = payung.' },
    { id: 'q8', section: 2, prompt: 'Dengarkan, lalu pilih artinya.', audioText: 'ここです',
      options: ['Di situ.', 'Di sini.', 'Pagi.', 'Payung.'], answerIndex: 1, explanation: 'ここです (koko desu) = di sini.' },
    { id: 'q9', section: 2, prompt: 'Dengarkan, lalu pilih artinya.', audioText: 'にほんじんです',
      options: ['Orang Indonesia.', 'Jepang.', 'Orang Jepang.', 'Orang.'], answerIndex: 2,
      explanation: 'にほんじん (nihonjin) = orang Jepang.' },
    { id: 'q10', section: 3, prompt: 'Apa arti kalimat ini?', textJp: 'わたしは インドネシアじんです。',
      options: ['Saya orang Jepang.', 'Saya orang Indonesia.', 'Saya di Indonesia.', 'Ini Indonesia.'], answerIndex: 1,
      explanation: 'わたし = saya, インドネシアじん = orang Indonesia.' },
    { id: 'q11', section: 3, prompt: 'Apa arti kalimat ini?', textJp: 'いすは あそこです。',
      options: ['Kursi ada di sini.', 'Ini kursi.', 'Kursi ada di sana.', 'Payung ada di sana.'], answerIndex: 2,
      explanation: 'いす = kursi, あそこ = di sana.' },
    { id: 'q12', section: 3, prompt: 'Apa arti kalimat ini?', textJp: 'あさ 9じに きます。',
      options: ['Datang jam 9 pagi.', 'Pulang jam 9 pagi.', 'Datang jam 9 malam.', 'Pergi jam 9 malam.'], answerIndex: 0,
      explanation: 'あさ = pagi, 9じ = jam 9, きます = datang.' },
  ],
};

// ---------- Gabungkan ----------
const byId = <T extends { id: string }>(list: T[]): Record<string, T> =>
  Object.fromEntries(list.map((x) => [x.id, x]));

export const BUNDLED_CONTENT: AppContent = {
  version: 0, // 0 = bawaan; konten dari server selalu > 0
  kana: byId(KANA_LIST),
  words: byId(WORD_LIST),
  meetings: [...MEETINGS].sort((a, b) => a.order - b.order),
  stories: STORIES,
  questionSets: [JFT_SET],
};