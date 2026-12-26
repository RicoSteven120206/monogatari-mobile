// TAB SIMULASI TES — v6.1:
//   0. judul + CHIP TIKET di kanan atas: "🎟 2 · Rp 10.000" → layar beli tiket
//   1. kartu utama Simulasi lengkap JFT-Basic (4 bagian)
//      gratis 1× → lalu 1 tiket = 1 kali simulasi · Premium tanpa batas
//   2. hasil terakhir simulasi lengkap + bagian terlemah
//   3. mini tes per fase · promo Premium · riwayat
// Tryout per jenis (v6) dihapus: tiket sekarang untuk simulasi lengkap.
// Aturan dari selectors.ts (simulationAccess) dan lib/exam.ts (penilaian).

import { Icon, Pill, Surface, Text, type IconName } from '@/components/atoms';
import { ScreenTemplate } from '@/components/templates';
import { PREMIUM_PLANS, rupiah, TICKET_PRICE } from '@/config/pricing';
import { PHASE_TITLE } from '@/data/content';
import { useContent } from '@/hooks/useContent';
import { useToast } from '@/hooks/useToast';
import { formatDate, formatTanggal } from '@/lib/date';
import { JFT } from '@/lib/exam';
import { useApp } from '@/store/AppStore';
import {
  fullAttempts,
  isPremium,
  onTrial,
  premiumUntil,
  questionSetsFor,
  simulationAccess,
  TRYOUT_PREFIX,
  weakestSection,
} from '@/store/selectors';
import { colors, fonts, jpFont, radius, shadow, space } from '@/theme/index';
import type { AppContent, Meeting } from '@/types/content';
import { router } from 'expo-router';
import { Pressable, Text as RNText, StyleSheet, View } from 'react-native';

const SECTION_ICON: IconName[] = ['text', 'chatbubbles', 'headset', 'document-text'];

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

/** Nama percobaan di riwayat (tryout per jenis dari versi lama tetap ditampilkan). */
function attemptName(setId: string): string {
  return setId.startsWith(TRYOUT_PREFIX) ? 'Tryout per jenis (versi lama)' : 'Simulasi lengkap JFT-Basic';
}

