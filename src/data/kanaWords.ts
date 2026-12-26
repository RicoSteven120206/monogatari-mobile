// KOSAKATA PER HURUF (v6) — tampil di layar materi saat sebuah huruf diketuk.
// Ketuk あ → kosakata berawalan あ; ketuk 日 → kosakata yang memakai kanji 日.
// Kata dasar level pemula (JFT-Basic / N5). Boleh berisi huruf yang belum dipelajari:
// tujuannya mengenal bunyi & arti, bukan membaca semua huruf.
// Ditambah otomatis dengan kosakata dari konten (content.words) yang berawalan huruf itu.

export type KanaWord = {
  text: string;      // tulisan (kana / kanji)
  reading?: string;  // bacaan kana jika text memakai kanji (dipakai suara)
  romaji: string;
  meaning: string;
};

const w = (text: string, romaji: string, meaning: string, reading?: string): KanaWord => ({ text, romaji, meaning, reading });

export const KANA_WORDS: Record<string, KanaWord[]> = {
  // ----- hiragana: あ行 -----
  あ: [w('あさ', 'asa', 'pagi'), w('あめ', 'ame', 'hujan'), w('あし', 'ashi', 'kaki')],
  い: [w('いぬ', 'inu', 'anjing'), w('いす', 'isu', 'kursi'), w('いえ', 'ie', 'rumah')],
  う: [w('うみ', 'umi', 'laut'), w('うた', 'uta', 'lagu'), w('うえ', 'ue', 'atas')],
  え: [w('えき', 'eki', 'stasiun'), w('えんぴつ', 'enpitsu', 'pensil'), w('えいが', 'eiga', 'film')],
  お: [w('おちゃ', 'ocha', 'teh hijau'), w('おかね', 'okane', 'uang'), w('おとこ', 'otoko', 'laki-laki')],
  // ----- か行 -----
  か: [w('かさ', 'kasa', 'payung'), w('かお', 'kao', 'wajah'), w('かばん', 'kaban', 'tas')],
  き: [w('きた', 'kita', 'utara'), w('きって', 'kitte', 'perangko'), w('きのう', 'kinō', 'kemarin')],
  く: [w('くち', 'kuchi', 'mulut'), w('くつ', 'kutsu', 'sepatu'), w('くるま', 'kuruma', 'mobil')],
  け: [w('けさ', 'kesa', 'tadi pagi'), w('けいたい', 'keitai', 'ponsel'), w('けしゴム', 'keshigomu', 'penghapus')],
  こ: [w('ここ', 'koko', 'di sini'), w('こども', 'kodomo', 'anak'), w('こえ', 'koe', 'suara')],
  // ----- さ行 -----
  さ: [w('さかな', 'sakana', 'ikan'), w('さくら', 'sakura', 'bunga sakura'), w('さとう', 'satō', 'gula')],
  し: [w('しお', 'shio', 'garam'), w('しごと', 'shigoto', 'pekerjaan'), w('しろ', 'shiro', 'putih')],
  す: [w('すし', 'sushi', 'sushi'), w('すいか', 'suika', 'semangka'), w('すき', 'suki', 'suka')],
  せ: [w('せんせい', 'sensei', 'guru'), w('せかい', 'sekai', 'dunia'), w('せなか', 'senaka', 'punggung')],
  そ: [w('そら', 'sora', 'langit'), w('そと', 'soto', 'luar'), w('そこ', 'soko', 'di situ')],
  // ----- katakana: ア行 -----
  ア: [w('アイス', 'aisu', 'es krim'), w('アニメ', 'anime', 'anime'), w('アメリカ', 'amerika', 'Amerika')],
  イ: [w('インドネシア', 'indoneshia', 'Indonesia'), w('イギリス', 'igirisu', 'Inggris'), w('インク', 'inku', 'tinta')],
  ウ: [w('ウール', 'ūru', 'wol'), w('ウイルス', 'uirusu', 'virus'), w('ウエスト', 'uesuto', 'pinggang')],
  エ: [w('エアコン', 'eakon', 'AC'), w('エレベーター', 'erebētā', 'lift'), w('エプロン', 'epuron', 'celemek')],
  オ: [w('オレンジ', 'orenji', 'jeruk'), w('オフィス', 'ofisu', 'kantor'), w('オートバイ', 'ōtobai', 'sepeda motor')],
  // ----- カ行 -----
  カ: [w('カメラ', 'kamera', 'kamera'), w('カレー', 'karē', 'kari'), w('カード', 'kādo', 'kartu')],
  キ: [w('キロ', 'kiro', 'kilo'), w('キッチン', 'kitchin', 'dapur'), w('キャベツ', 'kyabetsu', 'kubis')],
  ク: [w('クラス', 'kurasu', 'kelas'), w('クッキー', 'kukkī', 'kue kering'), w('クーラー', 'kūrā', 'pendingin ruangan')],
  ケ: [w('ケーキ', 'kēki', 'kue'), w('ケチャップ', 'kechappu', 'saus tomat'), w('ケース', 'kēsu', 'wadah')],
  コ: [w('コーヒー', 'kōhī', 'kopi'), w('ココア', 'kokoa', 'cokelat panas'), w('コップ', 'koppu', 'gelas')],
  // ----- kanji -----
  日: [w('日本', 'nihon', 'Jepang', 'にほん'), w('まいにち', 'mainichi', 'setiap hari'), w('日よう日', 'nichiyōbi', 'hari Minggu', 'にちようび')],
  人: [w('日本人', 'nihonjin', 'orang Jepang', 'にほんじん'), w('人', 'hito', 'orang', 'ひと'), w('インドネシア人', 'indoneshiajin', 'orang Indonesia', 'インドネシアじん')],
};