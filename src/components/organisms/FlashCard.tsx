import type { CardFace } from '@/lib/cards';
import { colors, radius } from '@/theme/index';
import { useEffect, useRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Icon, JpText, Text } from '../atoms';

export type FlashCardProps = {
  face: CardFace;
  flipped: boolean;
  onFlip: () => void;
  onSpeak?: () => void;
};

const KIND_LABEL: Record<CardFace['kind'], string> = {
  huruf: 'Bagaimana bacanya?',
  kanji: 'Apa bacaan dan artinya?',
  kata: 'Apa bacaan dan artinya?',
};

export function FlashCard({ face, flipped, onFlip, onSpeak }: FlashCardProps) {
  const anim = useRef(new Animated.Value(flipped ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(anim, {
      toValue: flipped ? 1 : 0,
      friction: 7,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [flipped, anim]);

  const scaleX = anim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.92, 1] });
  const long = face.front.length > 3;

  return (
    <Pressable
      style={styles.press}
      onPress={flipped ? undefined : onFlip}
      accessibilityRole="button"
      accessibilityLabel={flipped ? `${face.front}, ${face.romaji}, ${face.meaning ?? ''}` : `Kartu ${face.front}. Ketuk untuk melihat jawaban`}>
      <Animated.View style={[styles.card, { transform: [{ scaleX }] }]}>
        {!flipped ? (
          <>
            <Text variant="label">{KIND_LABEL[face.kind]}</Text>
            <JpText size={long ? 48 : 76} align="center">{face.front}</JpText>
            <Text variant="small" tone="muted" style={styles.hint}>ketuk untuk melihat jawaban</Text>
          </>
        ) : (
          <>
            {face.reading ? <JpText size={18} color={colors.ink2}>{face.reading}</JpText> : null}
            <JpText size={long ? 40 : 62} align="center">{face.front}</JpText>
            <Text variant="h2">{face.romaji}</Text>
            {face.meaning ? <Text align="center">{face.meaning}</Text> : null}
            <View style={styles.metaRow}>
              <Text variant="small" tone="muted">{face.partOfSpeech ?? face.kind}</Text>
              {onSpeak ? (
                <Pressable onPress={onSpeak} hitSlop={10} accessibilityRole="button" accessibilityLabel="Dengar lagi" style={styles.speak}>
                  <Icon name="volume-high" size={18} color={colors.ink2} />
                  <Text variant="small" tone="muted">dengar</Text>
                </Pressable>
              ) : null}
            </View>
          </>
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  press: { flex: 1, minHeight: 260 },
  card: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 6,
  },
  hint: { marginTop: 14 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 6 },
  speak: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});