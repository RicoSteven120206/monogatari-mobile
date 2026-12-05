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

const hasJapanese = (s: string) => /[\u3040-\u30ff\u4e00-\u9faf]/.test(s);

export function OptionItem({ text, subtitle, selected = false, state, onPress, japanese }: OptionItemProps) {
  const radio: RadioState = state ?? (selected ? 'on' : 'off');
  const border = state === 'right' ? colors.green : state === 'wrong' ? colors.red : selected ? colors.red : colors.line;
  const bg = state === 'right' ? colors.greenSoft : state === 'wrong' ? colors.redSoft : selected ? colors.redSoft : colors.surface;
  const jp = japanese ?? hasJapanese(text);

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected, checked: selected }}
      accessibilityLabel={text}
      style={({ pressed }) => [styles.opt, { borderColor: border, backgroundColor: bg, opacity: pressed ? 0.85 : 1 }]}>
      <Radio state={radio} />
      <View style={styles.body}>
        {jp ? <JpText size={17}>{text}</JpText> : <Text variant="body">{text}</Text>}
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
    borderRadius: radius.md,
    paddingVertical: 13,
    paddingHorizontal: 14,
    minHeight: 52,
  },
  body: { flex: 1, gap: 2 },
});