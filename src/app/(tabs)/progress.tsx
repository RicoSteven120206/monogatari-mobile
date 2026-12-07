import { Text } from '@/components/atoms';
import { StatTile } from '@/components/molecules';
import { ScreenTemplate } from '@/components/templates';
import { useContent } from '@/hooks/useContent';
import { dayName } from '@/lib/date';
import { MASTERED_STABILITY } from '@/lib/fsrs';
import { useApp } from '@/store/AppStore';
import {
    bestStreak,
    cardLevelCounts,
    categoryProgress,
    charLevel,
    helpLevel,
    reviewsLast7,
    streak,
    type CardLevel,
} from '@/store/selectors';
import { colors, fonts, jpFont, radius, shadow, space } from '@/theme/index';
import { Text as RNText, StyleSheet, View } from 'react-native';

/** Urutan huruf dasar (46) untuk grid — hanya tampilan; status diambil dari kartu. */
const HIRAGANA = [...'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん'];
const KATAKANA = [...'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン'];

const LEVEL_STYLE: Record<CardLevel, { bg: string; fg: string }> = {
  mature: { bg: colors.red, fg: '#FFFFFF' },
  learning: { bg: colors.redLine, fg: colors.ink },
  none: { bg: '#F2EEE5', fg: colors.ink3 },
};

function KanaGrid({ chars, level }: { chars: string[]; level: (c: string) => CardLevel }) {
  return (
    <View style={styles.grid}>
      {chars.map((c) => {
        const lv = level(c);
        return (
          <View key={c} style={[styles.cell, { backgroundColor: LEVEL_STYLE[lv].bg }]} accessibilityLabel={`${c}, ${lv === 'mature' ? 'dikuasai' : lv === 'learning' ? 'sedang dipelajari' : 'belum'}`}>
            <RNText style={[styles.cellText, { color: LEVEL_STYLE[lv].fg }]}>{c}</RNText>
          </View>
        );
      })}
    </View>
  );
}

export default function ProgresScreen() {
  const { state } = useApp();
  const { content } = useContent();
  const counts = cardLevelCounts(state);
  const cats = categoryProgress(state, content);
  const week = reviewsLast7(state);
  const maxReviews = Math.max(1, ...week.map((d) => d.reviews));
  const exam = state.profile.exam === 'JFT' ? 'JFT-Basic' : 'JLPT N4';
  const level = (c: string) => charLevel(state, content, c);

  return (
    <ScreenTemplate edges={['top']} gap={space.md}>
      <View style={{ gap: 4 }}>
        <Text variant="h1" accessibilityRole="header">Progres</Text>
        <Text tone="muted">Target: {exam} · Tahap {helpLevel(state)} bantuan</Text>
      </View>

      <View style={styles.stats}>
        <StatTile value={streak(state)} label="hari berturut-turut" />
        <StatTile value={bestStreak(state)} label="rekor terpanjang" />
      </View>
      <View style={styles.stats}>
        <StatTile value={counts.learning} label="sedang dipelajari 🌱" />
        <StatTile value={counts.mature} label="dikuasai 🌳" />
      </View>

      <View style={styles.tip}>
        <Text variant="small" style={{ lineHeight: 20 }}>
          <Text variant="small" style={{ fontFamily: fonts.extrabold }}>Dikuasai</Text> = kamu diperkirakan masih ingat kartu itu walau
          3 minggu tidak melihatnya (stability FSRS ≥ {MASTERED_STABILITY} hari). Kartu yang dikuasai tetap muncul, hanya makin jarang.
        </Text>
      </View>

      <Text variant="label" style={styles.ch}>PER KATEGORI</Text>
      {cats.map((c) => (
        <View key={c.key} style={styles.barRow}>
          <Text variant="body" style={styles.barLabel}>{c.label}</Text>
          <View style={styles.track}>
            <View style={[styles.fillMature, { width: `${(c.mature / c.total) * 100}%` }]} />
            <View style={[styles.fillLearning, { width: `${(c.learning / c.total) * 100}%` }]} />
          </View>
          <Text variant="bodyBold" style={styles.barNum}>{c.mature}/{c.total}</Text>
        </View>
      ))}

      <Text variant="label" style={styles.ch}>KARTU DIULANG 7 HARI TERAKHIR</Text>
      <View style={styles.chart}>
        {week.map((d) => (
          <View key={d.key} style={styles.barCol}>
            <Text variant="small" style={styles.barTop}>{d.reviews || ''}</Text>
            <View style={[styles.bar, { height: `${Math.max(2, (d.reviews / maxReviews) * 100)}%` }]} />
          </View>
        ))}
      </View>
      <View style={styles.days}>
        {week.map((d) => (
          <Text key={d.key} variant="small" tone="faint" align="center" style={{ flex: 1 }}>{dayName(d.key)}</Text>
        ))}
      </View>

      <Text variant="label" style={styles.ch}>HIRAGANA</Text>
      <KanaGrid chars={HIRAGANA} level={level} />
      <Text variant="label" style={styles.ch}>KATAKANA</Text>
      <KanaGrid chars={KATAKANA} level={level} />

      <View style={styles.legend}>
        {(['mature', 'learning', 'none'] as CardLevel[]).map((lv) => (
          <View key={lv} style={styles.legendItem}>
            <View style={[styles.sq, { backgroundColor: LEVEL_STYLE[lv].bg }]} />
            <Text variant="small" tone="muted">{lv === 'mature' ? 'dikuasai' : lv === 'learning' ? 'sedang dipelajari' : 'belum'}</Text>
          </View>
        ))}
      </View>
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', gap: 10 },
  tip: { backgroundColor: colors.warningSoft, borderWidth: 1, borderColor: colors.warningLine, borderRadius: radius.md, padding: 13 },
  ch: { marginTop: 6 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  barLabel: { width: 110 },
  track: { flex: 1, height: 10, borderRadius: 6, backgroundColor: colors.line, overflow: 'hidden', flexDirection: 'row' },
  fillMature: { height: '100%', backgroundColor: colors.red },
  fillLearning: { height: '100%', backgroundColor: colors.redLine },
  barNum: { minWidth: 44, textAlign: 'right' },
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    height: 150,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 6,
    ...shadow.sh1,
  },
  barCol: { flex: 1, height: '100%', justifyContent: 'flex-end', alignItems: 'stretch' },
  barTop: { textAlign: 'center', fontSize: 11, fontFamily: fonts.bold, color: colors.ink2 },
  bar: { backgroundColor: colors.red, borderTopLeftRadius: 4, borderTopRightRadius: 4, minHeight: 2 },
  days: { flexDirection: 'row', gap: 8, paddingHorizontal: 10, marginTop: -6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cell: { width: '18.4%', aspectRatio: 1.55, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  cellText: { fontSize: 17, fontFamily: jpFont, fontWeight: '500' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sq: { width: 14, height: 14, borderRadius: 4 },
});