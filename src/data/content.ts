export type Kana = {
    ch: string;
    ro: string;
    arti?: string;
};

export type Word = {
    id: string;
    kana: string;
    kanji?: string;
    ro: string;
    arti: string;
    jenis: string;
}

export type Meeting = {
    id: string;
    fase: 1 | 2 | 3;
    kind: 'materi' | 'tes';
    title: string;
    kana: Kana[];
    words: string[];
    contoh?: {
        text: string;
        ro: string;
        arti: string;
    };
};

export type Token = {
    t: string;
    r?: string;
    ro?: string;
    m?: string;
    k?: 'kotoba' | 'bunpo';
    w?: string;
    note?: string;
};

export type StoryLine = {
    who: string;
    tokens: Token[];
    arti: string;
};

export type Story = {
    id: string;
    title: string;
    part: number;
    afterMeeting: string;
    highlightFrom: string;
    lines: StoryLine[];
};

export const WORDS: Record<string, Word> = {
  // m1 · あ
  ai: { id: 'ai', kana: 'あい', ro: 'ai', arti: 'cinta', jenis: 'kata benda' },
  ie: { id: 'ie', kana: 'いえ', ro: 'ie', arti: 'rumah', jenis: 'kata benda' },
  ue: { id: 'ue', kana: 'うえ', ro: 'ue', arti: 'atas', jenis: 'kata benda' },
  ao: { id: 'ao', kana: 'あお', ro: 'ao', arti: 'biru', jenis: 'kata benda' },
  // m2 · か
  kao: { id: 'kao', kana: 'かお', ro: 'kao', arti: 'wajah', jenis: 'kata benda' },
  aka: { id: 'aka', kana: 'あか', ro: 'aka', arti: 'merah', jenis: 'kata benda' },
  koko: { id: 'koko', kana: 'ここ', ro: 'koko', arti: 'di sini', jenis: 'kata tunjuk' },
  kiku: { id: 'kiku', kana: 'きく', ro: 'kiku', arti: 'mendengar; bertanya', jenis: 'kata kerja' },
  // m3 · さ
  asa: { id: 'asa', kana: 'あさ', ro: 'asa', arti: 'pagi', jenis: 'kata benda' },
  kasa: { id: 'kasa', kana: 'かさ', ro: 'kasa', arti: 'payung', jenis: 'kata benda' },
  isu: { id: 'isu', kana: 'いす', ro: 'isu', arti: 'kursi', jenis: 'kata benda' },
  soko: { id: 'soko', kana: 'そこ', ro: 'soko', arti: 'di situ', jenis: 'kata tunjuk' },
  // m5 · カ
  kokoa: { id: 'kokoa', kana: 'ココア', ro: 'kokoa', arti: 'cokelat panas', jenis: 'kata benda' },
  keeki: { id: 'keeki', kana: 'ケーキ', ro: 'kēki', arti: 'kue', jenis: 'kata benda' },
  // m6 · kanji
  nihon: { id: 'nihon', kana: 'にほん', kanji: '日本', ro: 'nihon', arti: 'Jepang', jenis: 'kata benda' },
  hito: { id: 'hito', kana: 'ひと', kanji: '人', ro: 'hito', arti: 'orang', jenis: 'kata benda' },
  nihonjin: { id: 'nihonjin', kana: 'にほんじん', kanji: '日本人', ro: 'nihonjin', arti: 'orang Jepang', jenis: 'kata benda' },
};

const row = (s: string, r: string[]): Kana[] => [...s].map((ch, i) => ({ ch, ro: r[i] }));
const V = ['a', 'i', 'u', 'e', 'o'];
const K = ['ka', 'ki', 'ku', 'ke', 'ko'];
const S = ['sa', 'shi', 'su', 'se', 'so'];

