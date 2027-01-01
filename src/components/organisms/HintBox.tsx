// ORGANISM (v8): petunjuk bertahap untuk soal flashcard & latihan.
//   - tombol "Petunjuk" dengan sisa petunjuk (maks. 2 per soal)
//     petunjuk 1 = bantuan isi (cara baca / huruf pertama / arti)
//     petunjuk 2 = dua pilihan salah dicoret (dikerjakan oleh layar lewat `eliminated`)
//   - link "Lihat jawaban" (opsional) → indikator kartu = Lupa
//   - kotak petunjuk berlabel "Maks. Sulit" supaya pengguna tahu akibatnya
// Komponen ini hanya tampilan; jumlah petunjuk disimpan oleh layar pemakainya.

import { colors, fonts, radius } from '@/theme/index';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, Text } from '../atoms';

export type HintBoxProps = {
  /** petunjuk yang sudah dipakai (0–max) */
  used: number;
  max?: number;
  /** teks petunjuk 1 */
  hint: string;
  /** soal sudah dijawab: tombol disembunyikan, kotak tetap tampil jika petunjuk dipakai */
  answered: boolean;
  onHint: () => void;
  /** tampilkan link "Lihat jawaban" (flashcard) */
  onReveal?: () => void;
  /** teks akibat memakai petunjuk, bawaan "Maks. Sulit" */
  effect?: string;
};

export function HintBox({ used, max = 2, hint, answered, onHint, onReveal, effect = 'Maks. Sulit' }: HintBoxProps) {
  const left = Math.max(0, max - used);

  return (
    <View style={styles.wrap}>
      {!answered ? (
        <View style={styles.row}>
          <Pressable
            onPress={left > 0 ? onHint : undefined}
            disabled={left === 0}
            accessibilityRole="button"
            accessibilityLabel={left > 0 ? `Petunjuk, sisa ${left}` : 'Petunjuk habis'}
            style={({ pressed }) => [styles.btn, left === 0 && styles.btnOff, pressed && { opacity: 0.75 }]}>
            <Icon name="bulb-outline" size={16} color={left > 0 ? colors.orange : colors.ink3} />
            <Text variant="small" style={[styles.btnText, left === 0 && { color: colors.ink3 }]}>
              {left > 0 ? 'Petunjuk' : 'Petunjuk habis'}
            </Text>
            {left > 0 ? (
              <View style={styles.count}>
                <Text variant="small" color="#FFFFFF" style={styles.countText}>{left}</Text>
              </View>
            ) : null}
          </Pressable>
          {onReveal ? (
            <Pressable onPress={onReveal} accessibilityRole="button" hitSlop={8}>
              <Text variant="small" tone="muted" style={styles.reveal}>Lihat jawaban</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {used > 0 ? (
        <View style={styles.box} accessibilityLiveRegion="polite">
          <Icon name="bulb" size={18} color={colors.orange} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="small" style={styles.boxText}>
              <Text variant="small" style={styles.bold}>Petunjuk 1: </Text>
              {hint}
            </Text>
            {used > 1 ? (
              <Text variant="small" style={styles.boxText}>
                <Text variant="small" style={styles.bold}>Petunjuk 2: </Text>
                dua pilihan salah sudah dicoret.
              </Text>
            ) : null}
          </View>
          <View style={styles.effect}>
            <Text variant="small" style={styles.effectText}>{effect}</Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.warningSoft,
    borderWidth: 1.5,
    borderColor: colors.warningLine,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  btnOff: { backgroundColor: colors.muted, borderColor: colors.line },
  btnText: { fontFamily: fonts.bold, color: colors.warningText },
  count: { backgroundColor: colors.orange, borderRadius: 99, minWidth: 20, paddingHorizontal: 6, alignItems: 'center' },
  countText: { fontFamily: fonts.extrabold, fontSize: 11.5, lineHeight: 17 },
  reveal: { fontFamily: fonts.semibold, textDecorationLine: 'underline' },
  box: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: colors.warningSoft,
    borderWidth: 1.5,
    borderColor: colors.warningLine,
    borderRadius: radius.md,
    padding: 12,
  },
  boxText: { color: colors.warningText, lineHeight: 19 },
  bold: { fontFamily: fonts.bold, color: colors.warningText },
  effect: { backgroundColor: colors.surface, borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3 },
  effectText: { fontFamily: fonts.extrabold, fontSize: 11.5, color: colors.orange },
});