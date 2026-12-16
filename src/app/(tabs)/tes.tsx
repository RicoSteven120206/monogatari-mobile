import { Icon, Pill, Surface, Text, type IconName } from '@/components/atoms';
import { ScreenTemplate } from '@/components/templates';
import { PHASE_TITLE } from '@/data/content';
import { useContent } from '@/hooks/useContent';
import { useToast } from '@/hooks/useToast';
import { formatDate } from '@/lib/date';
import { JFT, N4 } from '@/lib/exam';
import { useApp } from '@/store/AppStore';
import { canStartSimulation, questionSetsFor, weakestSection } from '@/store/selectors';
import { colors, fonts, jpFont, radius, shadow, space } from '@/theme/index';
import type { AppContent, Meeting } from '@/types/content';
import { router } from 'expo-router';
import { Pressable, Text as RNText, StyleSheet, View } from 'react-native';

const EXAM_NAME = { JFT: 'JFT-Basic', N4: 'JLPT N4' } as const;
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

export default function TesScreen() {
  const { state } = useApp();
  const { content } = useContent();
  const toast = useToast();
  const { exam, premium } = state.profile;
  const set = questionSetsFor(content, exam)[0];
  const canStart = canStartSimulation(state);
  const last = state.attempts.find((a) => a.exam === exam);
  const weak = weakestSection(state);
  const tests = content.meetings.filter((m) => m.kind === 'tes');
  const name = EXAM_NAME[exam];
  const max = exam === 'JFT' ? JFT.max : N4.total;
  const pass = exam === 'JFT' ? JFT.pass : N4.pass;

  const start = () => {
    if (!set) return toast(`Simulasi ${name} sedang disiapkan. Sementara berlatih dengan JFT-Basic.`);
    router.push(canStart ? '/simulasi' : '/premium');
  };

  return (
    <ScreenTemplate edges={['top']} gap={space.md}>
      <View style={{ gap: 4 }}>
        <Text variant="h1" accessibilityRole="header">Tes</Text>
        <Text tone="muted">Cek kesiapanmu. Tes selalu tanpa romaji dan arti.</Text>
      </View>

      {/* ----- simulasi ----- */}
      <View style={styles.hero}>
        <RNText style={styles.heroBg}>模</RNText>
        <View style={styles.between}>
          <RNText style={styles.heroLabel}>SIMULASI {name.toUpperCase()}</RNText>
          <View style={styles.heroPill}>
            <RNText style={styles.heroPillText}>{premium ? 'Premium' : canStart ? 'Gratis 1×' : 'Jatah gratis habis'}</RNText>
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
          <RNText style={styles.heroBtnText}>{!set ? 'Belum tersedia' : canStart ? 'Mulai simulasi' : 'Buka dengan Premium'}</RNText>
        </Pressable>
      </View>

      {!set && exam === 'N4' ? (
        <Surface tone="warning">
          <Text variant="small">
            Penilaian N4: lulus jika total ≥ {N4.pass}/{N4.total} dan tiap bagian di atas batas minimal ({N4.sections[0].min}/{N4.sections[0].max} dan {N4.sections[1].min}/{N4.sections[1].max}). Bank soal belum tersedia.
          </Text>
        </Surface>
      ) : null}

      {/* ----- hasil terakhir ----- */}
      {last ? (
        <View style={styles.card}>
          <View style={styles.between}>
            <Text variant="label">HASIL TERAKHIR</Text>
            <Text variant="small" tone="muted" style={{ fontFamily: fonts.bold }}>{formatDate(new Date(last.at))}</Text>
          </View>
          <View style={styles.scoreRow}>
            <RNText style={styles.score}>{last.score}</RNText>
            <View style={{ flex: 1 }}>
              <View style={styles.scoreTrack}>
                <View style={[styles.scoreFill, { width: `${Math.min(100, (last.score / max) * 100)}%`, backgroundColor: last.passed ? colors.green : colors.red }]} />
                <View style={[styles.passLine, { left: `${(pass / max) * 100}%` }]} />
              </View>
              <View style={styles.scoreScale}>
                <Text variant="small" tone="faint" style={{ fontSize: 10.5 }}>0</Text>
                <Text variant="small" style={[styles.passLabel, { left: `${(pass / max) * 100}%` }]}>lulus {pass}</Text>
                <Text variant="small" tone="faint" style={{ fontSize: 10.5 }}>{max}</Text>
              </View>
            </View>
          </View>
          <Text variant="small" tone="muted">
            {last.passed ? (
              <Text variant="small" tone="green" style={{ fontFamily: fonts.bold }}>Sudah di atas garis lulus ✓</Text>
            ) : (
              <>
                Butuh <Text variant="small" tone="red" style={{ fontFamily: fonts.extrabold }}>+{pass - last.score}</Text> lagi.
              </>
            )}
            {weak ? ` Bagian terlemah: ${weak.name} (${weak.correct}/${weak.total}).` : ''}
          </Text>
        </View>
      ) : null}

      <View style={styles.note}>
        <Text variant="small" tone="faint" align="center">Simulasi mengikuti target ujianmu ({name}). </Text>
        <Pressable onPress={() => router.push('/pengaturan')} accessibilityRole="link" hitSlop={8}>
          <Text variant="small" tone="blue" style={{ fontFamily: fonts.bold }}>Ganti</Text>
        </Pressable>
      </View>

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
            <RNText style={styles.promoTitle}>Premium · Rp 29.000/bln</RNText>
            <RNText style={styles.promoSub}>Simulasi tanpa batas + pembahasan tiap soal</RNText>
          </View>
          <Icon name="chevron-forward" size={18} color="#FFFFFF" />
        </Pressable>
      ) : null}

      {state.attempts.length > 1 ? (
        <>
          <Text variant="label" style={styles.ch}>RIWAYAT SIMULASI</Text>
          {state.attempts.map((a, i) => (
            <Surface key={a.id} row gap={12}>
              <View style={{ flex: 1 }}>
                <Text variant="bodyBold">Simulasi #{state.attempts.length - i} · {EXAM_NAME[a.exam]}</Text>
                <Text variant="small" tone="muted">{formatDate(new Date(a.at))} · benar {a.correct}/{a.total}</Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                <Text variant="h2">{a.score}</Text>
                <Pill text={a.passed ? 'Lulus' : 'Belum'} tone={a.passed ? 'green' : 'red'} />
              </View>
            </Surface>
          ))}
        </>
      ) : null}
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  ch: { marginTop: 6 },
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
});