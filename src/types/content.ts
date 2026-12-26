// Bentuk data KONTEN yang dipakai di dalam aplikasi.
// Konten ini berasal dari salah satu sumber:
//   1. konten bawaan (src/data/content.ts) → dipakai saat offline / backend belum ada
//   2. konten dari server (dikelola admin) → diubah dari DTO oleh contentMapper (Langkah 4)
// Layar dan logika hanya mengenal tipe di file ini, bukan bentuk JSON server.

export type ExamType = 'JFT' | 'N4';
export type Script = 'hiragana' | 'katakana' | 'kanji';

export type Kana = {
  id: string;          // id tetap dari database, contoh "h-sa"
  char: string;        // huruf / kanji, contoh "さ"
  romaji: string;      // contoh "sa"
  meaning?: string;    // arti (untuk kanji)
  script: Script;
};

export type Word = {
  id: string;
  kana: string;        // tulisan kana
  kanji?: string;      // tulisan kanji (jika ada)
  romaji: string;
  meaning: string;     // arti bahasa Indonesia (diisi manual)
  partOfSpeech: string;
};

export type Meeting = {
  id: string;
  code: string;        // kode tampilan: "m1", "t1", ...
  phase: 1 | 2 | 3;
  kind: 'materi' | 'tes';
  title: string;
  order: number;       // urutan belajar
  kanaIds: string[];   // huruf/kanji baru
  wordIds: string[];   // kosakata baru
  example?: { text: string; romaji: string; meaning: string };
  /** v6.1: level CEFR untuk Fase Lanjut ("A1" / "A2"). */
  level?: 'A1' | 'A2';
  /** v6.1: pola kalimat yang dikenalkan di materi dasar (Fase Lanjut). */
  grammar?: GrammarPoint[];
};

/** v6.1: satu pola kalimat di materi dasar, dengan contoh yang bisa didengar. */
export type GrammarPoint = {
  pattern: string;        // "A は B です"
  meaning: string;        // "A adalah B"
  example: string;        // kalimat contoh (boleh berkanji)
  reading?: string;       // bacaan kana untuk suara (jika contoh memakai kanji)
  exampleMeaning: string; // arti contoh
};

export type StoryToken = {
  text: string;                  // teks yang tampil
  furigana?: string;             // bacaan di atas kanji
  romaji?: string;
  meaning?: string;              // arti singkat
  type?: 'kotoba' | 'bunpo';     // kuning = kotoba, biru = bunpo
  wordId?: string;               // tersambung ke kartu kosakata
  note?: string;                 // penjelasan tata bahasa
};

/** Satu kalimat alternatif untuk situasi tertentu (tab "Alternatif" di papan Detail). */
export type StoryAlternative = {
  situation: string;             // "Ke senior / atasan"
  tone: 'santai' | 'sopan' | 'netral' | 'kaget';
  text: string;                  // kalimat Jepang
  romaji: string;
  meaning: string;
  note?: string;                 // kapan dipakai / bedanya
};

/** Panduan satu kalimat cerita (papan Detail): penjelasan, pola, alternatif, budaya. */
export type StoryGuide = {
  explain: string;                               // penjelasan maksud kalimat
  pattern?: { rule: string; examples: string };  // pola kalimat + contoh
  alternatives?: StoryAlternative[];
  culture?: { title: string; body: string }[];
};

export type StoryLine = {
  speaker: string;
  meaning: string;               // arti satu kalimat
  tokens: StoryToken[];
  guide?: StoryGuide;            // opsional; jika kosong dipakai panduan bawaan (data/storyGuides.ts)
};

export type Story = {
  id: string;
  code: string;                  // "s1"
  title: string;
  part: number;
  unlockAfterMeetingId: string;  // terbuka setelah pertemuan ini selesai
  highlightMeetingId: string;    // huruf dari pertemuan ini diberi warna merah
  illustrationUrl?: string;
  lines: StoryLine[];
};

export type Question = {
  id: string;
  section: number;               // indeks bagian (0..3 untuk JFT)
  prompt: string;
  textJp?: string;               // teks Jepang yang ditampilkan
  audioText?: string;            // dibacakan TTS (soal mendengar)
  audioUrl?: string;             // atau file audio dari admin
  options: string[];
  answerIndex: number;
  explanation?: string;          // pembahasan (premium)
};

export type QuestionSet = {
  id: string;
  exam: ExamType;
  title: string;
  minutes: number;
  sections: string[];
  questions: Question[];
};

export type AppContent = {
  version: number;               // 0 = konten bawaan
  kana: Record<string, Kana>;
  words: Record<string, Word>;
  meetings: Meeting[];           // sudah urut berdasarkan `order`
  stories: Story[];
  questionSets: QuestionSet[];
};