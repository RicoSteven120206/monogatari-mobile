// ORGANISM: satu soal pilihan ganda (latihan, mini tes, simulasi).
// - mode latihan: setelah memilih, langsung tampil benar/salah (reveal = true)
// - mode simulasi: hanya menandai pilihan (reveal = false)
// v8: `eliminated` = pilihan yang dicoret petunjuk; `answerNote` = catatan di bawah hasil jawaban
//     (mis. "Soal ini masuk ke flashcard-mu").

import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, JpText, Surface, Text } from '../atoms';
import { OptionItem } from '../molecules';

export type QuestionCardProps = {
  prompt: string;
  textJp?: string;
  audioText?: string;
  options: string[];
  selected: number | null;
  answerIndex?: number;           // wajib jika reveal = true
  reveal?: boolean;
  bigJp?: boolean;                // tampilkan teks Jepang besar (latihan huruf)
  onSelect: (index: number) => void;
  onPlayAudio?: () => void;
  /** v8: indeks pilihan yang dicoret petunjuk */
  eliminated?: number[];
  /** v8: catatan tambahan setelah menjawab */
  answerNote?: ReactNode;
};

export function QuestionCard({
  prompt,
  textJp,
  audioText,
  options,
  selected,
  answerIndex,
  reveal = false,
  bigJp = false,
  onSelect,
  onPlayAudio,
  eliminated,
  answerNote,
}: QuestionCardProps) {
  const answered = reveal && selected !== null;

  const stateOf = (i: number): 'right' | 'wrong' | undefined => {
    if (!answered || answerIndex === undefined) return undefined;
    if (i === answerIndex) return 'right';
    if (i === selected) return 'wrong';
    return undefined;
  };

  return (
    <View style={styles.wrap}>
      <Surface gap={10} style={bigJp ? styles.center : undefined}>
        <Text tone={bigJp ? 'muted' : 'default'} variant={bigJp ? 'small' : 'body'}>{prompt}</Text>
        {textJp ? <JpText size={bigJp ? 54 : 22} align={bigJp ? 'center' : 'left'}>{textJp}</JpText> : null}
        {audioText && onPlayAudio ? <Button title="Putar audio" icon="volume-high" kind="dark" onPress={onPlayAudio} /> : null}
      </Surface>

      <View style={styles.options} accessibilityRole="radiogroup">
        {options.map((o, i) => (
          <OptionItem
            key={`${i}-${o}`}
            text={o}
            selected={selected === i}
            state={stateOf(i)}
            struck={eliminated?.includes(i)}
            onPress={answered ? undefined : () => onSelect(i)}
          />
        ))}
      </View>

      {answered && answerIndex !== undefined ? (
        <Surface tone={selected === answerIndex ? 'success' : 'warning'}>
          <Text variant="h3" tone={selected === answerIndex ? 'green' : 'warning'}>
            {selected === answerIndex ? 'Benar!' : `Jawaban: ${options[answerIndex]}`}
          </Text>
          {answerNote}
        </Surface>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  center: { alignItems: 'center', paddingVertical: 22 },
  options: { gap: 8 },
});