export const MEETINGS: Meeting[] = [
  { id: 'm1', fase: 1, kind: 'materi', title: 'Baris あ', kana: row('あいうえお', V), words: ['ai', 'ie', 'ue', 'ao'],
    contoh: { text: 'あお', ro: 'ao', arti: 'biru' } },
  { id: 'm2', fase: 1, kind: 'materi', title: 'Baris か', kana: row('かきくけこ', K), words: ['kao', 'aka', 'koko', 'kiku'],
    contoh: { text: 'あか', ro: 'aka', arti: 'merah' } },
  { id: 'm3', fase: 1, kind: 'materi', title: 'Baris さ', kana: row('さしすせそ', S), words: ['asa', 'kasa', 'isu', 'soko'],
    contoh: { text: 'かさ', ro: 'kasa', arti: 'payung' } },
  { id: 't1', fase: 1, kind: 'tes', title: 'Mini tes hiragana', kana: [], words: [] },
  { id: 'm4', fase: 2, kind: 'materi', title: 'Baris ア', kana: row('アイウエオ', V), words: [] },
  { id: 'm5', fase: 2, kind: 'materi', title: 'Baris カ', kana: row('カキクケコ', K), words: ['kokoa', 'keeki'],
    contoh: { text: 'ココア', ro: 'kokoa', arti: 'cokelat panas' } },
  { id: 't2', fase: 2, kind: 'tes', title: 'Mini tes katakana', kana: [], words: [] },
  { id: 'm6', fase: 3, kind: 'materi', title: '日・人',
    kana: [{ ch: '日', ro: 'nichi / hi', arti: 'hari, matahari' }, { ch: '人', ro: 'jin / hito', arti: 'orang' }],
    words: ['nihon', 'hito', 'nihonjin'],
    contoh: { text: '日本人', ro: 'nihonjin', arti: 'orang Jepang' } },
];

export const FASE_TITLE: Record<number, string> = { 1: 'Hiragana', 2: 'Katakana', 3: 'Kanji' };

export const STORIES: Story[] = [
  {
    id: 's1', title: 'Pagi di asrama', part: 1, afterMeeting: 'm3', highlightFrom: 'm3',
    lines: [
      { who: 'Sato-san', arti: 'Selamat pagi!', tokens: [
        { t: 'おはよう', ro: 'ohayō', m: 'selamat pagi (akrab)', k: 'kotoba' }, { t: '！' }] },
      { who: 'Ayu', arti: 'Sudah pagi, ya.', tokens: [
        { t: 'あさ', ro: 'asa', m: 'pagi', k: 'kotoba', w: 'asa' },
        { t: 'です', ro: 'desu', m: 'adalah (sopan)', k: 'bunpo', note: 'Penutup kalimat sopan.' },
        { t: 'ね', ro: 'ne', m: '…ya, kan?', k: 'bunpo', note: 'Partikel di akhir kalimat untuk mencari persetujuan.' },
        { t: '。' }] },
      { who: 'Sato-san', arti: 'Payungnya (di mana)?', tokens: [
        { t: 'かさ', ro: 'kasa', m: 'payung', k: 'kotoba', w: 'kasa' },
        { t: 'は', ro: 'wa', m: 'penanda topik', k: 'bunpo', note: 'Partikel は dibaca "wa" saat menandai topik.' },
        { t: '？' }] },
      { who: 'Ayu', arti: 'Di sini.', tokens: [
        { t: 'ここ', ro: 'koko', m: 'di sini', k: 'kotoba', w: 'koko' },
        { t: 'です', ro: 'desu', m: 'adalah (sopan)', k: 'bunpo', note: 'Penutup kalimat sopan.' },
        { t: '。' }] },
    ],
  },
  {
    id: 's2', title: 'Hari pertama di Jepang', part: 1, afterMeeting: 'm6', highlightFrom: 'm6',
    lines: [
      { who: 'Sato-san', arti: 'Apakah ini pertama kali ke Jepang?', tokens: [
        { t: '日本', r: 'にほん', ro: 'nihon', m: 'Jepang', k: 'kotoba', w: 'nihon' },
        { t: 'は', ro: 'wa', m: 'penanda topik', k: 'bunpo', note: 'Partikel は dibaca "wa" saat menandai topik.' },
        { t: 'はじめて', ro: 'hajimete', m: 'pertama kali', k: 'kotoba' },
        { t: 'です', ro: 'desu', m: 'adalah (sopan)', k: 'bunpo' },
        { t: 'か', ro: 'ka', m: 'penanda tanya', k: 'bunpo', note: 'Partikel か di akhir kalimat mengubahnya jadi pertanyaan.' },
        { t: '？' }] },
      { who: 'Ayu', arti: 'Ya. Saya orang Indonesia.', tokens: [
        { t: 'はい', ro: 'hai', m: 'ya', k: 'kotoba' }, { t: '。' },
        { t: 'インドネシア', ro: 'indoneshia', m: 'Indonesia', k: 'kotoba' },
        { t: 'の', ro: 'no', m: 'milik / dari', k: 'bunpo', note: 'Partikel の menghubungkan dua kata benda (A の B = B dari A).' },
        { t: '人', r: 'ひと', ro: 'hito', m: 'orang', k: 'kotoba', w: 'hito' },
        { t: 'です', ro: 'desu', m: 'adalah (sopan)', k: 'bunpo' }, { t: '。' }] },
      { who: 'Sato-san', arti: 'Mohon kerja samanya.', tokens: [
        { t: 'よろしく', ro: 'yoroshiku', m: 'mohon bantuannya', k: 'kotoba' },
        { t: 'おねがいします', ro: 'onegaishimasu', m: 'saya mohon', k: 'kotoba' }, { t: '。' }] },
    ],
  },
];

