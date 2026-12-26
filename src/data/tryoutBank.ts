// BANK SOAL TRYOUT (v6) — dipakai Simulasi Tes per jenis (lib/tryout.ts).
// Soal juga diambil otomatis dari konten (kosakata, cerita, soal simulasi), jadi bank ini
// cukup berisi bahan tambahan supaya tiap tryout punya 10 soal.

/** Kalimat untuk tryout MENYUSUN KATA: potongan sudah dalam urutan benar. */
export const SUSUN_BANK: { chunks: string[]; meaning: string }[] = [
  { chunks: ['わたし', 'は', 'インドネシアじん', 'です。'], meaning: 'Saya orang Indonesia.' },
  { chunks: ['これ', 'は', 'わたし', 'の', 'かさ', 'です。'], meaning: 'Ini payung saya.' },
  { chunks: ['えき', 'は', 'どこ', 'ですか。'], meaning: 'Stasiunnya di mana?' },
  { chunks: ['あさ', '9じ', 'に', 'きます。'], meaning: 'Saya datang jam 9 pagi.' },
  { chunks: ['いす', 'は', 'あそこ', 'です。'], meaning: 'Kursinya di sana.' },
  { chunks: ['まいにち', 'にほんご', 'を', 'べんきょうします。'], meaning: 'Setiap hari saya belajar bahasa Jepang.' },
  { chunks: ['ともだち', 'と', 'えいが', 'を', 'みました。'], meaning: 'Saya menonton film bersama teman.' },
  { chunks: ['しごと', 'は', 'なんじ', 'から', 'ですか。'], meaning: 'Kerjanya mulai jam berapa?' },
  { chunks: ['きょう', 'は', 'いい', 'てんき', 'ですね。'], meaning: 'Hari ini cuacanya bagus, ya.' },
  { chunks: ['コーヒー', 'を', 'のみます', 'か。'], meaning: 'Mau minum kopi?' },
];

/** Ungkapan untuk tryout MENDENGARKAN: dibacakan suara Jepang, pilih artinya. */
export const LISTEN_BANK: { text: string; meaning: string }[] = [
  { text: 'おはようございます', meaning: 'Selamat pagi' },
  { text: 'こんにちは', meaning: 'Selamat siang' },
  { text: 'こんばんは', meaning: 'Selamat malam' },
  { text: 'ありがとうございます', meaning: 'Terima kasih' },
  { text: 'すみません', meaning: 'Permisi / maaf' },
  { text: 'はじめまして', meaning: 'Senang berkenalan' },
  { text: 'よろしくおねがいします', meaning: 'Mohon kerja samanya' },
  { text: 'いただきます', meaning: 'Selamat makan' },
  { text: 'おつかれさまです', meaning: 'Terima kasih atas kerja kerasnya' },
  { text: 'しつれいします', meaning: 'Permisi (masuk/pamit)' },
];