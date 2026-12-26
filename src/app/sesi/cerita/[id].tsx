// LAYAR CERITA MODE SERVER (opsi B) — {id} = id PERTEMUAN.
// Cerita diambil dari GET /meetings/{id} (meeting.story: adegan → baris → token → kata).
// Tampilan sama dengan cerita biasa: ilustrasi, kotak dialog, ketuk kata berwarna, tombol Detail.
// Selesai membaca → PATCH /meetings/progress/{id}/complete-step { step: "story" }.

import { Button, Pill, Surface, Text } from '@/components/atoms';
import { TopBar } from '@/components/molecules';
import { DialogBox, DoneList, FinishHeader, LineDetailSheet, StoryScene, WordSheet } from '@/components/organisms';
import { ScreenTemplate, StoryTemplate } from '@/components/templates';
import { useMeetingDetail } from '@/hooks/useServerMeeting';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { useToast } from '@/hooks/useToast';
import { speakJa } from '@/lib/speech';
import { userMessage } from '@/services/api/errors';
import { serverApi } from '@/services/server/serverApi';
import { useApp } from '@/store/AppStore';
import { helpLevel } from '@/store/selectors';
import { colors } from '@/theme/index';
import type { StoryToken } from '@/types/content';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Text as RNText, View } from 'react-native';

export default function ServerStoryScreen() {
  useStudyTimer();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state } = useApp();
  const toast = useToast();
  const q = useMeetingDetail(id);
  const data = q.data;
  const [line, setLine] = useState(0);
  const [sheet, setSheet] = useState<StoryToken | null>(null);
  const [detail, setDetail] = useState(false);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const level = helpLevel(state);
  const newChars = useMemo(() => new Set((data?.kana ?? []).map((k) => k.char)), [data]);
  const words = useMemo(() => Object.fromEntries((data?.words ?? []).map((w) => [w.id, w])), [data]);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (q.loading || (!data && !q.error)) {
    return (
      <ScreenTemplate header={<TopBar title="Cerita" onBack={close} />}>
        <View style={{ alignItems: 'center', gap: 10, paddingVertical: 40 }}>
          <ActivityIndicator color={colors.red} />
          <Text variant="small" tone="muted">Memuat cerita dari server…</Text>
        </View>
      </ScreenTemplate>
    );
  }

  const story = data?.story;
  if (!data || !story || story.lines.length === 0) {
    return (
      <ScreenTemplate header={<TopBar title="Cerita" onBack={close} />}>
        <Surface tone="warning" gap={8}>
          <Text variant="small">{q.error ? `Cerita tidak bisa dimuat: ${q.error}` : 'Pertemuan ini belum punya cerita di server.'}</Text>
          {q.error ? <Button title="Coba lagi" kind="secondary" onPress={q.reload} /> : null}
        </Surface>
      </ScreenTemplate>
    );
  }

  const finish = async () => {
    if (!id) return;
    if (data.progress?.storyDoneAt) return setDone(true);
    setSaving(true);
    try {
      await serverApi.completeStep(id, 'story');
      setDone(true);
    } catch (e) {
      toast(`Progres belum tersimpan: ${userMessage(e)}`);
    } finally {
      setSaving(false);
    }
  };

  // ----- akhir cerita -----
  if (line >= story.lines.length) {
    return (
      <ScreenTemplate
        header={done ? undefined : <TopBar title={`${story.title} · Part ${story.part}`} onBack={close} backIcon="close" />}
        footer={
          done ? (
            <Button title="Kembali ke Beranda" onPress={() => router.dismissTo('/')} />
          ) : (
            <>
              <Button title="Selesai & simpan progres" loading={saving} onPress={() => void finish()} />
              <Button title="Baca lagi dari awal" kind="secondary" onPress={() => setLine(0)} />
            </>
          )
        }>
        {done ? (
          <>
            <FinishHeader
              kind="cerita"
              tag={`CERITA · ${story.title.toUpperCase()}`}
              title="Cerita selesai!"
              sub="Progres sudah tersimpan di server."
              art={<RNText style={{ fontSize: 54 }}>🎉</RNText>}
            />
            <DoneList items={[{ title: `Cerita · Part ${story.part}`, detail: `${story.lines.length} kalimat dibaca · ${data.words.length} kata` }]} />
          </>
        ) : (
          <>
            <Text variant="h1" align="center" style={{ marginTop: 12 }}>Part {story.part} selesai</Text>
            <Text variant="small" tone="muted" align="center">Kata dari cerita ini:</Text>
            {data.words.map((w) => (
              <Surface key={w.id} row gap={10}>
                <Text style={{ minWidth: 72, fontSize: 20 }}>{w.kanji ?? w.kana}</Text>
                <Text style={{ flex: 1 }}>{w.meaning}</Text>
                <Pill text={w.romaji} />
              </Surface>
            ))}
          </>
        )}
      </ScreenTemplate>
    );
  }

  const cur = story.lines[line];
  const speakers = [...new Set(story.lines.map((l) => l.speaker))].slice(0, 2);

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
      <WordSheet token={sheet} word={sheet?.wordId ? words[sheet.wordId] : undefined} onClose={() => setSheet(null)} onSpeak={speakJa} />
      <LineDetailSheet
        visible={detail}
        line={cur}
        index={line}
        total={story.lines.length}
        guide={cur.guide}
        newChars={newChars}
        onClose={() => setDetail(false)}
      />
    </View>
  );
}