// TAB SIMULASI TES — v7 (mengikuti gambar contoh: daftar paket per edisi).
//   0. judul + PIL TIKET kanan atas: Premium (∞) atau jumlah tiket + "Beli"
//   1. kartu navy: hitung mundur ujian JFT-Basic + skor simulasi terakhir (bar 10–250, garis lulus 200)
//   2. sisa kuota hari ini (Premium 3×, gratis / tiket 2×; reset 00.00)
//   3. banner "simulasi sedang berjalan" (1 simulasi dalam 1 waktu)
//   4. PAKET SIMULASI: filter Semua / Belum dikerjakan / Selesai + kartu per edisi (Mulai / Lanjutkan / Hasil)
//   5. mini tes per fase
// Aturan: selectors.ts (simulationAccess), lib/simRules.ts (kuota), services/simSession.ts (sesi aktif).

import { Icon, Text } from '@/components/atoms';
import { Column, Columns, ScreenTemplate } from '@/components/templates';
import { rupiah, SIM_DAILY_LIMIT_PREMIUM, TICKET_PRICE } from '@/config/pricing';
import { USER_TEST } from '@/config/userTest';
import { PHASE_TITLE } from '@/data/content';
import { useContent } from '@/hooks/useContent';
import { useToast } from '@/hooks/useToast';
import { formatDate, formatTanggal } from '@/lib/date';
import { JFT } from '@/lib/exam';
import { resetIn, secondsLeft, simDailyLimit, simsLeftToday, simsUsedToday } from '@/lib/simRules';
import { UjiTes } from '@/screens/uji/UjiTabs';
import { useSimSession } from '@/services/simSession';
import { useApp } from '@/store/AppStore';
import { daysToExam, fullAttempts, isPremium, questionSetsFor, simulationAccess } from '@/store/selectors';
import { colors, fonts, jpFont, radius, shadow, space } from '@/theme/index';
import type { AppContent, Meeting, QuestionSet } from '@/types/content';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text as RNText, StyleSheet, View } from 'react-native';

type Filter = 'semua' | 'belum' | 'selesai';

/** Jumlah soal mini tes = huruf di fase itu, maksimal 10 (sama dengan buildQuiz). */
function miniTestCount(content: AppContent, t: Meeting): number {
  const n = content.meetings
    .filter((m) => m.phase === t.phase && m.kind === 'materi')
    .flatMap((m) => m.kanaIds)
    .filter((id) => content.kana[id]).length;
  return Math.min(10, n);
}

/** Huruf pertama fase untuk ikon mini tes. */
function phaseChar(content: AppContent, phase: number): string {
  const m = content.meetings.find((x) => x.phase === phase && x.kind === 'materi');
  const k = m ? content.kana[m.kanaIds[0]] : undefined;
  return k?.char ?? '試';
}

// v8 · Paket C: mode uji coba → tampilan data contoh (lihat src/screens/uji/UjiTabs.tsx).
// Dibungkus di komponen terpisah supaya urutan hook layar asli tidak berubah.
export default function TesScreenRoute() {
  return USER_TEST ? <UjiTes /> : <TesScreen />;
}

