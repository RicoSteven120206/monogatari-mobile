// TAB PROGRES — v4.8:
//   1. kepala: target ujian, tahap bantuan, hitung mundur ujian (jika tanggal diisi)
//   2. streak & jumlah kartu
//   3. PER KATEGORI: persentase Hiragana, Katakana, Kanji, Kosakata (lingkaran dua warna) → halaman Huruf
//   4. KOSAKATA: kata yang sudah & belum dipelajari → halaman Kosakata
//   5. MINGGU INI · grafik 7 hari · PERJALANAN BELAJAR · RIWAYAT SIMULASI
// "Dikuasai" = stability FSRS ≥ 21 hari (MASTERED_STABILITY di lib/fsrs.ts).
// v8: - KONDISI KARTU: jumlah kartu per indikator otomatis (Lupa/Sulit/Bisa/Mudah/Baru) → halaman /kartu
//     - grafik 7 hari bertumpuk, warnanya indikator dari cara menjawab (flashcard & latihan)

import { Text } from '@/components/atoms';
import { StatTile } from '@/components/molecules';
import { CategoryDonut } from '@/components/organisms';
import { Column, Columns, ScreenTemplate } from '@/components/templates';
import { USER_TEST } from '@/config/userTest';
import { useContent } from '@/hooks/useContent';
import { dayKey, dayName, formatDate } from '@/lib/date';
import { JFT, N4 } from '@/lib/exam';
import { MASTERED_STABILITY } from '@/lib/fsrs';
import { UjiProgres } from '@/screens/uji/UjiTabs';
import { useApp } from '@/store/AppStore';
import { INDICATOR_EMOJI, INDICATOR_LABEL, INDICATOR_ORDER, indicatorCounts, reviewsByIndicatorLast7 } from '@/store/cardSelectors';
import { categoryStats, vocabList } from '@/store/progressSelectors';
import {
  bestStreak,
  cardLevelCounts,
  daysToExam,
  fullAttempts,
  helpLevel,
  journey,
  reviewsLast7,
  streak,
  weakestSection,
  weekSummary,
} from '@/store/selectors';
import { colors, fonts, gradeColors, jpFont, radius, shadow, space } from '@/theme/index';
import { router } from 'expo-router';
import { Pressable, Text as RNText, StyleSheet, View } from 'react-native';

// v8 · Paket C: mode uji coba → tampilan data contoh (lihat src/screens/uji/UjiTabs.tsx).
// Dibungkus di komponen terpisah supaya urutan hook layar asli tidak berubah.
export default function ProgresScreenRoute() {
  return USER_TEST ? <UjiProgres /> : <ProgresScreen />;
}