export type Question = {
  id: string;
  section: 0 | 1 | 2 | 3;
  prompt: string;
  jp?: string;
  audio?: string;
  options: string[];
  answer: number;
};

export const JFT_SECTIONS = ['Huruf & kosakata', 'Percakapan & ekspresi', 'Mendengar', 'Membaca'];
export const JFT_MINUTES = 15;

export const SIMULASI_JFT: Question[] = [
  { id: 'q1', section: 0, prompt: 'Bacaan yang benar:', jp: 'かさ', options: ['sake', 'kasa', 'kusa', 'sasa'], answer: 1 },
  { id: 'q2', section: 0, prompt: 'Arti kata ini:', jp: 'あさ', options: ['pagi', 'malam', 'payung', 'kursi'], answer: 0 },
  { id: 'q3', section: 0, prompt: 'Cara baca kanji ini:', jp: '日本', options: ['ひと', 'にちよう', 'にほん', 'ほんじつ'], answer: 2 },
  { id: 'q4', section: 1, prompt: 'Pilih jawaban B yang tepat.', jp: 'A：おはようございます。\nB：（　　）',
    options: ['こんばんは。', 'おはようございます。', 'さようなら。', 'いただきます。'], answer: 1 },
  { id: 'q5', section: 1, prompt: 'Ucapan saat bertemu seseorang untuk pertama kali:',
    options: ['おやすみなさい。', 'ごちそうさま。', 'はじめまして。', 'いってきます。'], answer: 2 },
  { id: 'q6', section: 1, prompt: 'Ucapan untuk berterima kasih:',
    options: ['ごめんなさい。', 'ありがとうございます。', 'おはようございます。', 'さようなら。'], answer: 1 },
  { id: 'q7', section: 2, prompt: 'Dengarkan, lalu pilih artinya.', audio: 'かさ', options: ['pagi', 'kursi', 'payung', 'wajah'], answer: 2 },
  { id: 'q8', section: 2, prompt: 'Dengarkan, lalu pilih artinya.', audio: 'ここです', options: ['Di situ.', 'Di sini.', 'Pagi.', 'Payung.'], answer: 1 },
  { id: 'q9', section: 2, prompt: 'Dengarkan, lalu pilih artinya.', audio: 'にほんじんです', options: ['Orang Indonesia.', 'Jepang.', 'Orang Jepang.', 'Orang.'], answer: 2 },
  { id: 'q10', section: 3, prompt: 'Apa arti kalimat ini?', jp: 'わたしは インドネシアじんです。',
    options: ['Saya orang Jepang.', 'Saya orang Indonesia.', 'Saya di Indonesia.', 'Ini Indonesia.'], answer: 1 },
  { id: 'q11', section: 3, prompt: 'Apa arti kalimat ini?', jp: 'いすは あそこです。',
    options: ['Kursi ada di sini.', 'Ini kursi.', 'Kursi ada di sana.', 'Payung ada di sana.'], answer: 2 },
  { id: 'q12', section: 3, prompt: 'Apa arti kalimat ini?', jp: 'あさ 9じに きます。',
    options: ['Datang jam 9 pagi.', 'Pulang jam 9 pagi.', 'Datang jam 9 malam.', 'Pergi jam 9 malam.'], answer: 0 },
];