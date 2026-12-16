import { Text } from '@/components/atoms';
import { StatTile } from '@/components/molecules';
import { ScreenTemplate } from '@/components/templates';
import { useContent } from '@/hooks/useContent';
import { dayKey, dayName, formatDate } from '@/lib/date';
import { JFT, N4 } from '@/lib/exam';
import { MASTERED_STABILITY } from '@/lib/fsrs';
import { useApp } from '@/store/AppStore';
import {
  bestStreak,
  cardLevelCounts,
  categoryProgress,
  charLevel,
  daysToExam,
  helpLevel,
  journey,
  reviewsLast7,
  streak,
  weakestSection,
  weekSummary,
  type CardLevel,
} from '@/store/selectors';
import { colors, fonts, jpFont, radius, shadow, space } from '@/theme/index';
import { router } from 'expo-router';
import { Pressable, Text as RNText, StyleSheet, View } from 'react-native';

/** Urutan huruf dasar (46) untuk grid — hanya tampilan; status diambil dari kartu. */
const HIRAGANA = [...'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん'];
const KATAKANA = [...'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン'];

const LEVEL_STYLE: Record<CardLevel, { bg: string; fg: string }> = {
  mature: { bg: colors.red, fg: '#FFFFFF' },
  learning: { bg: colors.redLine, fg: colors.ink },
  none: { bg: '#F2EEE5', fg: colors.ink3 },
};
const LEVEL_LABEL: Record<CardLevel, string> = { mature: 'dikuasai', learning: 'sedang dipelajari', none: 'belum' };

function KanaGrid({ chars, level }: { chars: string[]; level: (c: string) => CardLevel }) {
  return (
    <View style={styles.grid}>
      {chars.map((c) => {
        const lv = level(c);
        return (
          <View key={c} style={[styles.cell, { backgroundColor: LEVEL_STYLE[lv].bg }]} accessibilityLabel={`${c}, ${LEVEL_LABEL[lv]}`}>
            <RNText style={[styles.cellText, { color: LEVEL_STYLE[lv].fg }]}>{c}</RNText>
          </View>
        );
      })}
    </View>
  );
}

function Legend({ levels }: { levels: CardLevel[] }) {
  return (
    <View style={styles.legend}>
      {levels.map((lv) => (
        <View key={lv} style={styles.legendItem}>
          <View style={[styles.sq, { backgroundColor: LEVEL_STYLE[lv].bg }]} />
          <Text variant="small" tone="muted">{LEVEL_LABEL[lv]}</Text>
        </View>
      ))}
    </View>
  );
}