function ProgresScreen() {
  const { state } = useApp();
  const { content } = useContent();
  const counts = cardLevelCounts(state);
  const cats = categoryStats(state, content);
  const vocab = vocabList(state, content);
  const learnedVocab = vocab.filter((v) => v.level !== 'none').length;
  const week = reviewsLast7(state);
  const byInd = reviewsByIndicatorLast7(state);
  const ind = indicatorCounts(state, content);
  const indTotal = INDICATOR_ORDER.reduce((n, k) => n + ind[k], 0) + ind.new;
  const sum = weekSummary(state);
  const trip = journey(state, content);
  const weak = weakestSection(state);
  const maxReviews = Math.max(1, ...week.map((d, i) => Math.max(d.reviews, byInd[i]?.total ?? 0)));
  const today = dayKey();
  const exam = 'JFT-Basic';
  const examDays = daysToExam(state);
  const attempts = fullAttempts(state).slice(0, 5); // v6.1: hanya simulasi lengkap

  return (
    <ScreenTemplate edges={['top']} gap={space.md} wide>
      <View style={{ gap: 4 }}>
        <Text variant="h1" accessibilityRole="header">
          Progres
        </Text>
        <Text tone="muted">
          Target: {exam} · Tahap {helpLevel(state)} bantuan{examDays !== null && examDays >= 0 ? ` · ${examDays} hari lagi` : ''}
        </Text>
      </View>

      {/* v8 · Paket B: desktop = kiri (kategori & kosakata) · kanan (minggu ini, kartu, grafik, riwayat) */}
      <Columns>
        <Column>
          {/* ----- streak & kartu ----- */}
          <View style={styles.stats}>
            <StatTile value={`🔥 ${streak(state)}`} label={`hari beruntun · rekor ${bestStreak(state)}`} />
            <StatTile value={counts.learning + counts.mature} label={`kartu dipelajari · ${counts.mature} dikuasai`} />
          </View>

          {/* ----- per kategori ----- */}
          <View style={styles.between}>
            <Text variant="label">PER KATEGORI</Text>
            <View style={styles.legend}>
              <Dot color={colors.red} label="dikuasai" />
              <Dot color={colors.redLine} label="dipelajari" />
              <Dot color={colors.line} label="belum" />
            </View>
          </View>
          <View style={styles.grid2}>
            {cats.slice(0, 2).map(({ key, ...c }) => (
              <CategoryDonut key={key} {...c} onPress={() => router.push({ pathname: '/huruf', params: { script: key } })} />
            ))}
          </View>
          <View style={styles.grid2}>
            {cats.slice(2).map(({ key, ...c }) => (
              <CategoryDonut
                key={key}
                {...c}
                onPress={() => (key === 'kata' ? router.push('/kosakata') : router.push({ pathname: '/huruf', params: { script: key } }))}
              />
            ))}
          </View>

          {/* ----- kosakata ----- */}
          <View style={[styles.between, styles.ch]}>
            <Text variant="label">
              KOSAKATA · {learnedVocab} DARI {vocab.length}
            </Text>
            <Pressable onPress={() => router.push('/kosakata')} hitSlop={8} accessibilityRole="link">
              <Text variant="small" tone="red" style={{ fontFamily: fonts.extrabold }}>
                Lihat semua ›
              </Text>
            </Pressable>
          </View>
          <Pressable
            onPress={() => router.push('/kosakata')}
            style={styles.box}
            accessibilityRole="button"
            accessibilityLabel="Lihat daftar kosakata">
            <View style={styles.chips}>
              {vocab.map((v) => (
                <View
                  key={v.id}
                  style={[
                    styles.chip,
                    v.level === 'mature' ? styles.chipMature : v.level === 'learning' ? styles.chipLearning : styles.chipNone,
                  ]}>
                  <RNText
                    style={[styles.chipText, v.level === 'none' && { color: colors.ink3 }, v.level === 'mature' && { color: '#FFFFFF' }]}>
                    {v.front}
                  </RNText>
                </View>
              ))}
            </View>
          </Pressable>

          <View style={styles.tip}>
            <Text variant="small" style={{ lineHeight: 20 }}>
              <Text variant="small" style={{ fontFamily: fonts.extrabold }}>
                Dikuasai
              </Text>{' '}
              = kamu diperkirakan masih ingat kartu itu walau 3 minggu tidak melihatnya (stability FSRS ≥ {MASTERED_STABILITY} hari).
            </Text>
          </View>
        </Column>
        <Column>
          {/* ----- minggu ini ----- */}
          <Text variant="label">MINGGU INI</Text>
          <View style={styles.stats}>
            <StatTile value={sum.minutes} label="menit belajar" />
            <StatTile value={`${sum.activeDays}/7`} label="hari aktif" tone={sum.activeDays >= 5 ? 'green' : 'default'} />
            <StatTile value={sum.reviews} label="kartu diulang" />
          </View>

          {/* ----- kondisi kartu (v8) ----- */}
          <View style={[styles.between, styles.ch]}>
            <Text variant="label">KONDISI KARTUMU · {indTotal} KARTU</Text>
            <Pressable onPress={() => router.push('/kartu')} hitSlop={8} accessibilityRole="link">
              <Text variant="small" tone="red" style={{ fontFamily: fonts.extrabold }}>
                Lihat semua kartu ›
              </Text>
            </Pressable>
          </View>
          <Pressable
            onPress={() => router.push('/kartu')}
            style={styles.box}
            accessibilityRole="button"
            accessibilityLabel="Lihat semua kartu flashcard">
            <View style={styles.indBar}>
              {INDICATOR_ORDER.filter((k) => ind[k] > 0).map((k) => (
                <View key={k} style={{ flex: ind[k], backgroundColor: gradeColors[k] }} />
              ))}
              {ind.new > 0 ? <View style={{ flex: ind.new, backgroundColor: colors.line2 }} /> : null}
              {indTotal === 0 ? <View style={{ flex: 1, backgroundColor: colors.line }} /> : null}
            </View>
            <View style={styles.indLegend}>
              {[...INDICATOR_ORDER, 'new' as const].map((k) => (
                <Text key={k} variant="small" tone="muted" style={styles.indItem}>
                  <Text variant="small" style={{ fontFamily: fonts.extrabold, color: k === 'new' ? colors.ink2 : gradeColors[k] }}>
                    {INDICATOR_EMOJI[k]} {INDICATOR_LABEL[k]}
                  </Text>{' '}
                  · {ind[k]}
                </Text>
              ))}
            </View>
            <Text variant="small" tone="faint">
              Indikator terakhir dari cara kamu menjawab soal flashcard &amp; latihan.
            </Text>
          </Pressable>

          {/* ----- grafik 7 hari (bertumpuk per indikator) ----- */}
          <Text variant="label" style={styles.ch}>
            KARTU DIULANG 7 HARI TERAKHIR
          </Text>
          <View style={styles.chart}>
            {week.map((d, i) => {
              const b = byInd[i];
              const total = Math.max(d.reviews, b?.total ?? 0);
              const other = Math.max(0, total - (b?.total ?? 0));
              return (
                <View key={d.key} style={styles.barCol}>
                  <Text variant="small" style={styles.barTop}>
                    {total || ''}
                  </Text>
                  <View style={[styles.stack, { height: `${Math.max(2, (total / maxReviews) * 100)}%` }]}>
                    {total === 0 ? <View style={{ flex: 1, backgroundColor: colors.line }} /> : null}
                    {other > 0 ? <View style={{ flex: other, backgroundColor: colors.line2 }} /> : null}
                    {[...INDICATOR_ORDER]
                      .reverse()
                      .map((k) =>
                        b && b[k] > 0 ? (
                          <View key={k} style={{ flex: b[k], backgroundColor: gradeColors[k], opacity: d.key === today ? 1 : 0.85 }} />
                        ) : null,
                      )}
                  </View>
                </View>
              );
            })}
          </View>
          <View style={styles.days}>
            {week.map((d) => (
              <Text
                key={d.key}
                variant="small"
                tone={d.key === today ? 'red' : 'faint'}
                align="center"
                style={[{ flex: 1 }, d.key === today && { fontFamily: fonts.bold }]}>
                {d.key === today ? 'Hari ini' : dayName(d.key)}
              </Text>
            ))}
          </View>
          <View style={styles.chartLegend}>
            {INDICATOR_ORDER.map((k) => (
              <View key={k} style={styles.legendItem}>
                <View style={[styles.sq, { backgroundColor: gradeColors[k] }]} />
                <Text variant="small" tone="muted" style={{ fontSize: 11.5 }}>
                  {INDICATOR_LABEL[k]}
                </Text>
              </View>
            ))}
          </View>

          {/* ----- perjalanan belajar ----- */}
          <Text variant="label" style={styles.ch}>
            PERJALANAN BELAJAR
          </Text>
          <View style={styles.box}>
            <JourneyRow
              icon="物"
              label="Pertemuan selesai"
              value={`${trip.meetingsDone}/${trip.meetingsTotal}`}
              ratio={trip.meetingsDone / Math.max(1, trip.meetingsTotal)}
            />
            <JourneyRow
              icon="話"
              label="Cerita dibaca"
              value={`${trip.storiesDone}/${trip.storiesTotal}`}
              ratio={trip.storiesDone / Math.max(1, trip.storiesTotal)}
            />
            <JourneyRow icon="模" label="Simulasi dikerjakan" value={`${trip.simulations}×`} />
          </View>

          {/* ----- riwayat simulasi ----- */}
          <Text variant="label" style={styles.ch}>
            RIWAYAT SIMULASI LENGKAP
          </Text>
          {attempts.length === 0 ? (
            <View style={styles.box}>
              <Text variant="small" tone="muted">
                Belum ada simulasi. Coba simulasi gratis di tab Simulasi Tes untuk melihat kesiapanmu.
              </Text>
              <Pressable onPress={() => router.push('/tes')} accessibilityRole="link" hitSlop={8}>
                <Text variant="small" tone="blue" style={{ fontFamily: fonts.bold }}>
                  Buka Simulasi Tes ›
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.box}>
              {attempts.map((a, i) => {
                const max = a.exam === 'JFT' ? JFT.max : N4.total;
                return (
                  <View key={a.id} style={[styles.attempt, i > 0 && styles.attemptLine]}>
                    <View style={{ flex: 1 }}>
                      <Text variant="bodyBold">
                        {a.score}/{max}
                      </Text>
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
                <View style={styles.weak}>
                  <Text variant="small">
                    <Text variant="small" style={{ fontFamily: fonts.bold }}>
                      Bagian terlemah:{' '}
                    </Text>
                    {weak.name} ({weak.correct}/{weak.total} benar). Ulangi materi dan latihan di bagian ini dulu.
                  </Text>
                </View>
              ) : null}
            </View>
          )}
        </Column>
      </Columns>
    </ScreenTemplate>
  );
}

function Dot({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text variant="small" tone="muted" style={{ fontSize: 11 }}>
        {label}
      </Text>
    </View>
  );
}

function JourneyRow({ icon, label, value, ratio }: { icon: string; label: string; value: string; ratio?: number }) {
  return (
    <View style={styles.jRow}>
      <View style={styles.jIc}>
        <RNText style={styles.jIcText}>{icon}</RNText>
      </View>
      <View style={{ flex: 1, gap: 5 }}>
        <View style={styles.between}>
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
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ch: { marginTop: 6 },
  legend: { flexDirection: 'row', gap: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  grid2: { flexDirection: 'row', gap: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5 },
  chipLearning: { backgroundColor: '#FFE2DF' },
  chipMature: { backgroundColor: colors.red },
  chipNone: { backgroundColor: colors.muted, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.line2 },
  chipText: { fontFamily: jpFont, fontSize: 13, color: colors.ink, fontWeight: '600' },
  tip: { backgroundColor: colors.warningSoft, borderWidth: 1, borderColor: colors.warningLine, borderRadius: radius.md, padding: 13 },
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
  stack: { borderTopLeftRadius: 4, borderTopRightRadius: 4, overflow: 'hidden', minHeight: 2, flexDirection: 'column' },
  chartLegend: { flexDirection: 'row', gap: 12, justifyContent: 'center' },
  sq: { width: 9, height: 9, borderRadius: 2 },
  indBar: { flexDirection: 'row', height: 14, borderRadius: 7, overflow: 'hidden' },
  indLegend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  indItem: { fontSize: 12.5 },
  days: { flexDirection: 'row', gap: 8, paddingHorizontal: 10, marginTop: -6 },
  box: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    padding: 14,
    gap: 12,
    ...shadow.sh1,
  },
  jRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  jIc: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.redSoft, alignItems: 'center', justifyContent: 'center' },
  jIcText: { fontFamily: jpFont, fontSize: 17, color: colors.red, fontWeight: '700' },
  jTrack: { height: 6, borderRadius: 4, backgroundColor: colors.line, overflow: 'hidden' },
  jFill: { height: '100%', backgroundColor: colors.red, borderRadius: 4 },
  attempt: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  attemptLine: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 12 },
  weak: { backgroundColor: colors.warningSoft, borderRadius: radius.md, padding: 10 },
});