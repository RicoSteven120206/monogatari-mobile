import { colors } from '@/theme/index';
import type { StoryLine, StoryToken as Token } from '@/types/content';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, Pill, Text } from '../atoms';
import { StoryToken } from '../molecules';

export type DialogBoxProps = {
  line: StoryLine;
  index: number;          // 0-based
  total: number;
  helpLevel: 1 | 2 | 3;
  newChars: Set<string>;
  onNext: () => void;
  onTokenPress: (t: Token) => void;
  onSpeak?: () => void;
};

export function DialogBox({ line, index, total, helpLevel, newChars, onNext, onTokenPress, onSpeak }: DialogBoxProps) {
  const romaji = line.tokens.map((t) => t.romaji).filter(Boolean).join(' ');
  return (
    <Pressable onPress={onNext} accessibilityRole="button" accessibilityHint="Ketuk untuk dialog berikutnya" style={styles.box}>
      <View style={styles.head}>
        <Pill text={line.speaker} tone="dark" />
        {onSpeak ? (
          <Pressable onPress={onSpeak} hitSlop={10} accessibilityRole="button" accessibilityLabel="Dengarkan kalimat">
            <Icon name="volume-high" size={20} color={colors.ink2} />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.tokens}>
        {line.tokens.map((t, i) => (
          <StoryToken key={i} token={t} newChars={newChars} onPress={onTokenPress} />
        ))}
      </View>

      {helpLevel === 1 && romaji ? <Text variant="small" tone="muted">{romaji}</Text> : null}
      {helpLevel <= 2 ? <Text>{line.meaning}</Text> : <Text variant="small" tone="muted">(ketuk kata bila perlu)</Text>}

      <Text variant="small" tone="muted" align="right">
        {index + 1}/{total} · ketuk untuk lanjut ▸
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 18,
    paddingVertical: 16,
    gap: 6,
    minHeight: 200,
  },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tokens: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', rowGap: 6 },
});