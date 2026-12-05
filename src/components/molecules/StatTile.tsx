import { StyleSheet } from 'react-native';
import { Surface, Text, type TextTone } from '../atoms';

export type StatTileProps = {
  value: string | number;
  label: string;
  tone?: TextTone;
};

export function StatTile({ value, label, tone = 'default' }: StatTileProps) {
  return (
    <Surface style={styles.tile} gap={2} padding={12}>
      <Text variant="h1" tone={tone} align="center" accessibilityLabel={`${value} ${label}`}>
        {value}
      </Text>
      <Text variant="small" tone="muted" align="center">
        {label}
      </Text>
    </Surface>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1, alignItems: 'center' },
});