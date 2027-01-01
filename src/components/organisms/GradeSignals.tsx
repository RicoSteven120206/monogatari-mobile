// ORGANISM (v8): 3 sinyal penilaian otomatis setelah menjawab soal flashcard:
//   Jawaban (benar/salah) · Waktu (cepat/normal/lambat) · Petunjuk (dipakai atau tidak)
// Hijau = mendukung indikator tinggi, oranye = menurunkan ke Sulit, merah = Lupa.
// v8 · Paket B: tata letak diubah supaya tidak terpotong di layar HP 390 px —
//   judul kecil + ikon di baris atas, nilai di baris kedua, keterangan di baris ketiga
//   (mis. "2,4 dtk" / "cepat", "2×" / "dipakai"). `compact` = satu baris kecil.
// Hanya ditampilkan di FLASHCARD PENGENALAN (sesi flashcard pertama).

import { secondsLabel, type Speed } from '@/lib/flashQuiz';
import { colors, fonts } from '@/theme/index';
import { StyleSheet, View } from 'react-native';
import { Icon, Text, type IconName } from '../atoms';

export type GradeSignalsProps = {
  correct: boolean;
  revealed?: boolean;
  ms: number;
  speed: Speed;
  hints: number;
  compact?: boolean;
};

type Tone = 'good' | 'warn' | 'bad';

const TONE: Record<Tone, { fg: string; bg: string }> = {
  good: { fg: colors.green, bg: colors.greenSoft },
  warn: { fg: colors.orange, bg: colors.warningSoft },
  bad: { fg: colors.red, bg: colors.redSoft },
};

export function GradeSignals({ correct, revealed = false, ms, speed, hints, compact = false }: GradeSignalsProps) {
  const items: { icon: IconName; title: string; value: string; sub: string; tone: Tone }[] = [
    {
      icon: correct && !revealed ? 'checkmark' : 'close',
      title: 'JAWABAN',
      value: revealed ? 'Dilihat' : correct ? 'Benar' : 'Salah',
      sub: revealed ? 'lihat jawaban' : correct ? 'tepat' : 'belum tepat',
      tone: correct && !revealed ? 'good' : 'bad',
    },
    {
      icon: 'time-outline',
      title: 'WAKTU',
      value: secondsLabel(ms),
      sub: speed,
      tone: speed === 'lambat' ? 'warn' : speed === 'cepat' ? 'good' : correct ? 'good' : 'warn',
    },
    {
      icon: 'bulb-outline',
      title: 'PETUNJUK',
      value: hints > 0 ? `${hints}×` : 'Tidak',
      sub: 'dipakai',
      tone: hints > 0 ? 'warn' : 'good',
    },
  ];

  if (compact) {
    return (
      <View style={styles.compact}>
        {items.map((it) => (
          <View key={it.title} style={styles.compactItem}>
            <Icon name={it.icon} size={13} color={TONE[it.tone].fg} />
            <Text variant="small" style={[styles.compactText, { color: TONE[it.tone].fg }]}>
              {it.value} {it.sub}
            </Text>
          </View>
        ))}
      </View>
    );
  }

  return (
    <View style={styles.row}>
      {items.map((it) => (
        <View
          key={it.title}
          style={[styles.box, { backgroundColor: TONE[it.tone].bg }]}
          accessibilityLabel={`${it.title.toLowerCase()}: ${it.value} ${it.sub}`}>
          <View style={styles.head}>
            <Icon name={it.icon} size={13} color={TONE[it.tone].fg} />
            <Text variant="small" style={styles.title} numberOfLines={1}>
              {it.title}
            </Text>
          </View>
          <Text variant="small" style={[styles.value, { color: TONE[it.tone].fg }]} numberOfLines={1}>
            {it.value}
          </Text>
          <Text variant="small" style={styles.sub} numberOfLines={1}>
            {it.sub}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6 },
  box: { flex: 1, minWidth: 0, borderRadius: 12, paddingHorizontal: 9, paddingVertical: 8, gap: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  title: { fontFamily: fonts.extrabold, fontSize: 9.5, letterSpacing: 0.4, color: colors.ink3, flexShrink: 1 },
  value: { fontFamily: fonts.extrabold, fontSize: 14, lineHeight: 19 },
  sub: { fontFamily: fonts.semibold, fontSize: 11, color: colors.ink2 },
  compact: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  compactItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  compactText: { fontFamily: fonts.extrabold, fontSize: 12 },
});