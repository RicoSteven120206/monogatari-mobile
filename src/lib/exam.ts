// Penilaian simulasi ujian.
// PENTING: JFT-Basic resmi memakai metode penskalaan sendiri, jadi skor di aplikasi
// ini hanya PERKIRAAN dari jumlah jawaban benar. Selalu tampilkan kata "perkiraan".

import type { ExamType, QuestionSet } from '@/types/content';

// ---------- JFT-Basic ----------
export const JFT = {
  min: 10,
  max: 250,
  pass: 200, // lulus A2 (The Japan Foundation)
} as const;

export function jftScore(correct: number, total: number): number {
  if (total <= 0) return JFT.min;
  return Math.round(JFT.min + (correct / total) * (JFT.max - JFT.min));
}

// JFT-Basic hanya melaporkan satu garis: skor ≥ 200 = kemampuan setara A2 (lulus), di bawahnya
// belum mencapai A2. Tidak ada tingkat A2.1/A2.2 di hasil resmi, jadi aplikasi juga hanya
// membedakan dua kondisi ini (label "A1" = belum mencapai A2).
export function jftLevel(score: number): 'A1' | 'A2' {
  return score >= JFT.pass ? 'A2' : 'A1';
}

// ---------- JLPT N4 ----------
// Lulus jika total >= 90/180 DAN setiap bagian mencapai batas minimal.
export const N4 = {
  total: 180,
  pass: 90,
  sections: [
    { name: 'Pengetahuan bahasa & membaca', max: 120, min: 38 },
    { name: 'Mendengar', max: 60, min: 19 },
  ],
} as const;

export function n4Pass(sectionScores: number[]): boolean {
  const total = sectionScores.reduce((a, b) => a + b, 0);
  return total >= N4.pass && N4.sections.every((s, i) => (sectionScores[i] ?? 0) >= s.min);
}

// ---------- Hasil satu percobaan ----------
export type SectionResult = { name: string; correct: number; total: number };

export type AttemptResult = {
  exam: ExamType;
  questionSetId: string;
  correct: number;
  total: number;
  score: number;           // skor perkiraan
  passed: boolean;
  level: string;
  perSection: SectionResult[];
  wrongQuestionIds: string[];
  answers: (number | null)[];
};

/** Hitung hasil dari jawaban pengguna. answers[i] = indeks pilihan, atau null jika kosong. */
export function scoreAttempt(set: QuestionSet, answers: (number | null)[]): AttemptResult {
  const perSection: SectionResult[] = set.sections.map((name) => ({ name, correct: 0, total: 0 }));
  const wrongQuestionIds: string[] = [];
  let correct = 0;

  set.questions.forEach((q, i) => {
    const sec = perSection[q.section];
    if (sec) sec.total++;
    if (answers[i] === q.answerIndex) {
      correct++;
      if (sec) sec.correct++;
    } else {
      wrongQuestionIds.push(q.id);
    }
  });

  const total = set.questions.length;
  let score: number;
  let passed: boolean;
  let level: string;

  if (set.exam === 'JFT') {
    score = jftScore(correct, total);
    passed = score >= JFT.pass;
    level = jftLevel(score);
  } else {
    // N4 sederhana: skala tiap bagian ke nilai maksimalnya.
    // Bagian 0..n-2 → "bahasa & membaca", bagian terakhir → "mendengar".
    const listenIdx = perSection.length - 1;
    const lang = perSection.slice(0, listenIdx).reduce((a, s) => ({ c: a.c + s.correct, t: a.t + s.total }), { c: 0, t: 0 });
    const listen = perSection[listenIdx] ?? { correct: 0, total: 0 };
    const s1 = lang.t ? Math.round((lang.c / lang.t) * N4.sections[0].max) : 0;
    const s2 = listen.total ? Math.round((listen.correct / listen.total) * N4.sections[1].max) : 0;
    score = s1 + s2;
    passed = n4Pass([s1, s2]);
    level = passed ? 'Lulus N4' : 'Belum lulus';
  }

  return {
    exam: set.exam,
    questionSetId: set.id,
    correct,
    total,
    score,
    passed,
    level,
    perSection,
    wrongQuestionIds,
    answers,
  };
}