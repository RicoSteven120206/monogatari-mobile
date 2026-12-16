import { Text } from '@/components/atoms';
import { TopBar } from '@/components/molecules';
import { ScreenTemplate } from '@/components/templates';
import { useContent } from '@/hooks/useContent';
import { speakJa } from '@/lib/speech';
import { useApp } from '@/store/AppStore';
import { categoryStats, kanaItems } from '@/store/progressSelectors';
import { colors, fonts, jpFont, radius, shadow, space } from '@/theme/index';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text as RNText, StyleSheet, View } from 'react-native';

type ScriptTab = 'hiragana' | 'katakana' | 'kanji';
const TAB_JP: Record<ScriptTab, string> = { hiragana: 'ひらがな', katakana: 'カタカナ', kanji: '漢字' };
const TAB_ID: Record<ScriptTab, string> = { hiragana: 'Hiragana', katakana: 'Katakana', kanji: 'Kanji' };

export default function HurufScreen() {
  const params = useLocalSearchParams<{ script?: string }>();
  const start: ScriptTab = params.script === 'katakana' || params.script === 'kanji' ? params.script : 'hiragana';
  const [tab, setTab] = useState<ScriptTab>(start);
  const { state } = useApp();
  const { content } = useContent();
  const stats = categoryStats(state, content);
  const stat = stats.find((c) => c.key === tab)!;
  const items = kanaItems(state, content, tab);
  const known = stat.learning + stat.mature;
  const pct = (k: ScriptTab) => {
    const c = stats.find((x) => x.key === k)!;
    return Math.round(((c.learning + c.mature) / c.total) * 100);
  };
  const close = () => (router.canGoBack() ? router.back() : router.replace('/progres'));

  return (
    <ScreenTemplate header={<TopBar title="Huruf" onBack={close} />} gap={space.md}>
      <View style={styles.seg} accessibilityRole="tablist">
        {(Object.keys(TAB_JP) as ScriptTab[]).map((k) => (
          <Pressable key={k} onPress={() => setTab(k)} style={[styles.segItem, tab === k && styles.segOn]} accessibilityRole="tab" accessibilityState={{ selected: tab === k }}>
            <RNText style={[styles.segText, tab === k && { color: colors.ink }]}>
              {TAB_JP[k]} {pct(k)}%
            </RNText>
          </Pressable>
        ))}
      </View>

      <View style={[styles.card, styles.summary]}>
        <RNText style={styles.big}>
          {known}
          <RNText style={styles.bigOf}>/{stat.total}</RNText>
        </RNText>
        <View style={{ flex: 1 }}>
          <Text variant="bodyBold">{TAB_ID[tab]} dipelajari · {stat.mature} dikuasai</Text>
          <Text variant="small" tone="muted">{stat.sub}</Text>
        </View>
      </View>

      <View style={styles.grid}>
        {items.map((it) => {
          const on = it.level !== 'none';
          return (
            <Pressable
              key={it.char}
              onPress={() => speakJa(it.char)}
              style={[
                styles.cell,
                tab === 'kanji' && styles.cellKanji,
                it.level === 'mature' ? styles.cellMature : on ? styles.cellLearning : styles.cellNone,
              ]}
              accessibilityRole="button"
              accessibilityLabel={`${it.char}${it.romaji ? `, ${it.romaji}` : ''}, ${it.level === 'mature' ? 'dikuasai' : on ? 'sedang dipelajari' : 'belum'}`}>
              <RNText style={[styles.cellText, !on && { color: '#C2C5D2' }, it.level === 'mature' && { color: '#FFFFFF' }]}>{it.char}</RNText>
              {on && it.romaji ? <RNText style={[styles.cellRo, it.level === 'mature' && { color: 'rgba(255,255,255,0.85)' }]}>{it.romaji.split(' ')[0]}</RNText> : null}
              {tab === 'kanji' && it.meaning ? <RNText style={styles.cellMean}>{it.meaning}</RNText> : null}
            </Pressable>
          );
        })}
      </View>

      <View style={styles.legend}>
        <Legend color={colors.red} label="dikuasai" />
        <Legend color={colors.redLine} label="sedang dipelajari" />
        <Legend color="#FFFFFF" border label="belum" />
      </View>
    </ScreenTemplate>
  );
}

function Legend({ color, label, border }: { color: string; label: string; border?: boolean }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.dot, { backgroundColor: color }, border && { borderWidth: 1, borderStyle: 'dashed', borderColor: colors.line2 }]} />
      <Text variant="small" tone="muted">{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  seg: { flexDirection: 'row', backgroundColor: colors.muted, borderRadius: 14, padding: 4, gap: 4 },
  segItem: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 11 },
  segOn: { backgroundColor: colors.surface, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
  segText: { fontFamily: fonts.extrabold, fontSize: 12.5, color: colors.ink2 },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, padding: 14, ...shadow.sh1 },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  big: { fontFamily: fonts.extrabold, fontSize: 30, color: colors.red },
  bigOf: { fontSize: 15, color: colors.ink3 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cell: { width: '18.6%', height: 50, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  cellKanji: { width: '31.8%', height: 92 },
  cellMature: { backgroundColor: colors.red },
  cellLearning: { backgroundColor: colors.redLine },
  cellNone: { backgroundColor: colors.surface, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.line2 },
  cellText: { fontFamily: jpFont, fontSize: 19, fontWeight: '600', color: colors.ink },
  cellRo: { fontFamily: fonts.semibold, fontSize: 9.5, color: colors.ink2, marginTop: -2 },
  cellMean: { fontFamily: fonts.regular, fontSize: 11, color: colors.ink2 },
  legend: { flexDirection: 'row', gap: 14, flexWrap: 'wrap' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 12, height: 12, borderRadius: 6 },
});