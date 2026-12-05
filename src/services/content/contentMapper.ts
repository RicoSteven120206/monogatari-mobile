import type { AppContent, Kana, Meeting, Question, QuestionSet, Story, Word } from '../../types/content';
import type { ContentBundleDto, KanaDto, MeetingDto, QuestionDto, QuestionSetDto, StoryDto, WordDto } from '../api/types';

const opt = <T>(v: T | null | undefined): T | undefined => (v === null ? undefined : v);

export function kanaFromDto(d: KanaDto): Kana {
  return { id: d.id, char: d.char, romaji: d.romaji, meaning: opt(d.meaning), script: d.script };
}

export function wordFromDto(d: WordDto): Word {
  return {
    id: d.id,
    kana: d.kana,
    kanji: opt(d.kanji),
    romaji: d.romaji,
    meaning: d.meaning_id,
    partOfSpeech: d.part_of_speech,
  };
}

export function meetingFromDto(d: MeetingDto): Meeting {
  return {
    id: d.id,
    code: d.code,
    phase: d.phase,
    kind: d.kind,
    title: d.title,
    order: d.order,
    kanaIds: d.kana_ids,
    wordIds: d.word_ids,
    example: opt(d.example),
  };
}

export function storyFromDto(d: StoryDto): Story {
  return {
    id: d.id,
    code: d.code,
    title: d.title,
    part: d.part,
    unlockAfterMeetingId: d.unlock_after_meeting_id,
    highlightMeetingId: d.highlight_meeting_id,
    illustrationUrl: opt(d.illustration_url),
    lines: d.lines.map((l) => ({
      speaker: l.speaker,
      meaning: l.meaning,
      tokens: l.tokens.map((t) => ({
        text: t.text,
        furigana: opt(t.furigana),
        romaji: opt(t.romaji),
        meaning: opt(t.meaning),
        type: opt(t.type),
        wordId: opt(t.word_id),
        note: opt(t.note),
      })),
    })),
  };
}

export function questionFromDto(d: QuestionDto): Question {
  return {
    id: d.id,
    section: d.section,
    prompt: d.prompt,
    textJp: opt(d.text_jp),
    audioText: opt(d.audio_text),
    audioUrl: opt(d.audio_url),
    options: d.options,
    answerIndex: d.answer_index,
    explanation: opt(d.explanation),
  };
}

export function questionSetFromDto(d: QuestionSetDto): QuestionSet {
  return {
    id: d.id,
    exam: d.exam,
    title: d.title,
    minutes: d.minutes,
    sections: d.sections,
    questions: d.questions.map(questionFromDto),
  };
}

export function contentFromDto(d: ContentBundleDto): AppContent {
  return {
    version: d.version,
    kana: Object.fromEntries(d.kana.map((k) => [k.id, kanaFromDto(k)])),
    words: Object.fromEntries(d.words.map((w) => [w.id, wordFromDto(w)])),
    meetings: d.meetings.map(meetingFromDto).sort((a, b) => a.order - b.order),
    stories: d.stories.map(storyFromDto),
    questionSets: d.question_sets.map(questionSetFromDto),
  };
}

/**
 * Periksa keutuhan konten. Mengembalikan daftar masalah (kosong = aman dipakai).
 * Pesan ditulis untuk developer/admin, bukan untuk pengguna.
 */
export function validateContent(c: AppContent): string[] {
  const problems: string[] = [];
  const meetingIds = new Set(c.meetings.map((m) => m.id));

  if (c.version <= 0) problems.push('Versi konten harus lebih dari 0.');
  if (c.meetings.length === 0) problems.push('Tidak ada pertemuan.');

  for (const m of c.meetings) {
    for (const k of m.kanaIds) if (!c.kana[k]) problems.push(`Pertemuan ${m.code}: huruf "${k}" tidak ada.`);
    for (const w of m.wordIds) if (!c.words[w]) problems.push(`Pertemuan ${m.code}: kata "${w}" tidak ada.`);
  }

  for (const s of c.stories) {
    if (!meetingIds.has(s.unlockAfterMeetingId)) problems.push(`Cerita ${s.code}: pertemuan pembuka "${s.unlockAfterMeetingId}" tidak ada.`);
    if (!meetingIds.has(s.highlightMeetingId)) problems.push(`Cerita ${s.code}: pertemuan sorotan "${s.highlightMeetingId}" tidak ada.`);
    s.lines.forEach((l, i) => {
      for (const t of l.tokens) {
        if (t.wordId && !c.words[t.wordId]) problems.push(`Cerita ${s.code} baris ${i + 1}: kata "${t.wordId}" tidak ada.`);
      }
    });
  }

  for (const set of c.questionSets) {
    set.questions.forEach((q) => {
      if (q.answerIndex < 0 || q.answerIndex >= q.options.length) problems.push(`Soal ${q.id}: indeks jawaban di luar pilihan.`);
      if (q.section < 0 || q.section >= set.sections.length) problems.push(`Soal ${q.id}: bagian ${q.section} tidak ada.`);
    });
  }

  return problems;
}