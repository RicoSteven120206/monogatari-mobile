import { colors, size, space } from '@/theme/index';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

export type ScreenTemplateProps = {
  children: ReactNode;
  header?: ReactNode;
  footer?: ReactNode;
  scroll?: boolean;
  /** tepi yang dilindungi; layar di dalam tab cukup ['top'] karena tab bar sudah menjaga bawah */
  edges?: Edge[];
  background?: string;
  gap?: number;
};

export function ScreenTemplate({
  children,
  header,
  footer,
  scroll = true,
  edges = ['top', 'bottom'],
  background = colors.paper,
  gap = space.md + 2,
}: ScreenTemplateProps) {
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: background }]} edges={edges}>
      <View style={styles.column}>
        {header ? <View style={styles.header}>{header}</View> : null}
        {scroll ? (
          <ScrollView
            style={styles.flex}
            contentContainerStyle={[styles.content, { gap }]}
            keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.flex, styles.content, { gap }]}>{children}</View>
        )}
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  column: { flex: 1, width: '100%', maxWidth: size.contentMax, alignSelf: 'center' },
  flex: { flex: 1 },
  header: { paddingHorizontal: space.lg + 2, paddingTop: space.sm, paddingBottom: space.xs },
  content: { padding: space.lg + 2, paddingBottom: space.xxl, flexGrow: 1 },
  footer: { paddingHorizontal: space.lg + 2, paddingVertical: space.md, gap: space.sm },
});