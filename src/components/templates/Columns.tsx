// TEMPLATE (v8 · Paket B): dua kolom di desktop, satu kolom di HP.
// Pemakaian di dalam ScreenTemplate:
//   <Columns>
//     <Column>…bagian kiri…</Column>
//     <Column>…bagian kanan…</Column>
//   </Columns>
// - HP / web sempit: Columns & Column tidak membuat pembungkus apa pun, jadi isinya tetap menjadi
//   anak langsung ScreenTemplate (jarak antarbagian & urutan sama persis seperti sebelumnya).
// - Desktop (web ≥ 1024 px): berdampingan, rata atas. Kolom kiri sedikit lebih lebar.

import { useIsDesktop } from '@/hooks/useLayoutMode';
import { space } from '@/theme/index';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

export type ColumnsProps = { children: ReactNode; gap?: number };
export type ColumnProps = { children: ReactNode; gap?: number; /** perbandingan lebar, bawaan 1 */ flex?: number };

export function Columns({ children, gap = space.xl }: ColumnsProps) {
  const desktop = useIsDesktop();
  if (!desktop) return <>{children}</>;
  return <View style={[styles.row, { gap }]}>{children}</View>;
}

export function Column({ children, gap = space.md, flex = 1 }: ColumnProps) {
  const desktop = useIsDesktop();
  if (!desktop) return <>{children}</>;
  return <View style={[styles.col, { gap, flex }]}>{children}</View>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', width: '100%' },
  col: { minWidth: 0 },
});