import { colors, radius } from '@/theme/index';
import type { StoryToken, Word } from '@/types/content';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Button, Icon, JpText, Pill, Surface, Text } from '../atoms';

export type WordSheetProps = {
  token: StoryToken | null;     // null = tertutup
  word?: Word;                  // data kosakata jika token tersambung ke kata
  cardInfo?: string;            // contoh "Sudah di flashcard · ulang 8 Des 2026"
  onClose: () => void;
  onSpeak?: (text: string) => void;
};

export function WordSheet({ token, word, cardInfo, onClose, onSpeak }: WordSheetProps) {
  return (
    <Modal visible={!!token} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Tutup" />
      {token ? (
        <View style={styles.sheet} accessibilityViewIsModal>
          <View style={styles.head}>
            <Pill text={token.type === 'bunpo' ? 'BUNPO' : 'KOTOBA'} tone={token.type === 'bunpo' ? 'blue' : 'yellow'} />
            {onSpeak ? (
              <Pressable onPress={() => onSpeak(token.furigana ?? token.text)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Dengar">
                <Icon name="volume-high" size={22} color={colors.ink2} />
              </Pressable>
            ) : null}
          </View>

          {token.furigana ? <JpText size={16} color={colors.ink2}>{token.furigana}</JpText> : null}
          <JpText size={36}>{token.text}</JpText>
          <Text variant="h3">
            {[token.romaji, token.meaning].filter(Boolean).join(' · ')}
          </Text>
          {word ? <Text variant="small" tone="muted">{word.partOfSpeech}</Text> : null}
          {token.note ? <Text variant="small">{token.note}</Text> : null}

          {cardInfo ? (
            <Surface tone="paper" padding={10}>
              <Text variant="small" tone="muted">{cardInfo}</Text>
            </Surface>
          ) : null}

          <Button title="Tutup" kind="secondary" onPress={onClose} style={styles.close} />
        </View>
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.overlay },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: 20,
    paddingBottom: 28,
    gap: 6,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  close: { marginTop: 8 },
});