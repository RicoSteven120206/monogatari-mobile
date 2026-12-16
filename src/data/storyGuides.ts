import type { Story, StoryGuide } from '@/types/content';

export const STORY_GUIDES: Record<string, StoryGuide> = {
  // ---------- s1 · Pagi di asrama ----------
  's1:0': {
    explain: 'Sato-san menyapa Ayu di pagi hari. おはよう adalah sapaan pagi yang akrab, dipakai ke teman atau orang yang sudah dekat.',
    pattern: { rule: 'おはよう (akrab) → おはようございます (sopan)', examples: 'Ke teman: おはよう · ke senior/atasan: おはようございます' },
    alternatives: [
      { situation: 'Ke senior / atasan', tone: 'sopan', text: 'おはようございます。', romaji: 'ohayō gozaimasu', meaning: 'Selamat pagi.', note: 'Untuk senior, atasan, atau orang yang baru dikenal.' },
      { situation: 'Ke teman dekat', tone: 'santai', text: 'おはよー！', romaji: 'ohayō!', meaning: 'Pagi~!', note: 'Versi sangat santai, hanya ke teman dekat.' },
      { situation: 'Siang hari', tone: 'netral', text: 'こんにちは。', romaji: 'konnichiwa', meaning: 'Selamat siang.', note: 'Dipakai mulai sekitar jam 10–11 siang.' },
      { situation: 'Sore / malam', tone: 'netral', text: 'こんばんは。', romaji: 'konbanwa', meaning: 'Selamat malam.' },
    ],
    culture: [
      { title: 'Menyapa duluan', body: 'Di asrama dan tempat kerja Jepang, menyapa lebih dulu dianggap sopan, terutama ke orang yang lebih senior.' },
      { title: 'Sapaan saat mulai shift', body: 'Banyak tempat kerja memakai おはようございます saat mulai shift, walaupun shiftnya siang atau malam.' },
    ],
  },
  's1:1': {
    explain: 'Ayu mengomentari hal yang sama-sama dirasakan Sato-san: hari sudah pagi. Akhiran ね membuat kalimat terdengar ramah, seperti mengajak setuju: "…ya."',
    pattern: { rule: '[kata benda] + ですね = "…ya"', examples: 'かさですね = payung, ya · ここですね = di sini, ya' },
    alternatives: [
      { situation: 'Ke teman · santai', tone: 'santai', text: 'あさだね。', romaji: 'asa da ne', meaning: 'Udah pagi, ya.', note: 'です diganti だ supaya lebih akrab. Jangan dipakai ke atasan.' },
      { situation: 'Ke senior / atasan · sopan', tone: 'sopan', text: 'おはようございます。', romaji: 'ohayō gozaimasu', meaning: 'Selamat pagi.', note: 'Sapa dulu sebelum mengobrol. Wajib di tempat kerja.' },
      { situation: 'Mengomentari cuaca', tone: 'netral', text: 'いいてんきですね。', romaji: 'ii tenki desu ne', meaning: 'Cuacanya bagus, ya.' },
      { situation: 'Kaget, baru bangun', tone: 'kaget', text: 'もうあさですか？', romaji: 'mō asa desu ka', meaning: 'Sudah pagi?', note: 'ね diganti か → jadi pertanyaan.' },
    ],
    culture: [
      { title: 'Tentang ね', body: 'Orang Jepang sering memakai ね untuk menjaga suasana tetap ramah. Membalasnya cukup dengan そうですね (sō desu ne) = "Iya, ya."' },
      { title: 'Di tempat kerja', body: 'Ke senior atau atasan, sapa dulu dengan おはようございます sebelum mengomentari hal lain.' },
    ],
  },
  's1:2': {
    explain: 'Sato-san menanyakan payung Ayu dengan singkat. は menandai topik; dengan nada bertanya, かさは？ berarti "Payungnya (di mana)?". Kalimat lengkapnya: かさはどこですか。',
    pattern: { rule: '[benda] + は？ = "…-nya?" (tanya singkat)', examples: 'いすは？ = kursinya? · かさはどこですか = payungnya di mana?' },
    alternatives: [
      { situation: 'Kalimat lengkap · sopan', tone: 'sopan', text: 'かさはどこですか。', romaji: 'kasa wa doko desu ka', meaning: 'Payungnya di mana?', note: 'Kalimat lengkap, aman dipakai ke siapa saja.' },
      { situation: 'Ke teman · santai', tone: 'santai', text: 'かさ、どこ？', romaji: 'kasa, doko?', meaning: 'Payung mana?', note: 'Sangat santai, hanya ke teman.' },
      { situation: 'Menanyakan punya atau tidak', tone: 'netral', text: 'かさ、ありますか。', romaji: 'kasa, arimasu ka', meaning: 'Ada payung?' },
    ],
    culture: [
      { title: 'Payung di Jepang', body: 'Hujan sering datang tiba-tiba, jadi banyak orang membawa payung lipat. Di pintu masuk gedung biasanya ada tempat menaruh payung.' },
    ],
  },
  's1:3': {
    explain: 'Ayu menjawab bahwa payungnya ada di sini. ここ = tempat yang dekat dengan pembicara; です membuat jawaban terdengar sopan.',
    pattern: { rule: 'ここ · そこ · あそこ + です', examples: 'ここです = di sini · そこです = di situ · あそこです = di sana' },
    alternatives: [
      { situation: 'Dekat lawan bicara', tone: 'netral', text: 'そこです。', romaji: 'soko desu', meaning: 'Di situ.' },
      { situation: 'Jauh dari kalian berdua', tone: 'netral', text: 'あそこです。', romaji: 'asoko desu', meaning: 'Di sana.' },
      { situation: 'Ke teman · santai', tone: 'santai', text: 'ここ！', romaji: 'koko!', meaning: 'Sini!' },
      { situation: 'Di toko / kantor · sopan', tone: 'sopan', text: 'こちらです。', romaji: 'kochira desu', meaning: 'Di sebelah sini.', note: 'Versi lebih sopan, sering dipakai ke tamu.' },
    ],
    culture: [
      { title: 'Menunjuk dengan sopan', body: 'Orang Jepang biasanya menunjuk dengan telapak tangan terbuka, bukan dengan satu jari, terutama ke tamu atau atasan.' },
    ],
  },

  // ---------- s2 · Hari pertama di Jepang ----------
  's2:0': {
    explain: 'Sato-san bertanya apakah ini pertama kalinya Ayu ke Jepang. か di akhir kalimat mengubahnya menjadi pertanyaan.',
    pattern: { rule: '[kalimat] + か = pertanyaan', examples: 'はじめてですか = pertama kali? · ここですか = di sini?' },
    alternatives: [
      { situation: 'Ke teman · santai', tone: 'santai', text: '日本、はじめて？', romaji: 'nihon, hajimete?', meaning: 'Pertama kali ke Jepang?' },
      { situation: 'Menanyakan kesan', tone: 'netral', text: '日本はどうですか。', romaji: 'nihon wa dō desu ka', meaning: 'Bagaimana Jepang?' },
    ],
    culture: [
      { title: 'Pertanyaan pembuka', body: 'Orang Jepang sering membuka obrolan dengan pertanyaan ringan seperti ini. Jawab singkat, lalu kenalkan diri.' },
    ],
  },
  's2:1': {
    explain: 'Ayu menjawab "ya", lalu menyebut asalnya. の menghubungkan dua kata benda: インドネシアの人 = orang (dari) Indonesia.',
    pattern: { rule: 'A の B = B dari / milik A', examples: 'インドネシアの人 = orang Indonesia · わたしのかさ = payung saya' },
    alternatives: [
      { situation: 'Lebih ringkas', tone: 'netral', text: 'インドネシア人です。', romaji: 'indoneshia-jin desu', meaning: 'Saya orang Indonesia.', note: 'Nama negara + 人 (jin).' },
      { situation: 'Menyebut asal kedatangan', tone: 'sopan', text: 'インドネシアから来ました。', romaji: 'indoneshia kara kimashita', meaning: 'Saya datang dari Indonesia.' },
      { situation: 'Jika bukan pertama kali', tone: 'netral', text: 'いいえ、二回目です。', romaji: 'iie, nikaime desu', meaning: 'Tidak, ini yang kedua kali.' },
    ],
    culture: [
      { title: 'Memperkenalkan diri', body: 'Saat berkenalan, orang Jepang biasanya menyebut nama dan asal secara singkat, lalu menutup dengan よろしくおねがいします.' },
    ],
  },
  's2:2': {
    explain: 'Ungkapan penting saat berkenalan atau mulai bekerja sama. Artinya kira-kira "mohon kerja samanya" atau "mohon bantuannya".',
    pattern: { rule: 'よろしく + おねがいします', examples: 'Dijawab dengan: こちらこそ、よろしくおねがいします' },
    alternatives: [
      { situation: 'Menjawab Sato-san', tone: 'sopan', text: 'こちらこそ、よろしくおねがいします。', romaji: 'kochira koso, yoroshiku onegaishimasu', meaning: 'Saya juga, mohon kerja samanya.' },
      { situation: 'Ke teman sebaya', tone: 'santai', text: 'よろしく！', romaji: 'yoroshiku!', meaning: 'Salam kenal!' },
      { situation: 'Ke atasan / acara resmi', tone: 'sopan', text: 'どうぞよろしくおねがいします。', romaji: 'dōzo yoroshiku onegaishimasu', meaning: 'Mohon kerja samanya.', note: 'Lebih sopan dari versi biasa.' },
    ],
    culture: [
      { title: 'Membungkuk', body: 'Ungkapan ini biasanya diucapkan sambil membungkuk ringan. Di hari pertama kerja, ucapkan ke atasan dan rekan kerja.' },
    ],
  },
};

/** Panduan untuk kalimat ke-`index` sebuah cerita: dari admin (line.guide) atau bawaan. */
export function guideFor(story: Story, index: number): StoryGuide | undefined {
  return story.lines[index]?.guide ?? STORY_GUIDES[`${story.id}:${index}`];
}