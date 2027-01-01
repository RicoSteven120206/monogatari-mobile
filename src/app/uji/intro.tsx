// LAYAR UJI COBA · LANGKAH 1–2 (v8 · Paket C) — hanya dipakai saat EXPO_PUBLIC_USER_TEST=true.
//   Halaman 1 · Cara kerja aplikasi : chip "Versi uji coba", 4 bagian siklus (Materi → Cerita → Latihan → Flashcard)
//   Halaman 2 · Cara kerja flashcard: contoh kartu pilihan ganda (komponen OptionItem asli), 3 janji,
//                                     tangga jadwal (salah 10 menit · lambat besok · benar 1–3 hari · cepat 4+ hari)
// Tanpa akun, sumber belajar, jadwal, atau pop up trial. "Lanjut" menyimpan langkah 2, jadi muat ulang tetap di sini.
// "Mulai Pertemuan 1" menandai onboarding selesai dan membuka langkah 3 (materi Pertemuan 1).

import { Button, Icon, JpText, Text, type IconName } from '@/components/atoms';
import { OptionItem } from '@/components/molecules';
import { ScreenTemplate } from '@/components/templates';
import { UT_MEETING_ID, UT_MINUTES } from '@/config/userTest';
import { useContent } from '@/hooks/useContent';
import { findMeeting } from '@/lib/cards';
import { reachStep, stepHref, useUserTest } from '@/services/userTest';
import { useApp } from '@/store/AppStore';
import { colors, fonts, radius } from '@/theme/index';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

const PARTS: { icon: IconName; tag: string; title: string; text: string; fg: string; bg: string }[] = [
  { icon: 'book-outline', tag: 'BAGIAN 1', title: 'Materi', text: '', fg: colors.red, bg: colors.redSoft },
  {
    icon: 'chatbubble-outline',
    tag: 'BAGIAN 2',
    title: 'Cerita',
    text: 'Kosakata tadi dipakai di percakapan pendek',
    fg: colors.kotobaText,
    bg: colors.kotobaSoft,
  },
  {
    icon: 'text-outline',
    tag: 'BAGIAN 3',
    title: 'Latihan',
    text: 'Cek pemahaman · yang salah dicatat',
    fg: colors.blue,
    bg: colors.blueSoft,
  },
  {
    icon: 'albums-outline',
    tag: 'BAGIAN 4',
    title: 'Flashcard',
    text: 'Mengulang kartu dari materi & latihan',
    fg: colors.green,
    bg: colors.greenSoft,
  },
];

const LADDER: { tag: string; when: string; fg: string; bg: string }[] = [
  { tag: 'SALAH', when: '10 menit', fg: colors.red, bg: colors.redSoft },
  { tag: 'LAMBAT', when: 'besok', fg: colors.orange, bg: colors.warningSoft },
  { tag: 'BENAR', when: '1–3 hari', fg: colors.green, bg: colors.greenSoft },
  { tag: 'CEPAT', when: '4+ hari', fg: colors.blue, bg: colors.blueSoft },
];

