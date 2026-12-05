import { colors } from '@/theme/index';
import type { StoryToken as Token } from '@/types/content';
import { Pressable, Text as RNText, StyleSheet, View } from 'react-native';

export type StoryTokenProps = {
  token: Token;
  newChars?: Set<string>;
  size?: number;
  showFurigana?: boolean;
  onPress?: (token: Token) => void;
};

export function StoryToken({ token, newChars, size = 22, showFurigana = true, onPress }: StoryTokenProps) {
  const rubySize = Math.round(size * 0.45);
  const kind = token.type;
  const bg = kind === 'kotoba' ? colors.kotobaSoft : kind === 'bunpo' ? colors.bunpoSoft : 'transparent';
  const underline = kind === 'kotoba' ? colors.kotoba : kind === 'bunpo' ? colors.bunpo : 'transparent';

  const body = (
    <View style={styles.col}>
      <RNText
        style={{ fontSize: rubySize, lineHeight: Math.round(rubySize * 1.3), color: colors.ink2, opacity: showFurigana && token.furigana ? 1 : 0 }}
        accessibilityElementsHidden
        importantForAccessibility="no">
        {token.furigana ?? ' '}
      </RNText>
      <View style={[styles.word, { backgroundColor: bg, borderBottomColor: underline, borderBottomWidth: kind ? 2 : 0 }]}>
        <RNText style={{ fontSize: size, lineHeight: Math.round(size * 1.3), color: colors.ink }}>
          {[...token.text].map((ch, i) => (
            <RNText key={i} style={newChars?.has(ch) ? styles.newChar : null}>
              {ch}
            </RNText>
          ))}
        </RNText>
      </View>
    </View>
  );

  if (kind && onPress) {
    return (
      <Pressable
        onPress={() => onPress(token)}
        accessibilityRole="button"
        accessibilityLabel={`${token.text}${token.romaji ? `, ${token.romaji}` : ''}`}
        accessibilityHint="Ketuk untuk melihat arti"
        hitSlop={4}
        style={styles.gapTap}>
        {body}
      </Pressable>
    );
  }
  return <View style={styles.gap}>{body}</View>;
}

const styles = StyleSheet.create({
  col: { alignItems: 'center' },
  word: { borderRadius: 3, paddingHorizontal: 1 },
  newChar: { color: colors.red },
  gap: { marginRight: 2 },
  gapTap: { marginRight: 4 },
});