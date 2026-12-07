import { colors, fonts } from '@/theme/index';
import { Text as RNText, StyleSheet } from 'react-native';
import { Surface, Text, type TextTone } from '../atoms';

export type StatTileProps = {
  value: string | number;
  label: string;
  tone?: TextTone;
};

const TONE: Partial<Record<TextTone, string>> = { red: colors.red, green: colors.green, blue: colors.blue, gold: colors.warningText };

export function StatTile({ value, label, tone = 'default' }: StatTileProps) {
  return (
    <Surface style={styles.tile} gap={4} padding={14}>
      <RNText style={[styles.value, { color: TONE[tone] ?? colors.ink }]} accessibilityLabel={`${value} ${label}`}>
        {value}
      </RNText>
      <Text variant="small" tone="muted">{label}</Text>
    </Surface>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1 },
  value: { fontFamily: fonts.black, fontSize: 28, lineHeight: 32 },
});