function TesScreen() {
  const { state } = useApp();
  const { content } = useContent();
  const toast = useToast();
  const { session } = useSimSession();
  const [filter, setFilter] = useState<Filter>('semua');

  const premium = isPremium(state);
  const access = simulationAccess(state);
  const tickets = state.entitlements.tickets;
  const limit = simDailyLimit(state);
  const used = Math.min(limit, simsUsedToday(state, session));
  const left = simsLeftToday(state, session);
  const last = fullAttempts(state)[0];
  const examDays = daysToExam(state);
  const tests = content.meetings.filter((m) => m.kind === 'tes');

  // paket terbaru di atas; nomor edisi mengikuti urutan paket
  const sets = questionSetsFor(content, 'JFT');
  const numbered = sets.map((s, i) => ({ set: s, no: i + 1 })).reverse();
  const attemptOf = (s: QuestionSet) => state.attempts.find((a) => a.questionSetId === s.id);
  const shown = numbered.filter(({ set }) => {
    const done = !!attemptOf(set);
    return filter === 'semua' || (filter === 'selesai' ? done : !done);
  });
  const activeSet = session ? sets.find((s) => s.id === session.setId) : undefined;

  const open = (s: QuestionSet) => {
    if (session && session.setId !== s.id) {
      router.push({ pathname: '/simulasi', params: { set: s.id } }); // layar "masih ada simulasi berjalan"
      return;
    }
    if (!session && left <= 0) return toast(`Kuota simulasi hari ini habis. Terisi lagi ± ${resetIn()} lagi.`);
    if (!session && access === 'none') return router.push({ pathname: '/tiket', params: { dari: 'simulasi' } });
    router.push({ pathname: '/simulasi', params: { set: s.id } });
  };

  const passPct = ((JFT.pass - JFT.min) / (JFT.max - JFT.min)) * 100;
  const scorePct = last ? Math.max(0, Math.min(100, ((last.score - JFT.min) / (JFT.max - JFT.min)) * 100)) : 0;

  return (
    <ScreenTemplate edges={['top']} gap={space.md} wide>
      {/* ----- judul + pil tiket ----- */}
      <View style={styles.top}>
        <Text variant="h1" accessibilityRole="header" style={{ flex: 1 }}>
          Simulasi Tes
        </Text>
        <Pressable
          onPress={() => router.push(premium ? '/premium' : '/tiket')}
          style={({ pressed }) => [styles.pill, pressed && { transform: [{ scale: 0.96 }] }]}
          accessibilityRole="button"
          accessibilityLabel={premium ? 'Premium aktif, simulasi tanpa tiket' : `Tiket simulasi: ${tickets}. Ketuk untuk membeli`}>
          <Icon name="ticket-outline" size={18} color={colors.red} />
          {premium ? (
            <>
              <Icon name="infinite" size={19} color={colors.ink} />
              <View style={styles.premiumTag}>
                <RNText style={styles.premiumTagText}>PREMIUM</RNText>
              </View>
            </>
          ) : (
            <>
              <RNText style={styles.pillCount}>{tickets}</RNText>
              <View style={styles.buyTag}>
                <RNText style={styles.buyTagText}>Beli</RNText>
              </View>
            </>
          )}
        </Pressable>
      </View>

      {/* v8 · Paket B: desktop = kiri (ujian, kuota, sesi berjalan) · kanan (paket & mini tes) */}
      <Columns>
        <Column>
          {/* ----- kartu navy: ujian + skor terakhir ----- */}
          <View style={styles.navy}>
            <View style={{ flexDirection: 'row' }}>
              <Pressable
                style={styles.navyCol}
                onPress={examDays === null ? () => router.push('/pengaturan') : undefined}
                accessibilityRole={examDays === null ? 'button' : undefined}>
                <RNText style={styles.navyLabel}>UJIAN JFT-BASIC</RNText>
                {examDays !== null && examDays >= 0 ? (
                  <>
                    <RNText style={styles.navyBig}>{examDays}</RNText>
                    <RNText style={styles.navySub}>
                      hari lagi · {state.profile.examDate ? formatTanggal(state.profile.examDate) : ''}
                    </RNText>
                  </>
                ) : (
                  <>
                    <RNText style={[styles.navyBig, { fontSize: 20, marginTop: 8 }]}>Atur tanggal</RNText>
                    <RNText style={styles.navySub}>ketuk untuk memilih di kalender</RNText>
                  </>
                )}
              </Pressable>
              <View style={[styles.navyCol, styles.navyColRight]}>
                <RNText style={styles.navyLabel}>SIMULASI TERAKHIR</RNText>
                {last ? (
                  <>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <RNText style={styles.navyBig}>{last.score}</RNText>
                      <View style={styles.estTag}>
                        <RNText style={styles.estTagText}>perkiraan</RNText>
                      </View>
                    </View>
                    <RNText style={styles.navySub}>
                      {last.passed ? 'sudah di atas garis lulus ✓' : `${JFT.pass - last.score} poin lagi ke garis lulus`}
                    </RNText>
                  </>
                ) : (
                  <>
                    <RNText style={[styles.navyBig, { fontSize: 20, marginTop: 8 }]}>Belum ada</RNText>
                    <RNText style={styles.navySub}>kerjakan paket pertama</RNText>
                  </>
                )}
              </View>
            </View>
            <View style={styles.bar}>
              <View style={[styles.passTick, { left: `${passPct}%` }]} />
              {last ? <View style={[styles.marker, { left: `${scorePct}%` }]} /> : null}
            </View>
            <View style={styles.scale}>
              <RNText style={styles.scaleText}>{JFT.min}</RNText>
              <RNText style={[styles.scaleText, styles.scalePass, { left: `${passPct}%` }]}>{JFT.pass} lulus</RNText>
              <RNText style={styles.scaleText}>{JFT.max}</RNText>
            </View>
          </View>

          {/* ----- kuota hari ini ----- */}
          <View style={styles.quota}>
            <Text variant="small" style={{ flex: 1, color: colors.ink }}>
              <Text variant="small" style={{ fontFamily: fonts.extrabold }}>
                Sisa hari ini:
              </Text>{' '}
              {left} dari {limit} simulasi
              <Text variant="small" tone="faint">
                {' '}
                · reset 00.00
              </Text>
            </Text>
            <View style={styles.dots}>
              {Array.from({ length: limit }, (_, i) => (
                <View key={i} style={[styles.dot, i < used && styles.dotUsed]} />
              ))}
            </View>
          </View>

          {/* ----- sesi yang sedang berjalan ----- */}
          {session && activeSet ? (
            <Pressable
              onPress={() => router.push({ pathname: '/simulasi', params: { set: activeSet.id } })}
              style={styles.running}
              accessibilityRole="button">
              <Icon name="play-circle" size={26} color={colors.gold} />
              <View style={{ flex: 1 }}>
                <RNText style={styles.runningTitle}>Simulasi sedang berjalan</RNText>
                <RNText style={styles.runningSub}>
                  {activeSet.title} · Bagian {session.section + 1} · sisa {Math.floor(secondsLeft(session) / 60)} menit
                </RNText>
              </View>
              <RNText style={styles.runningGo}>Lanjutkan</RNText>
            </Pressable>
          ) : null}
        </Column>
        <Column flex={1.1}>
          {/* ----- paket simulasi ----- */}
          <View style={styles.pkgHead}>
            <Text variant="h2" style={{ flex: 1 }}>
              Paket simulasi
            </Text>
            <Text variant="small" tone="muted">
              {sets[0] ? `${sets[0].sections.length} bagian · ${sets[0].questions.length} soal · ${sets[0].minutes} menit` : ''}
            </Text>
          </View>
          <View style={styles.filters}>
            {(
              [
                ['semua', 'Semua'],
                ['belum', 'Belum dikerjakan'],
                ['selesai', 'Selesai'],
              ] as [Filter, string][]
            ).map(([k, label]) => (
              <Pressable
                key={k}
                onPress={() => setFilter(k)}
                style={[styles.filter, filter === k && styles.filterOn]}
                accessibilityRole="tab"
                accessibilityState={{ selected: filter === k }}>
                <Text variant="small" style={[styles.filterText, filter === k && { color: '#FFFFFF' }]}>
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>

          {shown.length === 0 ? (
            <Text variant="small" tone="muted" align="center">
              {filter === 'selesai' ? 'Belum ada paket yang selesai.' : 'Semua paket sudah dikerjakan. Paket baru segera hadir.'}
            </Text>
          ) : null}

          {shown.map(({ set, no }) => {
            const attempt = attemptOf(set);
            const running = session?.setId === set.id;
            const isNew = !attempt && no === sets.length;
            const weak = attempt
              ? [...attempt.perSection].filter((x) => x.total > 0).sort((a, b) => a.correct / a.total - b.correct / b.total)[0]
              : undefined;
            const badgeBg = attempt ? colors.greenSoft : colors.redSoft;
            const badgeFg = attempt ? colors.green : colors.red;
            return (
              <View key={set.id} style={styles.pkg}>
                <View style={[styles.pkgNo, { backgroundColor: badgeBg }]}>
                  <RNText style={[styles.pkgNoText, { color: badgeFg }]}>{String(no).padStart(2, '0')}</RNText>
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text variant="bodyBold">{set.title}</Text>
                  <Text variant="small" tone="muted">
                    {attempt
                      ? `Dikerjakan ${formatDate(new Date(attempt.at))}${weak ? ` · terlemah: ${weak.name}` : ''}`
                      : `${set.questions.length} soal · ${set.minutes} menit`}
                  </Text>
                  {running ? (
                    <View style={[styles.tag, { backgroundColor: colors.blueSoft }]}>
                      <RNText style={[styles.tagText, { color: colors.blue }]}>Sedang berjalan</RNText>
                    </View>
                  ) : attempt ? (
                    <View style={[styles.tag, { backgroundColor: colors.greenSoft }]}>
                      <RNText style={[styles.tagText, { color: colors.green }]}>Selesai · skor {attempt.score}</RNText>
                    </View>
                  ) : isNew ? (
                    <View style={[styles.tag, { backgroundColor: colors.kotobaSoft }]}>
                      <RNText style={[styles.tagText, { color: colors.kotobaText }]}>Baru</RNText>
                    </View>
                  ) : null}
                </View>
                {running ? (
                  <Pressable onPress={() => open(set)} style={[styles.btn, styles.btnPrimary]} accessibilityRole="button">
                    <RNText style={styles.btnPrimaryText}>Lanjut</RNText>
                  </Pressable>
                ) : attempt ? (
                  <View style={{ gap: 6 }}>
                    <Pressable
                      onPress={() => router.push({ pathname: '/simulasi', params: { set: set.id, hasil: '1' } })}
                      style={[styles.btn, styles.btnGhost]}
                      accessibilityRole="button">
                      <RNText style={styles.btnGhostText}>Hasil</RNText>
                    </Pressable>
                    <Pressable onPress={() => open(set)} accessibilityRole="button" style={{ alignSelf: 'center' }}>
                      <Text variant="small" tone="blue" style={{ fontFamily: fonts.bold }}>
                        Ulangi
                      </Text>
                    </Pressable>
                  </View>
                ) : (
                  <Pressable onPress={() => open(set)} style={[styles.btn, styles.btnPrimary]} accessibilityRole="button">
                    <RNText style={styles.btnPrimaryText}>Mulai</RNText>
                  </Pressable>
                )}
              </View>
            );
          })}

          {!premium ? (
            <Text variant="small" tone="faint" align="center">
              {access === 'free' ? 'Simulasi pertama gratis. ' : `1 tiket = 1 simulasi penuh (mulai ${rupiah(TICKET_PRICE)}). `}
              Premium: {SIM_DAILY_LIMIT_PREMIUM} simulasi/hari tanpa tiket + pembahasan.
            </Text>
          ) : null}

          {/* ----- mini tes ----- */}
          <Text variant="label" style={styles.ch}>
            MINI TES PER FASE
          </Text>
          <View style={styles.grid}>
            {tests.map((t) => {
              const idx = content.meetings.findIndex((m) => m.id === t.id);
              const prev = idx > 0 ? content.meetings[idx - 1] : undefined;
              const done = !!state.meetingsDone[t.id];
              const isOpen = done || !prev || !!state.meetingsDone[prev.id];
              return (
                <Pressable
                  key={t.id}
                  onPress={
                    isOpen
                      ? () => router.push(`/materi/${t.id}`)
                      : () => toast(`Terbuka setelah ${prev?.title ?? 'pertemuan sebelumnya'} selesai.`)
                  }
                  style={({ pressed }) => [
                    styles.mini,
                    isOpen && !done && styles.miniOpen,
                    !isOpen && { opacity: 0.6 },
                    pressed && { transform: [{ scale: 0.98 }] },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`Mini tes fase ${t.phase}, ${done ? 'selesai' : isOpen ? 'siap dikerjakan' : 'terkunci'}`}>
                  <View style={[styles.miniIc, isOpen ? styles.miniIcOn : null]}>
                    <RNText style={[styles.miniIcText, isOpen && { color: '#FFFFFF' }]}>{phaseChar(content, t.phase)}</RNText>
                  </View>
                  <RNText style={styles.miniTitle}>{PHASE_TITLE[t.phase] ?? `Fase ${t.phase}`}</RNText>
                  <RNText style={styles.miniSub}>
                    {miniTestCount(content, t)} soal · {done ? 'selesai ✓' : isOpen ? 'siap dikerjakan' : 'terkunci'}
                  </RNText>
                </Pressable>
              );
            })}
          </View>
        </Column>
      </Columns>
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  ch: { marginTop: 6 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 99,
    paddingLeft: 12,
    paddingRight: 6,
    paddingVertical: 5,
    ...shadow.sh1,
  },
  pillCount: { fontFamily: fonts.extrabold, fontSize: 16, color: colors.ink },
  premiumTag: { backgroundColor: colors.navy, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
  premiumTagText: { fontFamily: fonts.extrabold, fontSize: 11.5, color: colors.gold },
  buyTag: { backgroundColor: colors.red, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
  buyTagText: { fontFamily: fonts.extrabold, fontSize: 12, color: '#FFFFFF' },
  navy: { backgroundColor: colors.navy, borderRadius: 24, padding: 16, paddingBottom: 10, ...shadow.sh2 },
  navyCol: { flex: 1, gap: 2, paddingRight: 10 },
  navyColRight: { paddingLeft: 14, paddingRight: 0, borderLeftWidth: 1, borderLeftColor: 'rgba(255,255,255,0.14)' },
  navyLabel: { fontFamily: fonts.extrabold, fontSize: 11, letterSpacing: 1, color: 'rgba(255,255,255,0.65)' },
  navyBig: { fontFamily: fonts.extrabold, fontSize: 34, color: '#FFFFFF' },
  navySub: { fontFamily: fonts.medium, fontSize: 12, color: 'rgba(255,255,255,0.8)' },
  estTag: { backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 7, paddingHorizontal: 7, paddingVertical: 2 },
  estTagText: { fontFamily: fonts.bold, fontSize: 10.5, color: '#FFFFFF' },
  bar: { height: 10, borderRadius: 5, marginTop: 18, backgroundColor: '#E8B04A', overflow: 'visible' },
  passTick: { position: 'absolute', top: -6, width: 2, height: 22, backgroundColor: '#FFFFFF' },
  marker: {
    position: 'absolute',
    top: -4,
    width: 18,
    height: 18,
    marginLeft: -9,
    borderRadius: 9,
    backgroundColor: colors.red,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  scale: { flexDirection: 'row', justifyContent: 'space-between', height: 20, marginTop: 8 },
  scaleText: { fontFamily: fonts.semibold, fontSize: 11, color: 'rgba(255,255,255,0.7)' },
  scalePass: { position: 'absolute', transform: [{ translateX: -20 }], color: '#FFFFFF', fontFamily: fonts.extrabold },
  quota: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  dots: { flexDirection: 'row', gap: 5 },
  dot: { width: 11, height: 11, borderRadius: 6, backgroundColor: colors.line2 },
  dotUsed: { backgroundColor: colors.red },
  running: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.navy, borderRadius: 18, padding: 14 },
  runningTitle: { fontFamily: fonts.extrabold, fontSize: 14.5, color: '#FFFFFF' },
  runningSub: { fontFamily: fonts.regular, fontSize: 12, color: 'rgba(255,255,255,0.75)' },
  runningGo: { fontFamily: fonts.extrabold, fontSize: 13.5, color: colors.gold },
  pkgHead: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 4 },
  filters: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  filter: { backgroundColor: colors.muted, borderRadius: 99, paddingHorizontal: 14, paddingVertical: 8 },
  filterOn: { backgroundColor: colors.navy },
  filterText: { fontFamily: fonts.bold, color: colors.ink2 },
  pkg: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    padding: 14,
    ...shadow.sh1,
  },
  pkgNo: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  pkgNoText: { fontFamily: fonts.extrabold, fontSize: 16 },
  tag: { alignSelf: 'flex-start', borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3, marginTop: 4 },
  tagText: { fontFamily: fonts.bold, fontSize: 11.5 },
  btn: { minWidth: 70, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  btnPrimary: { backgroundColor: colors.red, borderBottomWidth: 3, borderBottomColor: colors.redDark },
  btnPrimaryText: { fontFamily: fonts.extrabold, fontSize: 14.5, color: '#FFFFFF' },
  btnGhost: { backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: colors.line2 },
  btnGhostText: { fontFamily: fonts.extrabold, fontSize: 14.5, color: colors.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  mini: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    padding: 12,
    gap: 4,
    ...shadow.sh1,
  },
  miniOpen: { borderWidth: 2, borderColor: colors.red },
  miniIc: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.muted,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-5deg' }],
  },
  miniIcOn: { backgroundColor: colors.red },
  miniIcText: { fontFamily: jpFont, fontSize: 16, fontWeight: '900', color: colors.ink3 },
  miniTitle: { fontFamily: fonts.extrabold, fontSize: 14, color: colors.ink, marginTop: 4 },
  miniSub: { fontFamily: fonts.regular, fontSize: 11, color: colors.ink2 },
});