export default function ProgresScreen() {
  const { state } = useApp();
  const { content } = useContent();
  const { profile } = state;
  const counts = cardLevelCounts(state);
  const cats = categoryProgress(state, content);
  const week = reviewsLast7(state);
  const sum = weekSummary(state);
  const trip = journey(state, content);
  const weak = weakestSection(state);
  const maxReviews = Math.max(1, ...week.map((d) => d.reviews));
  const today = dayKey();
  const exam = profile.exam === 'JFT' ? 'JFT-Basic' : 'JLPT N4';
  const examDays = daysToExam(state);
  const level = (c: string) => charLevel(state, content, c);
  const attempts = state.attempts.slice(0, 5);

  return (
    <ScreenTemplate edges={['top']} gap={space.md}>
      <View style={{ gap: 4 }}>
        <Text variant="h1" accessibilityRole="header">Progres</Text>
        <Text tone="muted">Target: {exam} · Tahap {helpLevel(state)} bantuan</Text>
      </View>

      {examDays !== null && examDays >= 0 ? (
        <View style={styles.pill2}>
          <Text variant="small" tone="blue" style={styles.pill2Text}>
            📅 {examDays === 0 ? `Hari ini ujian ${exam}. Semangat!` : `${examDays} hari menuju ${exam}`}
          </Text>
        </View>
      ) : null}

      {/* ----- 4 kotak angka ----- */}
      <View style={styles.stats}>
        <StatTile value={streak(state)} label="hari berturut-turut 🔥" />
        <StatTile value={bestStreak(state)} label="rekor terpanjang" />
      </View>
      <View style={styles.stats}>
        <StatTile value={counts.learning} label="sedang dipelajari 🌱" />
        <StatTile value={counts.mature} label="dikuasai 🌳" tone={counts.mature > 0 ? 'green' : 'default'} />
      </View>

      <View style={styles.tip}>
        <Text variant="small" style={{ lineHeight: 20 }}>
          <Text variant="small" style={{ fontFamily: fonts.extrabold }}>Dikuasai</Text> = kamu diperkirakan masih ingat kartu itu walau
          3 minggu tidak melihatnya (stability FSRS ≥ {MASTERED_STABILITY} hari). Kartu yang dikuasai tetap muncul, hanya makin jarang.
        </Text>
      </View>

      {/* ----- minggu ini ----- */}
      <Text variant="label" style={styles.ch}>MINGGU INI</Text>
      <View style={styles.stats}>
        <StatTile value={sum.minutes} label="menit belajar" />
        <StatTile value={`${sum.activeDays}/7`} label="hari aktif" tone={sum.activeDays >= 5 ? 'green' : 'default'} />
        <StatTile value={sum.reviews} label="kartu diulang" />
      </View>
      <Text variant="small" tone="faint">
        {sum.activeDays >= 5 ? 'Ritme bagus! Belajar 5 hari atau lebih dalam seminggu membuat ingatan bertahan.' : 'Target: aktif minimal 5 dari 7 hari, cukup ± 15 menit per hari.'}
      </Text>

      {/* ----- per kategori ----- */}
      <Text variant="label" style={styles.ch}>PER KATEGORI</Text>
      {cats.map((c) => {
        const known = c.mature + c.learning;
        return (
          <View key={c.key} style={styles.barRow} accessibilityLabel={`${c.label}: ${known} dari ${c.total} sudah jadi kartu, ${c.mature} dikuasai`}>
            <Text variant="body" style={styles.barLabel}>{c.label}</Text>
            <View style={styles.track}>
              <View style={[styles.fillMature, { width: `${(c.mature / c.total) * 100}%` }]} />
              <View style={[styles.fillLearning, { width: `${(c.learning / c.total) * 100}%` }]} />
            </View>
            <View style={styles.barNumBox}>
              <Text variant="bodyBold" style={styles.barNum}>{known}/{c.total}</Text>
              <Text variant="small" tone={c.mature > 0 ? 'green' : 'faint'} style={styles.barSub}>{c.mature} dikuasai</Text>
            </View>
          </View>
        );
      })}
      <Legend levels={['mature', 'learning']} />

      {/* ----- grafik 7 hari ----- */}
      <Text variant="label" style={styles.ch}>KARTU DIULANG 7 HARI TERAKHIR</Text>
      <View style={styles.chart}>
        {week.map((d) => (
          <View key={d.key} style={styles.barCol}>
            <Text variant="small" style={styles.barTop}>{d.reviews || ''}</Text>
            <View style={[styles.bar, d.key !== today && styles.barPast, { height: `${Math.max(2, (d.reviews / maxReviews) * 100)}%` }]} />
          </View>
        ))}
      </View>
      <View style={styles.days}>
        {week.map((d) => (
          <Text key={d.key} variant="small" tone={d.key === today ? 'red' : 'faint'} align="center" style={[{ flex: 1 }, d.key === today && { fontFamily: fonts.bold }]}>
            {d.key === today ? 'Hari ini' : dayName(d.key)}
          </Text>
        ))}
      </View>

      {/* ----- perjalanan belajar ----- */}
      <Text variant="label" style={styles.ch}>PERJALANAN BELAJAR</Text>
      <View style={styles.box}>
        <JourneyRow icon="物" label="Pertemuan selesai" value={`${trip.meetingsDone}/${trip.meetingsTotal}`} ratio={trip.meetingsDone / Math.max(1, trip.meetingsTotal)} />
        <JourneyRow icon="話" label="Cerita dibaca" value={`${trip.storiesDone}/${trip.storiesTotal}`} ratio={trip.storiesDone / Math.max(1, trip.storiesTotal)} />
        <JourneyRow icon="模" label="Simulasi dikerjakan" value={`${trip.simulations}×`} />
      </View>

      {/* ----- riwayat simulasi ----- */}
      <Text variant="label" style={styles.ch}>RIWAYAT SIMULASI</Text>
      {attempts.length === 0 ? (
        <View style={styles.box}>
          <Text variant="small" tone="muted">Belum ada simulasi. Coba simulasi gratis di tab Tes untuk melihat kesiapanmu.</Text>
          <Pressable onPress={() => router.push('/tes')} accessibilityRole="link" hitSlop={8}>
            <Text variant="small" tone="blue" style={{ fontFamily: fonts.bold }}>Buka tab Tes ›</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.box}>
          {attempts.map((a, i) => {
            const max = a.exam === 'JFT' ? JFT.max : N4.total;
            return (
              <View key={a.id} style={[styles.attempt, i > 0 && styles.attemptLine]}>
                <View style={{ flex: 1 }}>
                  <Text variant="bodyBold">{a.score}/{max}</Text>
                  <Text variant="small" tone="muted">
                    {formatDate(new Date(a.at))} · benar {a.correct}/{a.total}
                  </Text>
                </View>
                <Text variant="small" tone={a.passed ? 'green' : 'red'} style={{ fontFamily: fonts.bold }}>
                  {a.exam === 'JFT' ? `Level ${a.level}` : a.passed ? 'Lulus' : 'Belum lulus'}
                </Text>
              </View>
            );
          })}
          {weak ? (
            profile.premium ? (
              <View style={styles.weak}>
                <Text variant="small">
                  <Text variant="small" style={{ fontFamily: fonts.bold }}>Bagian terlemah: </Text>
                  {weak.name} ({weak.correct}/{weak.total} benar). Ulangi materi dan latihan di bagian ini dulu.
                </Text>
              </View>
            ) : (
              <Pressable onPress={() => router.push('/premium')} style={styles.weakLocked} accessibilityRole="button">
                <Text variant="small" tone="muted">🔒 Analisis bagian terlemah tersedia di Premium ›</Text>
              </Pressable>
            )
          ) : null}
        </View>
      )}

      {/* ----- grid huruf ----- */}
      <Text variant="label" style={styles.ch}>HIRAGANA</Text>
      <KanaGrid chars={HIRAGANA} level={level} />
      <Text variant="label" style={styles.ch}>KATAKANA</Text>
      <KanaGrid chars={KATAKANA} level={level} />
      <Legend levels={['mature', 'learning', 'none']} />
    </ScreenTemplate>
  );
}

