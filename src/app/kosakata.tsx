import { Text } from '@/components/atoms';
import { TopBar } from '@/components/molecules';
import { ScreenTemplate } from '@/components/templates';
import { useContent } from '@/hooks/useContent';
import { formatDate } from '@/lib/date';
import { speakJa } from '@/lib/speech';
import { useApp } from '@/store/AppStore';
import { vocabList, type VocabItem } from '@/store/progressSelectors';
import { colors, fonts, jpFont, radius, shadow, space } from '@/theme/index';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text as RNText, StyleSheet, View } from 'react-native';

type Filter = 'sudah' | 'belum' | 'semua';

function Strength({ n }: { n: number }) {
  return (
    <View style={styles.bars} accessibilityLabel={`kekuatan ingatan ${n} dari 5`}>
      {[0, 1, 2, 3, 4].map((b) => (
        <View key={b} style={[styles.barS, { height: 6 + b * 2, backgroundColor: b < n ? (n === 5 ? colors.red : colors.redLine) : colors.line }]} />
      ))}
    </View>
  );
}

function Row({ v, first }: { v: VocabItem; first: boolean }) {
  const learned = v.level !== 'none';
  return (
    <Pressable
      onPress={() => speakJa(v.reading ?? v.front)}
      style={[styles.row, !first && styles.rowLine]}
      accessibilityRole="button"
      accessibilityLabel={`${v.front}, ${v.romaji}, ${v.meaning}`}>
      <View style={{ width: 74 }}>
        <RNText style={[styles.jp, !learned && { color: colors.ink3 }]}>{v.front}</RNText>
        {v.reading ? <RNText style={styles.reading}>{v.reading}</RNText> : null}
      </View>
      <View style={{ flex: 1 }}>
        <RNText style={[styles.mean, !learned && { color: colors.ink2 }]}>{v.meaning}</RNText>
        <RNText style={styles.sub}>
          {v.romaji} · {learned && v.due ? `ulang ${formatDate(new Date(v.due))}` : v.meetingTitle}
        </RNText>
      </View>
      {learned ? <Strength n={v.strength} /> : <RNText style={styles.lock}>belum</RNText>}
    </Pressable>
  );
}

export default function KosakataScreen() {
  const { state } = useApp();
  const { content } = useContent();
  const [filter, setFilter] = useState<Filter>('sudah');
  const all = vocabList(state, content);
  const learned = all.filter((v) => v.level !== 'none');
  const notYet = all.filter((v) => v.level === 'none');
  const mature = all.filter((v) => v.level === 'mature').length;
  const shown = filter === 'sudah' ? learned : filter === 'belum' ? notYet : all;
  const pct = Math.round((learned.length / Math.max(1, all.length)) * 100);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/progres'));

  return (
    <ScreenTemplate header={<TopBar title="Kosakata" onBack={close} />} gap={space.md}>
      <View style={styles.card}>
        <View style={styles.between}>
          <Text variant="bodyBold">{learned.length} dari {all.length} kata ({pct}%)</Text>
          <Text variant="small" tone="muted" style={{ fontFamily: fonts.bold }}>{mature} dikuasai</Text>
        </View>
        <View style={styles.track}>
          <View style={{ width: `${(mature / Math.max(1, all.length)) * 100}%`, backgroundColor: colors.red }} />
          <View style={{ width: `${((learned.length - mature) / Math.max(1, all.length)) * 100}%`, backgroundColor: colors.redLine }} />
        </View>
      </View>

      <View style={styles.seg} accessibilityRole="tablist">
        {(
          [
            ['sudah', `Sudah · ${learned.length}`],
            ['belum', `Belum · ${notYet.length}`],
            ['semua', 'Semua'],
          ] as [Filter, string][]
        ).map(([k, label]) => (
          <Pressable key={k} onPress={() => setFilter(k)} style={[styles.segItem, filter === k && styles.segOn]} accessibilityRole="tab" accessibilityState={{ selected: filter === k }}>
            <RNText style={[styles.segText, filter === k && { color: colors.ink }]}>{label}</RNText>
          </Pressable>
        ))}
      </View>

      <View style={[styles.card, { paddingVertical: 2 }]}>
        {shown.length === 0 ? (
          <Text variant="small" tone="muted" style={{ paddingVertical: 14 }}>
            {filter === 'belum' ? 'Semua kata di kurikulum sudah dipelajari 🎉' : 'Belum ada kata. Selesaikan pertemuan pertama dulu.'}
          </Text>
        ) : (
          shown.map((v, i) => <Row key={v.id} v={v} first={i === 0} />)
        )}
      </View>
      <Text variant="small" tone="faint" align="center">
        Batang = kekuatan ingatan (FSRS). 5 batang merah = dikuasai. Ketuk kata untuk mendengar.
      </Text>
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, padding: 14, gap: 8, ...shadow.sh1 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  track: { flexDirection: 'row', height: 10, borderRadius: 6, overflow: 'hidden', backgroundColor: colors.line },
  seg: { flexDirection: 'row', backgroundColor: colors.muted, borderRadius: 14, padding: 4, gap: 4 },
  segItem: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 11 },
  segOn: { backgroundColor: colors.surface, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
  segText: { fontFamily: fonts.extrabold, fontSize: 12.5, color: colors.ink2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  rowLine: { borderTopWidth: 1, borderTopColor: colors.line },
  jp: { fontFamily: jpFont, fontSize: 19, fontWeight: '700', color: colors.ink },
  reading: { fontFamily: jpFont, fontSize: 11, color: colors.ink3 },
  mean: { fontFamily: fonts.bold, fontSize: 13.5, color: colors.ink },
  sub: { fontFamily: fonts.regular, fontSize: 11.5, color: colors.ink3 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 2, height: 16 },
  barS: { width: 5, borderRadius: 2 },
  lock: { fontFamily: fonts.bold, fontSize: 11, color: colors.ink3, backgroundColor: colors.muted, borderRadius: 99, paddingHorizontal: 8, paddingVertical: 3, overflow: 'hidden' },
});