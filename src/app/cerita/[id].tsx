import { Button, JpText, Pill, Surface, Text } from '@/components/atoms';
import { TopBar } from '@/components/molecules';
import { DialogBox, LineDetailSheet, StoryScene, WordSheet } from '@/components/organisms';
import { ScreenTemplate, StoryTemplate } from '@/components/templates';
import { guideFor } from '@/data/storyGuides';
import { useContent } from '@/hooks/useContent';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { newCharsOf, wordCardId } from '@/lib/cards';
import { formatDate } from '@/lib/date';
import { speakJa } from '@/lib/speech';
import { useApp } from '@/store/AppStore';
import { helpLevel } from '@/store/selectors';
import type { StoryToken } from '@/types/content';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

export default function CeritaScreen() {
  useStudyTimer();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, completeStory } = useApp();
  const { content } = useContent();
  const story = content.stories.find((s) => s.id === id);
  const [line, setLine] = useState(0);
  const [sheet, setSheet] = useState<StoryToken | null>(null);
  const [detail, setDetail] = useState(false);
  const level = helpLevel(state);
  const newChars = useMemo(() => (story ? newCharsOf(content, story.highlightMeetingId) : new Set<string>()), [content, story]);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (!story) {
    return (
      <ScreenTemplate header={<TopBar title="Tidak ditemukan" onBack={close} />}>
        <Text>Cerita "{id}" tidak ada.</Text>
      </ScreenTemplate>
    );
  }

  if (!state.meetingsDone[story.unlockAfterMeetingId]) {
    const m = content.meetings.find((x) => x.id === story.unlockAfterMeetingId);
    return (
      <ScreenTemplate header={<TopBar title={story.title} onBack={close} />}>
        <Surface tone="warning">
          <Text>🔒 Terbuka setelah pertemuan {m?.title ?? story.unlockAfterMeetingId} selesai.</Text>
        </Surface>
      </ScreenTemplate>
    );
  }

  // ----- akhir Part -----
  if (line >= story.lines.length) {
    const wordIds = [...new Set(story.lines.flatMap((l) => l.tokens.map((t) => t.wordId).filter((w): w is string => !!w)))];
    return (
      <ScreenTemplate
        header={<TopBar title={`${story.title} · Part ${story.part}`} onBack={close} backIcon="close" />}
        footer={
          <>
            <Button title="Lanjut ke latihan singkat" onPress={() => { completeStory(story.id); router.replace(`/latihan/${story.id}`); }} />
            <Button title="Nanti saja, kembali ke Beranda" kind="secondary" onPress={() => { completeStory(story.id); router.dismissTo('/'); }} />
          </>
        }>
        <Text variant="h1" align="center" style={{ marginTop: 12 }}>Part {story.part} selesai</Text>
        <Text variant="small" tone="muted" align="center">Kata dari cerita ini:</Text>
        {wordIds.map((w) => {
          const word = content.words[w];
          if (!word) return null;
          const c = state.cards[wordCardId(w)];
          return (
            <Surface key={w} row gap={10}>
              <JpText size={20} style={{ minWidth: 72 }}>{word.kanji ?? word.kana}</JpText>
              <Text style={{ flex: 1 }}>{word.meaning}</Text>
              <Pill text={c ? `ulang ${formatDate(new Date(c.due))}` : 'belum jadi kartu'} tone={c ? 'neutral' : 'yellow'} />
            </Surface>
          );
        })}
        <Button title="Baca lagi dari awal" kind="secondary" onPress={() => setLine(0)} />
      </ScreenTemplate>
    );
  }

  const cur = story.lines[line];
  const speakers = [...new Set(story.lines.map((l) => l.speaker))].slice(0, 2);
  const sheetWord = sheet?.wordId ? content.words[sheet.wordId] : undefined;
  const sheetCard = sheet?.wordId ? state.cards[wordCardId(sheet.wordId)] : undefined;

  return (
    <View style={{ flex: 1 }}>
      <StoryTemplate
        title={`${story.title} · Part ${story.part}`}
        onClose={close}
        right={<Pill text={`Tahap ${level}`} />}
        illustrationUrl={story.illustrationUrl}
        scene={<StoryScene title={story.title} speakers={speakers} speaking={cur.speaker} />}
        dialog={
          <DialogBox
            line={cur}
            index={line}
            total={story.lines.length}
            helpLevel={level}
            newChars={newChars}
            detailOpen={detail}
            onNext={() => setLine(line + 1)}
            onPrev={() => setLine(Math.max(0, line - 1))}
            onTokenPress={setSheet}
            onSpeak={() => speakJa(cur.tokens.map((t) => t.text).join(''))}
            onDetail={() => setDetail(true)}
          />
        }
      />
      <WordSheet
        token={sheet}
        word={sheetWord}
        cardInfo={sheetCard ? `Sudah di flashcard · ulang ${formatDate(new Date(sheetCard.due))}` : undefined}
        onClose={() => setSheet(null)}
        onSpeak={speakJa}
      />
      <LineDetailSheet
        visible={detail}
        line={cur}
        index={line}
        total={story.lines.length}
        guide={guideFor(story, line)}
        newChars={newChars}
        onClose={() => setDetail(false)}
      />
    </View>
  );
}