function JourneyRow({ icon, label, value, ratio }: { icon: string; label: string; value: string; ratio?: number }) {
  return (
    <View style={styles.jRow}>
      <View style={styles.jIc}>
        <RNText style={styles.jIcText}>{icon}</RNText>
      </View>
      <View style={{ flex: 1, gap: 5 }}>
        <View style={styles.jHead}>
          <Text variant="body">{label}</Text>
          <Text variant="bodyBold">{value}</Text>
        </View>
        {ratio !== undefined ? (
          <View style={styles.jTrack}>
            <View style={[styles.jFill, { width: `${Math.min(1, ratio) * 100}%` }]} />
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', gap: 10 },
  pill2: { alignSelf: 'flex-start', backgroundColor: colors.blueSoft2, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 7 },
  pill2Text: { fontFamily: fonts.bold },
  tip: { backgroundColor: colors.warningSoft, borderWidth: 1, borderColor: colors.warningLine, borderRadius: radius.md, padding: 13 },
  ch: { marginTop: 6 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  barLabel: { width: 84 },
  track: { flex: 1, height: 10, borderRadius: 6, backgroundColor: colors.line, overflow: 'hidden', flexDirection: 'row' },
  fillMature: { height: '100%', backgroundColor: colors.red },
  fillLearning: { height: '100%', backgroundColor: colors.redLine },
  barNumBox: { minWidth: 70, alignItems: 'flex-end' },
  barNum: { textAlign: 'right' },
  barSub: { fontSize: 11, lineHeight: 14, textAlign: 'right' },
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
  barPast: { backgroundColor: '#E5867E' },
  days: { flexDirection: 'row', gap: 8, paddingHorizontal: 10, marginTop: -6 },
  box: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, padding: 14, gap: 12, ...shadow.sh1 },
  jRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  jIc: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.redSoft, alignItems: 'center', justifyContent: 'center' },
  jIcText: { fontFamily: jpFont, fontSize: 17, color: colors.red, fontWeight: '700' },
  jHead: { flexDirection: 'row', justifyContent: 'space-between' },
  jTrack: { height: 6, borderRadius: 4, backgroundColor: colors.line, overflow: 'hidden' },
  jFill: { height: '100%', backgroundColor: colors.red, borderRadius: 4 },
  attempt: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  attemptLine: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 12 },
  weak: { backgroundColor: colors.warningSoft, borderRadius: radius.md, padding: 10 },
  weakLocked: { backgroundColor: colors.muted, borderRadius: radius.md, padding: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cell: { width: '18.4%', aspectRatio: 1.55, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  cellText: { fontSize: 17, fontFamily: jpFont, fontWeight: '500' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sq: { width: 14, height: 14, borderRadius: 4 },
});