// MOLECULE: satu pilihan jawaban bergaya APK (.opt): kotak putih bertepi, tepi merah saat dipilih,
// hijau/merah setelah dijawab. Dipakai di latihan, mini tes, simulasi, onboarding.
// v8: `struck` = pilihan dicoret oleh petunjuk (redup, dicoret, tidak bisa dipilih).

import { colors, radius } from '@/theme/index';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, JpText, Radio, Text, type RadioState } from '../atoms';

export type OptionItemProps = {
  text: string;
  subtitle?: string;
  selected?: boolean;
  state?: 'right' | 'wrong';
  onPress?: () => void;
  /** paksa tampilan teks Jepang; bawaan: dideteksi otomatis */
  japanese?: boolean;
  /** v8: dicoret oleh petunjuk */
  struck?: boolean;
};

const hasJapanese = (s: string) => /[぀-ヿ一-龯]/.test(s);

export function OptionItem({ text, subtitle, selected = false, state, onPress, japanese, struck = false }: OptionItemProps) {
  const radio: RadioState = state ?? (selected ? 'on' : 'off');
  const border = state === 'right' ? colors.green : state === 'wrong' ? colors.red : selected ? colors.red : colors.line2;
  const bg = state === 'right' ? colors.greenSoft : state === 'wrong' ? colors.redSoft : selected ? colors.redSoft : colors.surface;
  const jp = japanese ?? hasJapanese(text);
  const off = struck && !state;

  return (
    <Pressable
      onPress={off ? undefined : onPress}
      disabled={off || !onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected, checked: selected, disabled: off }}
      accessibilityLabel={off ? `${text}, dicoret petunjuk` : text}
      style={({ pressed }) => [
        styles.opt,
        { borderColor: border, backgroundColor: bg, transform: [{ scale: pressed ? 0.985 : 1 }] },
        off && styles.struck,
      ]}>
      <Radio state={radio} size={20} />
      <View style={styles.body}>
        {jp ? (
          <JpText size={18} style={off ? styles.strikeText : undefined}>{text}</JpText>
        ) : (
          <Text variant="bodyBold" style={off ? styles.strikeText : undefined}>{text}</Text>
        )}
        {subtitle ? <Text variant="small" tone="muted">{subtitle}</Text> : null}
      </View>
      {off ? <Text variant="small" tone="faint">dicoret petunjuk</Text> : null}
      {state === 'right' ? <Icon name="checkmark" size={20} color={colors.green} label="Benar" /> : null}
      {state === 'wrong' ? <Icon name="close" size={20} color={colors.red} label="Salah" /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  opt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1.5,
    borderBottomWidth: 3,
    borderRadius: radius.md + 2,
    paddingVertical: 14,
    paddingHorizontal: 15,
    minHeight: 56,
  },
  body: { flex: 1, gap: 2 },
  struck: { opacity: 0.45, backgroundColor: colors.muted, borderColor: colors.line, borderBottomWidth: 1.5 },
  strikeText: { textDecorationLine: 'line-through' },
});