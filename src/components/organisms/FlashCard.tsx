import type { CardFace } from '@/lib/cards';
import { colors, fonts, jpFont } from '@/theme/index';
import { useEffect, useRef } from 'react';
import { Animated, Platform, Pressable, Text as RNText, StyleSheet, View } from 'react-native';
import { Pill, Text } from '../atoms';

export type FlashCardProps = {
  face: CardFace;
  flipped: boolean;
  onFlip: () => void;
  onSpeak?: () => void;
  /** tampilkan romaji di depan kartu (tahap bantuan 1) */
  showRomaji?: boolean;
};

/** Label di pojok kartu (APK: "hiragana", "kanji", "kotoba"). */
function tagOf(face: CardFace): string {
  if (face.kind === 'kanji') return 'kanji';
  if (face.kind === 'kata') return 'kotoba';
  return /[ァ-ヿ]/.test(face.front) ? 'katakana' : 'hiragana';
}

export function FlashCard({ face, flipped, onFlip, onSpeak, showRomaji = false }: FlashCardProps) {
  const anim = useRef(new Animated.Value(0)).current;

  // animasi masuk tiap kartu baru & saat dibalik
  useEffect(() => {
    anim.setValue(0);
    Animated.spring(anim, { toValue: 1, friction: 7, tension: 80, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [face.id, flipped, anim]);

  const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] });
  const long = face.front.length > 3;

  return (
    <View style={styles.stage}>
      <View style={styles.shadow} />
      <Pressable
        onPress={flipped ? undefined : onFlip}
        accessibilityRole="button"
        accessibilityLabel={flipped ? `${face.front}, dibaca ${face.romaji}${face.meaning ? `, artinya ${face.meaning}` : ''}` : `Kartu ${face.front}. Ketuk untuk melihat jawaban`}>
        <Animated.View style={[styles.card, { transform: [{ scale }] }]}>
          <View style={styles.tag}><Pill text={tagOf(face)} /></View>

          <RNText style={[styles.big, long && styles.bigLong]}>{face.front}</RNText>
          {showRomaji && !flipped ? <Text variant="bodyBold" tone="red">{face.romaji}</Text> : null}
          {onSpeak ? (
            <Pressable onPress={onSpeak} hitSlop={8} accessibilityRole="button" accessibilityLabel="Dengar" style={({ pressed }) => [styles.aud, pressed && styles.audOn]}>
              <RNText style={{ fontSize: 16 }}>🔊</RNText>
            </Pressable>
          ) : null}

          {flipped ? (
            <View style={styles.back}>
              {face.kind === 'huruf' ? (
                <>
                  <Text style={styles.mean}>dibaca "{face.romaji}"</Text>
                  {face.meaning ? <Text tone="muted" align="center">{face.meaning}</Text> : null}
                </>
              ) : (
                <>
                  <Text style={styles.mean}>{face.meaning ?? face.romaji}</Text>
                  <Text variant="small" tone="muted" align="center">
                    dibaca {face.reading ? `${face.reading} · ` : ''}{face.romaji}
                    {face.partOfSpeech ? ` · ${face.partOfSpeech}` : ''}
                  </Text>
                </>
              )}
            </View>
          ) : (
            <Text variant="small" tone="faint" style={styles.tap}>👆 Ketuk kartu untuk melihat jawaban</Text>
          )}
        </Animated.View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { position: 'relative' },
  // APK: box-shadow 0 8px 0 #efe9dd
  shadow: { position: 'absolute', left: 0, right: 0, top: 8, bottom: -8, borderRadius: 26, backgroundColor: '#EFE9DD' },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 26,
    minHeight: 300,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 22,
    paddingHorizontal: 20,
    shadowColor: colors.navy,
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 18 },
  },
  tag: { position: 'absolute', top: 14, left: 14 },
  big: { fontFamily: jpFont, fontSize: 48, lineHeight: 60, fontWeight: '500', color: colors.ink, textAlign: 'center' },
  bigLong: { fontSize: 40, lineHeight: 52 },
  aud: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.mutedIcon, alignItems: 'center', justifyContent: 'center' },
  audOn: { backgroundColor: '#FFE3DF', transform: [{ scale: 0.9 }] },
  back: { alignSelf: 'stretch', borderTopWidth: 1.5, borderStyle: 'dashed', borderTopColor: colors.line2, marginTop: 12, paddingTop: 14, gap: 4, alignItems: 'center' },
  mean: { fontFamily: fonts.extrabold, fontSize: 21, lineHeight: 27, color: colors.ink, textAlign: 'center' },
  tap: { marginTop: 8 },
});