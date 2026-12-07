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
};

const hasJapanese = (s: string) => /[぀-ヿ一-龯]/.test(s);

export function OptionItem({ text, subtitle, selected = false, state, onPress, japanese }: OptionItemProps) {
  const radio: RadioState = state ?? (selected ? 'on' : 'off');
  const border = state === 'right' ? colors.green : state === 'wrong' ? colors.red : selected ? colors.red : colors.line2;
  const bg = state === 'right' ? colors.greenSoft : state === 'wrong' ? colors.redSoft : selected ? colors.redSoft : colors.surface;
  const jp = japanese ?? hasJapanese(text);

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected, checked: selected }}
      accessibilityLabel={text}
      style={({ pressed }) => [styles.opt, { borderColor: border, backgroundColor: bg, transform: [{ scale: pressed ? 0.985 : 1 }] }]}>
      <Radio state={radio} size={20} />
      <View style={styles.body}>
        {jp ? <JpText size={18}>{text}</JpText> : <Text variant="bodyBold">{text}</Text>}
        {subtitle ? <Text variant="small" tone="muted">{subtitle}</Text> : null}
      </View>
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
});