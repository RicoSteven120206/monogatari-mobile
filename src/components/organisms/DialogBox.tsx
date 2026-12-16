import { colors, fonts } from '@/theme/index';
import type { StoryLine, StoryToken as Token } from '@/types/content';
import { Pressable, Text as RNText, StyleSheet, View } from 'react-native';
import { Button, Icon } from '../atoms';
import { StoryToken } from '../molecules';

export type DialogBoxProps = {
  line: StoryLine;
  index: number;          // 0-based
  total: number;
  helpLevel: 1 | 2 | 3;
  newChars: Set<string>;
  detailOpen?: boolean;
  onNext: () => void;
  onPrev?: () => void;
  onTokenPress: (t: Token) => void;
  onSpeak?: () => void;
  onDetail?: () => void;
};

export function DialogBox({
  line,
  index,
  total,
  helpLevel,
  newChars,
  detailOpen = false,
  onNext,
  onPrev,
  onTokenPress,
  onSpeak,
  onDetail,
}: DialogBoxProps) {
  const romaji = line.tokens.map((t) => t.romaji).filter(Boolean).join(' ');
  const last = index + 1 >= total;

  return (
    <View style={styles.box}>
      <View style={styles.head}>
        <View style={styles.speaker}>
          <RNText style={styles.speakerText}>{line.speaker}</RNText>
        </View>
        <View style={styles.actions}>
          {onDetail ? (
            <Pressable
              onPress={onDetail}
              hitSlop={6}
              style={({ pressed }) => [styles.detail, (detailOpen || pressed) && styles.detailOn]}
              accessibilityRole="button"
              accessibilityLabel="Detail kalimat: penjelasan, kalimat alternatif, dan budaya">
              <RNText style={[styles.detailText, (detailOpen) && { color: '#FFFFFF' }]}>📘 Detail</RNText>
            </Pressable>
          ) : null}
          {onSpeak ? (
            <Pressable
              onPress={onSpeak}
              hitSlop={6}
              style={({ pressed }) => [styles.round, pressed && { backgroundColor: colors.line2 }]}
              accessibilityRole="button"
              accessibilityLabel="Dengarkan kalimat">
              <Icon name="volume-high" size={21} color={colors.ink} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <View style={styles.tokens}>
        {line.tokens.map((t, i) => (
          <StoryToken key={i} token={t} newChars={newChars} size={30} onPress={onTokenPress} />
        ))}
      </View>

      {helpLevel === 1 && romaji ? <RNText style={styles.romaji}>{romaji}</RNText> : null}
      {helpLevel <= 2 ? <RNText style={styles.meaning}>{line.meaning}</RNText> : null}
      <RNText style={styles.hint}>
        {helpLevel <= 2 ? 'Ketuk kata berwarna untuk melihat artinya.' : 'Tanpa bantuan — ketuk kata bila perlu.'}
      </RNText>

      <View style={{ flex: 1 }} />

      <View style={styles.progressRow}>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${((index + 1) / total) * 100}%` }]} />
        </View>
        <RNText style={styles.count}>{index + 1}/{total}</RNText>
      </View>
      <View style={styles.nav}>
        <Pressable
          onPress={onPrev}
          disabled={!onPrev || index === 0}
          style={[styles.prev, (!onPrev || index === 0) && { opacity: 0.4 }]}
          accessibilityRole="button"
          accessibilityLabel="Kalimat sebelumnya">
          <Icon name="chevron-back" size={22} color={colors.ink2} />
        </Pressable>
        <Button title={last ? 'Selesai ›' : 'Lanjut ›'} onPress={onNext} style={{ flex: 1 }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flex: 1,
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 14,
    gap: 6,
    shadowColor: colors.ink,
    shadowOpacity: 0.07,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: -6 },
    elevation: 8,
  },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  speaker: { backgroundColor: colors.navy, borderRadius: 99, paddingHorizontal: 13, paddingVertical: 6 },
  speakerText: { color: '#FFFFFF', fontFamily: fonts.extrabold, fontSize: 13 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  detail: {
    height: 40,
    paddingHorizontal: 15,
    borderRadius: 99,
    borderWidth: 1.5,
    borderColor: colors.redLine,
    backgroundColor: colors.redSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailOn: { backgroundColor: colors.red, borderColor: colors.red },
  detailText: { fontFamily: fonts.extrabold, fontSize: 14, color: colors.red },
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.muted,
    borderWidth: 1,
    borderColor: colors.line2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tokens: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', rowGap: 6, marginTop: 6 },
  romaji: { fontFamily: fonts.regular, fontSize: 15, color: colors.ink2, marginTop: 6 },
  meaning: { fontFamily: fonts.semibold, fontSize: 19, lineHeight: 26, color: colors.ink },
  hint: { fontFamily: fonts.regular, fontSize: 12, color: colors.ink2, marginTop: 6 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
  track: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.line, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3, backgroundColor: colors.red },
  count: { fontFamily: fonts.extrabold, fontSize: 12.5, color: colors.ink2 },
  nav: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  prev: {
    width: 54,
    height: 54,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.line2,
    borderBottomWidth: 4,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});