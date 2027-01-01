// HALAMAN KARTU FLASHCARD (v8) — dibuka dari tab Progres ("Lihat semua kartu").
// Semua kartu yang sudah dibuat dari latihan, dengan:
//   - indikator terakhir (Lupa / Sulit / Bisa / Mudah / Baru) — dihitung otomatis dari cara menjawab
//   - riwayat indikator (kotak berwarna per sesi, maks. 8 terakhir)
//   - kapan muncul lagi (jadwal FSRS)
// Filter per indikator + cari kata/arti. Hanya tampilan: indikator tidak bisa diubah manual.

import { Icon, JpText, Text } from '@/components/atoms';
import { TopBar } from '@/components/molecules';
import { ScreenTemplate } from '@/components/templates';
import { useContent } from '@/hooks/useContent';
import { useApp } from '@/store/AppStore';
import { cardRows, INDICATOR_EMOJI, INDICATOR_LABEL, indicatorCounts, type CardRow, type Indicator } from '@/store/cardSelectors';
import { colors, fonts, gradeColors, radius, space } from '@/theme/index';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

type Filter = 'all' | Indicator;

const FILTERS: Filter[] = ['all', 'again', 'hard', 'good', 'easy', 'new'];

const SOFT: Record<Indicator, string> = {
  again: colors.redSoft,
  hard: colors.warningSoft,
  good: colors.greenSoft,
  easy: colors.blueSoft,
  new: colors.muted,
};

const indicatorColor = (k: Indicator) => (k === 'new' ? colors.ink2 : gradeColors[k]);

function Row({ r, first }: { r: CardRow; first: boolean }) {
  return (
    <View style={[styles.row, !first && styles.rowLine]}>
      <View style={styles.front}>
        <JpText size={r.front.length <= 2 ? 24 : 19}>{r.front}</JpText>
        {r.reading ? <JpText size={12} style={{ color: colors.ink3 }}>{r.reading}</JpText> : null}
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text variant="bodyBold" numberOfLines={1}>{r.meaning}</Text>
        <View style={styles.meta}>
          <Text variant="small" tone="muted">{r.kind}</Text>
          <View style={styles.hist}>
            {r.history.slice(-8).map((h, i) => (
              <View key={i} style={[styles.sq, { backgroundColor: gradeColors[h] }]} />
            ))}
          </View>
          {r.lastHints > 0 ? (
            <View style={styles.hintTag}>
              <Icon name="bulb-outline" size={11} color={colors.orange} />
              <Text variant="small" style={styles.hintText}>{r.lastHints}</Text>
            </View>
          ) : null}
        </View>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 4 }}>
        <View style={[styles.pill, { backgroundColor: SOFT[r.indicator] }]}>
          <Text variant="small" style={[styles.pillText, { color: indicatorColor(r.indicator) }]}>
            {INDICATOR_EMOJI[r.indicator]} {INDICATOR_LABEL[r.indicator]}
          </Text>
        </View>
        <Text variant="small" tone="muted" style={{ fontSize: 12 }}>{r.dueLabel}</Text>
      </View>
    </View>
  );
}

export default function KartuScreen() {
  const { state } = useApp();
  const { content } = useContent();
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');

  const rows = useMemo(() => cardRows(state, content), [state, content]);
  const counts = useMemo(() => indicatorCounts(state, content), [state, content]);
  const total = rows.length;

  const shown = rows.filter((r) => {
    if (filter !== 'all' && r.indicator !== filter) return false;
    const t = query.trim().toLowerCase();
    if (!t) return true;
    return r.front.includes(query.trim()) || (r.reading ?? '').includes(query.trim()) || r.meaning.toLowerCase().includes(t);
  });

  const back = () => (router.canGoBack() ? router.back() : router.replace('/progres'));

  return (
    <ScreenTemplate header={<TopBar title="Kartu flashcard" onBack={back} />} gap={space.md}>
      <Text tone="muted">
        {total} kartu dari latihanmu. Indikator dihitung otomatis dari cara kamu menjawab di flashcard: salah = Lupa, pakai petunjuk atau
        lambat = Sulit, benar = Bisa, cepat tanpa petunjuk = Mudah.
      </Text>

      <View style={styles.search}>
        <Icon name="search" size={17} color={colors.ink3} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Cari kata, huruf, atau arti…"
          placeholderTextColor={colors.placeholder}
          style={styles.input}
          accessibilityLabel="Cari kartu"
          autoCorrect={false}
          autoCapitalize="none"
        />
        {query ? (
          <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityRole="button" accessibilityLabel="Hapus pencarian">
            <Icon name="close-circle" size={17} color={colors.ink3} />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.filters}>
        {FILTERS.map((f) => {
          const on = filter === f;
          const n = f === 'all' ? total : counts[f];
          return (
            <Pressable
              key={f}
              onPress={() => setFilter(f)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={[styles.filter, on && styles.filterOn]}>
              <Text variant="small" style={[styles.filterText, on && { color: '#FFFFFF' }]}>
                {f === 'all' ? 'Semua' : `${INDICATOR_EMOJI[f]} ${INDICATOR_LABEL[f]}`} · {n}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.box}>
        {shown.length === 0 ? (
          <Text variant="small" tone="muted" style={{ paddingVertical: 16 }}>
            {total === 0 ? 'Belum ada kartu. Kartu dibuat dari latihan setiap pertemuan.' : 'Tidak ada kartu yang cocok.'}
          </Text>
        ) : (
          shown.map((r, i) => <Row key={r.id} r={r} first={i === 0} />)
        )}
      </View>

      <Text variant="small" tone="faint" align="center">Indikator tidak bisa diubah di sini.</Text>
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.line2,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    height: 46,
  },
  input: { flex: 1, fontFamily: fonts.medium, fontSize: 15, color: colors.ink, paddingVertical: 0 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  filter: { borderRadius: 99, borderWidth: 1.5, borderColor: colors.line2, backgroundColor: colors.surface, paddingHorizontal: 12, paddingVertical: 6 },
  filterOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  filterText: { fontFamily: fonts.bold, color: colors.ink2 },
  box: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, paddingHorizontal: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11 },
  rowLine: { borderTopWidth: 1, borderTopColor: colors.line },
  front: { width: 74 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  hist: { flexDirection: 'row', gap: 3 },
  sq: { width: 9, height: 9, borderRadius: 2 },
  hintTag: { flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: colors.warningSoft, borderRadius: 99, paddingHorizontal: 6 },
  hintText: { fontFamily: fonts.bold, fontSize: 11, color: colors.orange },
  pill: { borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3 },
  pillText: { fontFamily: fonts.extrabold, fontSize: 12 },
});