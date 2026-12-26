// PEMBUAT SOAL TRYOUT PER JENIS (v6) — Simulasi Tes dengan tiket Rp 10.000.
//   dengar   : dengar audio (suara Jepang) → pilih artinya
//   kosakata : arti kata, kata dari arti, bacaan
//   susun    : susun potongan menjadi kalimat yang benar (pilihan ganda urutan)
// Hasilnya berbentuk QuestionSet biasa, jadi layar simulasi & penilaian (lib/exam) dipakai ulang.
// id set selalu diawali "tryout-" supaya riwayatnya terpisah dari simulasi lengkap.

import { TRYOUTS, type TryoutKind } from '@/config/pricing';
import { KANA_WORDS } from '@/data/kanaWords';
import { LISTEN_BANK, SUSUN_BANK } from '@/data/tryoutBank';
import { shuffle } from '@/lib/quiz';
import type { AppContent, Question, QuestionSet } from '@/types/content';

const COUNT = 10;
const PUNCT = /^[。、！？!?・…「」]+$/;

type Vocab = { text: string; reading: string; meaning: string };

/** Semua kosakata yang dikenal aplikasi: konten + kosakata per huruf. Duplikat dibuang. */
export function allVocab(content: AppContent): Vocab[] {
  const map = new Map<string, Vocab>();
  for (const w of Object.values(content.words)) {
    map.set(w.kana, { text: w.kanji ?? w.kana, reading: w.kana, meaning: w.meaning });
  }
  for (const list of Object.values(KANA_WORDS)) {
    for (const k of list) {
      const reading = k.reading ?? k.text;
      if (!map.has(reading)) map.set(reading, { text: k.text, reading, meaning: k.meaning });
    }
  }
  return [...map.values()];
}

function choice(id: string, prompt: string, right: string, pool: string[], extra: Partial<Question>, rand: () => number): Question {
  const wrong = shuffle([...new Set(pool.filter((p) => p !== right))], rand).slice(0, 3);
  const options = shuffle([right, ...wrong], rand);
  return { id, section: 0, prompt, options, answerIndex: options.indexOf(right), ...extra };
}

function buildDengar(content: AppContent, rand: () => number): Question[] {
  const fromSet = content.questionSets.flatMap((s) => s.questions.filter((q) => !!q.audioText)).map((q) => ({ ...q, section: 0 }));
  const vocab = allVocab(content);
  const phrasePool = LISTEN_BANK.map((p) => p.meaning);
  const vocabPool = vocab.map((v) => v.meaning);
  const phrases = shuffle(LISTEN_BANK, rand)
    .slice(0, 4)
    .map((p, i) => choice(`d-p${i}`, 'Dengarkan, lalu pilih artinya.', p.meaning, phrasePool, { audioText: p.text, explanation: `${p.text} = ${p.meaning}` }, rand));
  const words = shuffle(vocab, rand)
    .slice(0, COUNT)
    .map((v, i) => choice(`d-w${i}`, 'Dengarkan, lalu pilih artinya.', v.meaning, vocabPool, { audioText: v.reading, explanation: `${v.text} (${v.reading}) = ${v.meaning}` }, rand));
  return shuffle([...fromSet, ...phrases, ...words], rand).slice(0, COUNT);
}

function buildKosakata(content: AppContent, rand: () => number): Question[] {
  const fromSet = content.questionSets
    .flatMap((s) => s.questions.filter((q) => q.section === 0 && !q.audioText))
    .map((q) => ({ ...q, section: 0 }));
  const vocab = shuffle(allVocab(content), rand);
  const meaningPool = vocab.map((v) => v.meaning);
  const textPool = vocab.map((v) => v.text);
  const half = Math.ceil(COUNT / 2);
  const toMeaning = vocab
    .slice(0, half)
    .map((v, i) => choice(`k-a${i}`, 'Arti kata ini:', v.meaning, meaningPool, { textJp: v.text, explanation: `${v.text} (${v.reading}) = ${v.meaning}` }, rand));
  const toWord = vocab
    .slice(half, half * 2)
    .map((v, i) => choice(`k-b${i}`, `Bahasa Jepangnya "${v.meaning}":`, v.text, textPool, { explanation: `${v.meaning} = ${v.text} (${v.reading})` }, rand));
  return shuffle([...fromSet, ...toMeaning, ...toWord], rand).slice(0, COUNT);
}

/** Urutan salah yang berbeda dari jawaban (untuk pengecoh soal susun). */
function wrongOrders(chunks: string[], rand: () => number): string[] {
  const right = chunks.join('');
  const out = new Set<string>();
  for (let i = 0; i < 40 && out.size < 3; i++) {
    const s = shuffle(chunks, rand).join('');
    if (s !== right) out.add(s);
  }
  return [...out];
}

function buildSusun(content: AppContent, rand: () => number): Question[] {
  // kalimat dari cerita (3–6 potongan) + bank soal
  const fromStories = content.stories.flatMap((st) =>
    st.lines
      .map((l) => {
        const chunks: string[] = [];
        for (const t of l.tokens) {
          if (PUNCT.test(t.text) && chunks.length) chunks[chunks.length - 1] += t.text;
          else chunks.push(t.text);
        }
        return { chunks, meaning: l.meaning };
      })
      .filter((x) => x.chunks.length >= 3 && x.chunks.length <= 6),
  );
  const items = shuffle([...fromStories, ...SUSUN_BANK], rand).slice(0, COUNT);
  return items.map((it, i) => {
    // tanda baca di akhir kalimat tidak ikut diacak, supaya pengecoh tetap masuk akal
    const chunks = [...it.chunks];
    const m = /[。、！？!?…]+$/.exec(chunks[chunks.length - 1]);
    const end = m ? m[0] : '';
    if (end) chunks[chunks.length - 1] = chunks[chunks.length - 1].slice(0, -end.length);
    const right = chunks.join('') + end;
    const wrong = wrongOrders(chunks, rand).map((x) => x + end);
    const options = shuffle([right, ...wrong], rand);
    let shown = shuffle(chunks, rand);
    for (let n = 0; n < 5 && shown.join('') + end === right; n++) shown = shuffle(chunks, rand);
    return {
      id: `s-${i}`,
      section: 0,
      prompt: `Susun potongan berikut menjadi kalimat yang benar.\nArti: "${it.meaning}"`,
      textJp: shown.join('  /  '),
      options,
      answerIndex: options.indexOf(right),
      explanation: `${right} = ${it.meaning}`,
    };
  });
}

/** Satu set tryout untuk jenis tertentu. */
export function buildTryout(content: AppContent, kind: TryoutKind, rand: () => number = Math.random): QuestionSet {
  const info = TRYOUTS[kind];
  const questions = kind === 'dengar' ? buildDengar(content, rand) : kind === 'kosakata' ? buildKosakata(content, rand) : buildSusun(content, rand);
  return {
    id: `tryout-${kind}`,
    exam: 'JFT',
    title: info.title,
    minutes: info.minutes,
    sections: [info.short],
    questions,
  };
}

/** Jumlah soal tryout (untuk ditampilkan di kartu). */
export const TRYOUT_COUNT = COUNT;