// TEMPLATE: kerangka layar biasa.
// Area aman (notch/status bar) + latar kertas + lebar maksimal 480 px (nyaman di web)
// + header tetap di atas (opsional) + isi yang bisa digulir + footer tetap di bawah (opsional).
// v7: layar otomatis menghindari keyboard (KeyboardAvoidingView). Saat keyboard terbuka, isi layar
//     mengecil sehingga kolom input & footer tetap terlihat di atas keyboard.
//     scrollRef (opsional) dipakai layar yang perlu menggulir ke kolom yang sedang diisi.
// v8 · Paket B: DESKTOP (web ≥ 1024 px) — isi tidak lagi dikunci 480 px:
//     `wide`  = layar tab (Belajar, Simulasi, Progres, Profil) → lebar s.d. 1120 px (dipakai bersama <Columns>)
//     bawaan  = layar sesi / detail → 720 px di tengah. Jarak tepi lebih lega di desktop.
//     HP & web sempit tidak berubah.

import { DESKTOP_CONTENT, useIsDesktop } from '@/hooks/useLayoutMode';
import { colors, size, space } from '@/theme/index';
import type { ReactNode, Ref } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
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
  /** v7: false = jangan menggeser layar saat keyboard terbuka (default true) */
  avoidKeyboard?: boolean;
  /** v7: ref ke ScrollView isi layar, untuk scrollTo() ke kolom yang sedang diisi */
  scrollRef?: Ref<ScrollViewInstance>;
  /** v8: layar tab berisi 2 kolom di desktop (lebar s.d. 1120 px) */
  wide?: boolean;
};

export function ScreenTemplate({
  children,
  header,
  footer,
  scroll = true,
  edges = ['top', 'bottom'],
  background = colors.paper,
  gap = space.md + 2,
  avoidKeyboard = true,
  scrollRef,
  wide = false,
}: ScreenTemplateProps) {
  const kbEnabled = avoidKeyboard && Platform.OS !== 'web';
  const desktop = useIsDesktop();
  const column = desktop ? [styles.column, { maxWidth: wide ? DESKTOP_CONTENT.wide : DESKTOP_CONTENT.narrow }] : styles.column;
  const pad = desktop ? styles.desktopPad : null;
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: background }]} edges={edges}>
      <KeyboardAvoidingView style={styles.flex} behavior={kbEnabled ? 'padding' : undefined} enabled={kbEnabled}>
        <View style={column}>
          {header ? <View style={[styles.header, pad]}>{header}</View> : null}
          {scroll ? (
            <ScrollView
              ref={scrollRef}
              style={styles.flex}
              contentContainerStyle={[styles.content, pad, desktop && styles.desktopTop, { gap }]}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag">
              {children}
            </ScrollView>
          ) : (
            <View style={[styles.flex, styles.content, pad, { gap }]}>{children}</View>
          )}
          {footer ? <View style={[styles.footer, pad]}>{footer}</View> : null}
        </View>
      </KeyboardAvoidingView>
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
  desktopPad: { paddingHorizontal: space.xxl },
  desktopTop: { paddingTop: space.xl },
});