import { colors, size } from '@/theme/index';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, Text, type IconName } from '../atoms';

export type TopBarProps = {
  title: string;
  onBack?: () => void;
  /** "close" untuk sesi (flashcard, simulasi), "chevron-back" untuk halaman biasa */
  backIcon?: Extract<IconName, 'close' | 'chevron-back' | 'arrow-back'>;
  right?: ReactNode;
  inverse?: boolean; // untuk latar gelap (premium)
};

export function TopBar({ title, onBack, backIcon = 'chevron-back', right, inverse = false }: TopBarProps) {
  return (
    <View style={styles.row}>
      {onBack ? (
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel={backIcon === 'close' ? 'Tutup' : 'Kembali'}
          hitSlop={8}
          style={({ pressed }) => [styles.back, pressed && { backgroundColor: inverse ? 'rgba(255,255,255,0.12)' : colors.line }]}>
          <Icon name={backIcon} size={backIcon === 'close' ? 24 : 22} color={inverse ? '#FFFFFF' : colors.ink2} />
        </Pressable>
      ) : null}
      <Text variant="h3" tone={inverse ? 'inverse' : 'default'} style={styles.title} numberOfLines={1} accessibilityRole="header">
        {title}
      </Text>
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: size.touch },
  back: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginLeft: -8 },
  title: { flex: 1, fontSize: 17 },
  right: { flexShrink: 0, alignItems: 'flex-end' },
});