export default function TesScreen() {
  const { state } = useApp();
  const { content } = useContent();
  const toast = useToast();
  const premium = isPremium(state);
  const trialing = onTrial(state);
  const until = premiumUntil(state);
  const set = questionSetsFor(content, 'JFT')[0];
  const access = simulationAccess(state);
  const canStart = access !== 'none';
  const tickets = state.entitlements.tickets;
  const full = fullAttempts(state);
  const last = full[0];
  const weak = weakestSection(state);
  const tests = content.meetings.filter((m) => m.kind === 'tes');
  const monthly = PREMIUM_PLANS[0];

  const start = () => {
    if (!set) return toast('Simulasi JFT-Basic sedang disiapkan.');
    if (canStart) router.push('/simulasi');
    else router.push('/tiket');
  };

  return (
    <ScreenTemplate edges={['top']} gap={space.md}>
      <View style={styles.top}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text variant="h1" accessibilityRole="header">Simulasi Tes</Text>
          <Text tone="muted">Cek kesiapanmu untuk JFT-Basic. Tes selalu tanpa romaji dan arti.</Text>
        </View>
        {/* chip tiket: jumlah tiket yang dimiliki + harga 1 tiket → beli tiket */}
        <Pressable
          onPress={() => router.push('/tiket')}
          style={({ pressed }) => [styles.ticketChip, pressed && { transform: [{ scale: 0.96 }] }]}
          accessibilityRole="button"
          accessibilityLabel={`Tiket simulasi: ${tickets}. Harga ${rupiah(TICKET_PRICE)} per tiket. Ketuk untuk membeli`}>
          <View style={styles.ticketRow}>
            <RNText style={styles.ticketIcon}>🎟</RNText>
            <RNText style={styles.ticketCount}>{tickets}</RNText>
            <View style={styles.ticketPlus}>
              <RNText style={styles.ticketPlusText}>+</RNText>
            </View>
          </View>
          <RNText style={styles.ticketPrice}>{rupiah(TICKET_PRICE)}</RNText>
        </Pressable>
      </View>

      {premium ? (
        <View style={styles.status}>
          <Text variant="small" style={{ fontFamily: fonts.bold, color: colors.navy }}>
            ✨ {trialing ? 'Trial Premium' : 'Premium'} aktif{until ? ` sampai ${formatTanggal(until.slice(0, 10))}` : ''} · simulasi tanpa tiket
          </Text>
        </View>
      ) : null}

      {/* ----- simulasi lengkap ----- */}
      <View style={styles.hero}>
        <RNText style={styles.heroBg}>模</RNText>
        <View style={styles.between}>
          <RNText style={styles.heroLabel}>SIMULASI LENGKAP JFT-BASIC</RNText>
          <View style={styles.heroPill}>
            <RNText style={styles.heroPillText}>
              {access === 'premium' ? 'Premium' : access === 'free' ? 'Gratis 1×' : access === 'ticket' ? `🎟 ${tickets} tiket` : 'Butuh 1 tiket'}
            </RNText>
          </View>
        </View>
        <RNText style={styles.heroTitle}>{set ? `${set.questions.length} soal · ${set.minutes} menit` : 'Bank soal sedang disiapkan'}</RNText>
        {set ? (
          <View style={styles.sections}>
            {set.sections.map((s, i) => (
              <View key={s} style={styles.section}>
                <Icon name={SECTION_ICON[i] ?? 'ellipse'} size={18} color="#FFFFFF" />
                <RNText style={styles.sectionText} numberOfLines={2}>{s}</RNText>
              </View>
            ))}
          </View>
        ) : null}
        <Pressable onPress={start} style={({ pressed }) => [styles.heroBtn, pressed && { transform: [{ translateY: 2 }] }]} accessibilityRole="button">
          <RNText style={styles.heroBtnText}>
            {!set ? 'Belum tersedia' : access === 'ticket' ? 'Mulai simulasi · pakai 1 tiket' : canStart ? 'Mulai simulasi' : `Beli tiket · ${rupiah(TICKET_PRICE)}`}
          </RNText>
        </Pressable>
      </View>

      <View style={styles.info}>
        <Text variant="small">
          <Text variant="small" style={{ fontFamily: fonts.bold }}>Simulasi pertama gratis.</Text> Setelah itu{' '}
          <Text variant="small" style={{ fontFamily: fonts.bold }}>1 tiket ({rupiah(TICKET_PRICE)}) = 1 kali simulasi lengkap</Text>. Beli tiket
          lewat tombol 🎟 di kanan atas.{' '}
          <Text variant="small" style={{ fontFamily: fonts.bold }}>Langganan {monthly.title.toLowerCase()}</Text> ({rupiah(monthly.price)}) =
          simulasi tanpa batas tanpa tiket, plus pembahasan.
        </Text>
      </View>

      {/* ----- hasil terakhir (simulasi lengkap) ----- */}
      {last ? (
        <View style={styles.card}>
          <View style={styles.between}>
            <Text variant="label">HASIL TERAKHIR · SIMULASI LENGKAP</Text>
            <Text variant="small" tone="muted" style={{ fontFamily: fonts.bold }}>{formatDate(new Date(last.at))}</Text>
          </View>
          <View style={styles.scoreRow}>
            <RNText style={styles.score}>{last.score}</RNText>
            <View style={{ flex: 1 }}>
              <View style={styles.scoreTrack}>
                <View style={[styles.scoreFill, { width: `${Math.min(100, (last.score / JFT.max) * 100)}%`, backgroundColor: last.passed ? colors.green : colors.red }]} />
                <View style={[styles.passLine, { left: `${(JFT.pass / JFT.max) * 100}%` }]} />
              </View>
              <View style={styles.scoreScale}>
                <Text variant="small" tone="faint" style={{ fontSize: 10.5 }}>0</Text>
                <Text variant="small" style={[styles.passLabel, { left: `${(JFT.pass / JFT.max) * 100}%` }]}>lulus {JFT.pass}</Text>
                <Text variant="small" tone="faint" style={{ fontSize: 10.5 }}>{JFT.max}</Text>
              </View>
            </View>
          </View>
          <Text variant="small" tone="muted">
            {last.passed ? (
              <Text variant="small" tone="green" style={{ fontFamily: fonts.bold }}>Sudah di atas garis lulus ✓</Text>
            ) : (
              <>
                Butuh <Text variant="small" tone="red" style={{ fontFamily: fonts.extrabold }}>+{JFT.pass - last.score}</Text> lagi.
              </>
            )}
            {weak ? ` Bagian terlemah: ${weak.name} (${weak.correct}/${weak.total}).` : ''}
          </Text>
        </View>
      ) : null}

      {/* ----- mini tes ----- */}
      <Text variant="label" style={styles.ch}>MINI TES PER FASE</Text>
      <View style={styles.grid}>
        {tests.map((t) => {
          const idx = content.meetings.findIndex((m) => m.id === t.id);
          const prev = idx > 0 ? content.meetings[idx - 1] : undefined;
          const done = !!state.meetingsDone[t.id];
          const open = done || !prev || !!state.meetingsDone[prev.id];
          return (
            <Pressable
              key={t.id}
              onPress={open ? () => router.push(`/materi/${t.id}`) : () => toast(`Terbuka setelah ${prev?.title ?? 'pertemuan sebelumnya'} selesai.`)}
              style={({ pressed }) => [styles.mini, open && !done && styles.miniOpen, !open && { opacity: 0.6 }, pressed && { transform: [{ scale: 0.98 }] }]}
              accessibilityRole="button"
              accessibilityLabel={`Mini tes fase ${t.phase}, ${done ? 'selesai' : open ? 'siap dikerjakan' : 'terkunci'}`}>
              <View style={[styles.miniIc, open ? styles.miniIcOn : null]}>
                <RNText style={[styles.miniIcText, open && { color: '#FFFFFF' }]}>{phaseChar(content, t.phase)}</RNText>
              </View>
              <RNText style={styles.miniTitle}>
                {PHASE_TITLE[t.phase] ?? `Fase ${t.phase}`}
                {!open ? ' 🔒' : ''}
              </RNText>
              <RNText style={styles.miniSub}>
                {miniTestCount(content, t)} soal · {done ? 'selesai ✓' : open ? 'siap dikerjakan' : `terbuka di fase ${t.phase}`}
              </RNText>
            </Pressable>
          );
        })}
      </View>

      {/* ----- premium ----- */}
      {!premium ? (
        <Pressable onPress={() => router.push('/premium')} style={styles.promo} accessibilityRole="button" accessibilityLabel="Monogatari Premium">
          <View style={styles.star}>
            <RNText style={{ fontSize: 18 }}>⭐</RNText>
          </View>
          <View style={{ flex: 1 }}>
            <RNText style={styles.promoTitle}>Premium · {rupiah(monthly.price)}/bln</RNText>
            <RNText style={styles.promoSub}>Simulasi lengkap tanpa tiket + pembahasan tiap soal</RNText>
          </View>
          <Icon name="chevron-forward" size={18} color="#FFFFFF" />
        </Pressable>
      ) : null}

      {state.attempts.length > 0 ? (
        <>
          <Text variant="label" style={styles.ch}>RIWAYAT SIMULASI TES</Text>
          {state.attempts.map((a) => {
            const tryout = a.questionSetId.startsWith(TRYOUT_PREFIX);
            const pct = a.total ? Math.round((a.correct / a.total) * 100) : 0;
            return (
              <Surface key={a.id} row gap={12}>
                <View style={{ flex: 1 }}>
                  <Text variant="bodyBold">{attemptName(a.questionSetId)}</Text>
                  <Text variant="small" tone="muted">{formatDate(new Date(a.at))} · benar {a.correct}/{a.total}</Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <Text variant="h2">{tryout ? `${pct}%` : a.score}</Text>
                  {tryout ? (
                    <Pill text={pct >= 80 ? 'Kuat' : 'Ulangi'} tone={pct >= 80 ? 'green' : 'red'} />
                  ) : (
                    <Pill text={a.passed ? 'Lulus' : 'Belum'} tone={a.passed ? 'green' : 'red'} />
                  )}
                </View>
              </Surface>
            );
          })}
        </>
      ) : null}
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  ch: { marginTop: 6 },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  ticketChip: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.red,
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 1,
    ...shadow.sh1,
  },
  ticketRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ticketIcon: { fontSize: 16, lineHeight: 20 },
  ticketCount: { fontFamily: fonts.extrabold, fontSize: 16, color: colors.ink },
  ticketPlus: { width: 18, height: 18, borderRadius: 9, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center', marginLeft: 2 },
  ticketPlusText: { fontFamily: fonts.extrabold, fontSize: 13, lineHeight: 16, color: '#FFFFFF' },
  ticketPrice: { fontFamily: fonts.bold, fontSize: 10.5, color: colors.red },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  hero: { borderRadius: 24, backgroundColor: colors.red, padding: 16, gap: 8, overflow: 'hidden', ...shadow.sh2 },
  heroBg: { position: 'absolute', right: -6, bottom: -40, fontFamily: jpFont, fontSize: 130, fontWeight: '900', color: 'rgba(255,255,255,0.08)' },
  heroLabel: { fontFamily: fonts.extrabold, fontSize: 11, letterSpacing: 1, color: 'rgba(255,255,255,0.75)' },
  heroPill: { backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
  heroPillText: { fontFamily: fonts.bold, fontSize: 12, color: '#FFFFFF' },
  heroTitle: { fontFamily: fonts.extrabold, fontSize: 22, color: '#FFFFFF' },
  sections: { flexDirection: 'row', gap: 6 },
  section: { flex: 1, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 12, paddingVertical: 8, paddingHorizontal: 4, alignItems: 'center', gap: 3 },
  sectionText: { fontFamily: fonts.bold, fontSize: 10, lineHeight: 13, color: '#FFFFFF', textAlign: 'center' },
  heroBtn: {
    height: 52,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    borderBottomWidth: 4,
    borderBottomColor: 'rgba(0,0,0,0.22)',
  },
  heroBtnText: { fontFamily: fonts.extrabold, fontSize: 16, color: colors.red },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, padding: 14, gap: 8, ...shadow.sh1 },
  scoreRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  score: { fontFamily: fonts.extrabold, fontSize: 30, color: colors.ink },
  scoreTrack: { height: 10, borderRadius: 6, backgroundColor: colors.muted },
  scoreFill: { height: '100%', borderRadius: 6 },
  passLine: { position: 'absolute', top: -5, width: 2, height: 20, backgroundColor: colors.ink },
  scoreScale: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4, height: 16 },
  passLabel: { position: 'absolute', transform: [{ translateX: -26 }], fontSize: 10.5, fontFamily: fonts.bold, color: colors.ink },
  note: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  mini: { flexBasis: '47%', flexGrow: 1, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, padding: 12, gap: 4, ...shadow.sh1 },
  miniOpen: { borderWidth: 2, borderColor: colors.red },
  miniIc: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.muted, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-5deg' }] },
  miniIcOn: { backgroundColor: colors.red },
  miniIcText: { fontFamily: jpFont, fontSize: 16, fontWeight: '900', color: colors.ink3 },
  miniTitle: { fontFamily: fonts.extrabold, fontSize: 14, color: colors.ink, marginTop: 4 },
  miniSub: { fontFamily: fonts.regular, fontSize: 11, color: colors.ink2 },
  promo: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.navy, borderRadius: 18, padding: 14 },
  star: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  promoTitle: { fontFamily: fonts.extrabold, fontSize: 14, color: '#FFFFFF' },
  promoSub: { fontFamily: fonts.regular, fontSize: 11.5, color: 'rgba(255,255,255,0.7)' },
  status: { backgroundColor: '#FFF1C9', borderWidth: 1, borderColor: colors.gold, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8 },
  info: { backgroundColor: '#FFF6DF', borderWidth: 1, borderColor: '#F8E7B8', borderRadius: 14, padding: 12 },
});