export default function UjiIntroScreen() {
  const { content } = useContent();
  const { updateProfile } = useApp();
  const { data } = useUserTest();
  const page = data.step >= 2 ? 1 : 0;

  const m = findMeeting(content, UT_MEETING_ID);
  const chars = (m?.kanaIds ?? []).map((id) => content.kana[id]?.char).filter(Boolean);
  const words = (m?.wordIds ?? []).map((id) => content.words[id]).filter(Boolean);
  const sample = words.find((w) => w.meaning === 'rumah') ?? words[0];
  const others = words.filter((w) => w !== sample).slice(0, 2);

  const start = () => {
    updateProfile({ onboarded: true, introDone: true, startedAt: new Date().toISOString() });
    reachStep(3);
    router.replace(stepHref(3, content));
  };

  const dots = (
    <View style={styles.dots}>
      <View style={[styles.dotBar, page === 0 ? styles.dotOn : styles.dotOff]} />
      <View style={[styles.dotBar, page === 1 ? styles.dotOn : styles.dotOff]} />
    </View>
  );

  if (page === 0) {
    return (
      <ScreenTemplate
        footer={
          <>
            {dots}
            <Button title="Lanjut" icon="chevron-forward" onPress={() => reachStep(2)} />
          </>
        }>
        <View style={styles.topRow}>
          <View style={styles.chip}>
            <Icon name="sparkles" size={13} color={colors.gold} />
            <Text variant="small" color="#FFFFFF" style={styles.chipText}>
              Versi uji coba
            </Text>
          </View>
          <Text variant="small" tone="muted">
            ± {UT_MINUTES} menit
          </Text>
        </View>
        <Text variant="title">Satu siklus belajar Monogatari</Text>
        <Text tone="muted">Kamu akan mencoba satu pertemuan penuh, dari belajar huruf sampai mengulang dengan flashcard.</Text>
        <View style={styles.parts}>
          {PARTS.map((p, i) => (
            <View key={p.tag} style={styles.part}>
              <View style={styles.partLeft}>
                <View style={[styles.partIcon, { backgroundColor: p.bg }]}>
                  <Icon name={p.icon} size={18} color={p.fg} />
                </View>
                {i < PARTS.length - 1 ? <View style={styles.partLine} /> : null}
              </View>
              <View style={{ flex: 1, paddingBottom: 14 }}>
                <Text variant="small" style={[styles.partTag, { color: p.fg }]}>
                  {p.tag}
                </Text>
                <Text variant="bodyBold">{p.title}</Text>
                <Text variant="small" tone="muted">
                  {i === 0 ? `${chars.length} huruf ${m?.title ?? ''} + ${words.length} kosakata` : p.text}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </ScreenTemplate>
    );
  }

  return (
    <ScreenTemplate
      footer={
        <>
          {dots}
          <Button title="Mulai Pertemuan 1" icon="chevron-forward" onPress={start} />
        </>
      }>
      <Text variant="label" tone="green">
        CARA KERJA FLASHCARD
      </Text>
      <Text variant="title">Kartu yang menyesuaikan dirimu</Text>

      {sample ? (
        <View style={styles.sample}>
          <View style={styles.sampleChips}>
            <View style={[styles.sChip, { backgroundColor: colors.redSoft }]}>
              <Icon name="refresh" size={12} color={colors.red} />
              <Text variant="small" style={[styles.sChipText, { color: colors.red }]}>
                Salah di latihan
              </Text>
            </View>
            <View style={[styles.sChip, { backgroundColor: colors.muted }]}>
              <Text variant="small" style={[styles.sChipText, { color: colors.ink2 }]}>
                Arti
              </Text>
            </View>
          </View>
          <Text variant="small" tone="muted" align="center">
            Apa arti kata ini?
          </Text>
          <JpText size={44} align="center">
            {sample.kanji ?? sample.kana}
          </JpText>
          <View style={{ gap: 8 }}>
            <OptionItem text={sample.meaning} state="right" selected />
            {others.map((w) => (
              <OptionItem key={w.id} text={w.meaning} />
            ))}
          </View>
        </View>
      ) : null}

      <View style={{ gap: 10 }}>
        {(
          [
            ['sparkles-outline', 'Dibuat otomatis', 'dari huruf & kata yang kamu pelajari.'],
            ['text-outline', 'Pilihan ganda', 'bukan kartu bolak-balik, jadi langsung ketahuan benar/salah.'],
            ['refresh', 'Yang sulit lebih sering', 'yang mudah makin jarang muncul.'],
          ] as [IconName, string, string][]
        ).map(([icon, bold, rest]) => (
          <View key={bold} style={styles.promise}>
            <Icon name={icon} size={17} color={colors.green} />
            <Text variant="small" style={{ flex: 1 }}>
              <Text variant="small" style={{ fontFamily: fonts.extrabold }}>
                {bold}{' '}
              </Text>
              {rest}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.ladder}>
        {LADDER.map((l) => (
          <View key={l.tag} style={[styles.rung, { backgroundColor: l.bg }]}>
            <Text variant="small" style={[styles.rungTag, { color: l.fg }]}>
              {l.tag}
            </Text>
            <Text variant="small" style={styles.rungWhen}>
              {l.when}
            </Text>
          </View>
        ))}
      </View>
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.navy,
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  chipText: { fontFamily: fonts.bold, fontSize: 12 },
  parts: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    padding: 14,
    paddingBottom: 0,
  },
  part: { flexDirection: 'row', gap: 12 },
  partLeft: { alignItems: 'center' },
  partIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  partLine: { flex: 1, width: 2, backgroundColor: colors.line, marginVertical: 4 },
  partTag: { fontFamily: fonts.extrabold, fontSize: 11, letterSpacing: 0.6 },
  dots: { flexDirection: 'row', gap: 6, justifyContent: 'center', marginBottom: 4 },
  dotBar: { height: 6, borderRadius: 3 },
  dotOn: { width: 22, backgroundColor: colors.red },
  dotOff: { width: 6, backgroundColor: colors.line2 },
  sample: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, padding: 14, gap: 8 },
  sampleChips: { flexDirection: 'row', gap: 6 },
  sChip: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3 },
  sChipText: { fontFamily: fonts.bold, fontSize: 11.5 },
  promise: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  ladder: { flexDirection: 'row', gap: 6 },
  rung: { flex: 1, borderRadius: 12, paddingVertical: 8, alignItems: 'center' },
  rungTag: { fontFamily: fonts.extrabold, fontSize: 10.5, letterSpacing: 0.5 },
  rungWhen: { fontFamily: fonts.extrabold, fontSize: 13, color: colors.ink },
});