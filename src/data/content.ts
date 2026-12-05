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
  { id: 'm6', code: 'm6', phase: 3, kind: 'materi', title: '日・人', order: 8,
    kanaIds: ['kj-nichi', 'kj-jin'], wordIds: ['nihon', 'hito', 'nihonjin'],
    example: { text: '日本人', romaji: 'nihonjin', meaning: 'orang Jepang' } },
];

export const PHASE_TITLE: Record<number, string> = { 1: 'Hiragana', 2: 'Katakana', 3: 'Kanji' };

// ---------- Cerita ----------
const DESU = { text: 'です', romaji: 'desu', meaning: 'adalah (sopan)', type: 'bunpo', note: 'Penutup kalimat sopan.' } as const;
const WA = { text: 'は', romaji: 'wa', meaning: 'penanda topik', type: 'bunpo', note: 'Partikel は dibaca "wa" saat menandai topik.' } as const;

const STORIES: Story[] = [
  {
    id: 's1', code: 's1', title: 'Pagi di asrama', part: 1,
    unlockAfterMeetingId: 'm3', highlightMeetingId: 'm3',
    lines: [
      { speaker: 'Sato-san', meaning: 'Selamat pagi!', tokens: [
        { text: 'おはよう', romaji: 'ohayō', meaning: 'selamat pagi (akrab)', type: 'kotoba' }, { text: '！' }] },
      { speaker: 'Ayu', meaning: 'Sudah pagi, ya.', tokens: [
        { text: 'あさ', romaji: 'asa', meaning: 'pagi', type: 'kotoba', wordId: 'asa' },
        DESU,
        { text: 'ね', romaji: 'ne', meaning: '…ya, kan?', type: 'bunpo', note: 'Partikel di akhir kalimat untuk mencari persetujuan.' },
        { text: '。' }] },
      { speaker: 'Sato-san', meaning: 'Payungnya (di mana)?', tokens: [
        { text: 'かさ', romaji: 'kasa', meaning: 'payung', type: 'kotoba', wordId: 'kasa' }, WA, { text: '？' }] },
      { speaker: 'Ayu', meaning: 'Di sini.', tokens: [
        { text: 'ここ', romaji: 'koko', meaning: 'di sini', type: 'kotoba', wordId: 'koko' }, DESU, { text: '。' }] },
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