// ORGANISM v7: pilih tanggal ujian lewat kalender (bottom sheet), bukan diketik manual.
//   - Tanggal yang sudah lewat tidak bisa dipilih.
//   - Bisa maju sampai 36 bulan ke depan.
//   - Tampil hitung mundur ("41 hari lagi") untuk tanggal yang dipilih.
//   - Tombol "Belum tahu" mengosongkan tanggal ujian.
// ExamDateField = kolom yang tampak seperti input; ketuk untuk membuka kalender.
// Murni JavaScript (tanpa library native), jadi bisa dikirim lewat OTA update.

import { dayKey, daysBetween, formatTanggal, parseDayKey, startOfDay } from '@/lib/date';
import { colors, fonts, radius } from '@/theme/index';
import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Icon, Text } from '../atoms';

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI_PANJANG = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const HEAD = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const MAX_MONTHS_AHEAD = 36;

/** "2027-02-11" → "41 hari lagi" / "hari ini" / "sudah lewat" */
export function examCountdown(key: string, today: Date = new Date()): string {
  const n = daysBetween(today, parseDayKey(key));
  if (n === 0) return 'hari ini';
  if (n < 0) return 'sudah lewat';
  return `${n} hari lagi`;
}

/** "2027-02-11" → "Kamis, 11 Feb 2027" */
export function examLongDate(key: string): string {
  return `${HARI_PANJANG[parseDayKey(key).getDay()]}, ${formatTanggal(key)}`;
}

// ---------------- kolom ----------------
export type ExamDateFieldProps = {
  value: string | null;
  onPress: () => void;
  placeholder?: string;
};

export function ExamDateField({ value, onPress, placeholder = 'Pilih di kalender' }: ExamDateFieldProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={value ? `Tanggal ujian ${examLongDate(value)}. Ketuk untuk mengubah` : 'Pilih tanggal ujian'}
      style={({ pressed }) => [styles.field, pressed && { opacity: 0.85 }]}>
      <Icon name="calendar-outline" size={20} color={value ? colors.red : colors.ink2} />
      <View style={{ flex: 1 }}>
        {value ? (
          <>
            <Text variant="bodyBold">{examLongDate(value)}</Text>
            <Text variant="small" tone="green">{examCountdown(value)}</Text>
          </>
        ) : (
          <Text style={{ color: colors.placeholder, fontFamily: fonts.medium }}>{placeholder}</Text>
        )}
      </View>
      <Icon name="chevron-forward" size={18} color={colors.ink3} />
    </Pressable>
  );
}

// ---------------- bottom sheet kalender ----------------
export type ExamDateSheetProps = {
  visible: boolean;
  /** tanggal tersimpan "YYYY-MM-DD" atau null */
  value: string | null;
  /** dipanggil dengan tanggal terpilih, atau null jika "Belum tahu" */
  onPick: (key: string | null) => void;
  onClose: () => void;
};

type MonthPos = { y: number; m: number };

export function ExamDateSheet({ visible, value, onPick, onClose }: ExamDateSheetProps) {
  const insets = useSafeAreaInsets();
  const today = startOfDay();
  const todayKey = dayKey(today);
  const minPos: MonthPos = { y: today.getFullYear(), m: today.getMonth() };
  const maxIndex = minPos.y * 12 + minPos.m + MAX_MONTHS_AHEAD;

  const startPos = (): MonthPos => {
    if (value && value >= todayKey) {
      const d = parseDayKey(value);
      return { y: d.getFullYear(), m: d.getMonth() };
    }
    return minPos;
  };

  const [pos, setPos] = useState<MonthPos>(startPos);
  const [picked, setPicked] = useState<string | null>(value && value >= todayKey ? value : null);

  // setiap kali dibuka, mulai dari tanggal yang tersimpan
  useEffect(() => {
    if (!visible) return;
    setPos(startPos());
    setPicked(value && value >= todayKey ? value : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, value]);

  const index = pos.y * 12 + pos.m;
  const canPrev = index > minPos.y * 12 + minPos.m;
  const canNext = index < maxIndex;
  const move = (delta: number) => {
    const i = index + delta;
    setPos({ y: Math.floor(i / 12), m: i % 12 });
  };

  // sel kalender, minggu dimulai Senin
  const cells = useMemo(() => {
    const first = new Date(pos.y, pos.m, 1);
    const offset = (first.getDay() + 6) % 7;
    const total = new Date(pos.y, pos.m + 1, 0).getDate();
    const out: (string | null)[] = Array.from({ length: offset }, () => null);
    for (let d = 1; d <= total; d++) out.push(dayKey(new Date(pos.y, pos.m, d)));
    while (out.length % 7 !== 0) out.push(null);
    return out;
  }, [pos]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel="Tutup kalender" />
        <View style={[styles.sheet, { paddingBottom: 20 + insets.bottom }]} accessibilityViewIsModal>
          <View style={styles.grab} />

          <View style={styles.head}>
            <View style={{ flex: 1 }}>
              <Text variant="label">TANGGAL UJIAN</Text>
              <Text variant="h2">{BULAN[pos.m]} {pos.y}</Text>
            </View>
            <Pressable
              onPress={() => canPrev && move(-1)}
              disabled={!canPrev}
              style={[styles.nav, !canPrev && { opacity: 0.35 }]}
              accessibilityRole="button"
              accessibilityLabel="Bulan sebelumnya">
              <Icon name="chevron-back" size={18} />
            </Pressable>
            <Pressable
              onPress={() => canNext && move(1)}
              disabled={!canNext}
              style={[styles.nav, !canNext && { opacity: 0.35 }]}
              accessibilityRole="button"
              accessibilityLabel="Bulan berikutnya">
              <Icon name="chevron-forward" size={18} />
            </Pressable>
          </View>

          <View style={styles.grid}>
            {HEAD.map((h) => (
              <View key={h} style={styles.cell}>
                <Text variant="small" tone="faint" style={{ fontFamily: fonts.bold }}>{h}</Text>
              </View>
            ))}
            {cells.map((key, i) => {
              if (!key) return <View key={`e${i}`} style={styles.cell} />;
              const past = key < todayKey;
              const on = key === picked;
              const sunday = i % 7 === 6;
              return (
                <Pressable
                  key={key}
                  onPress={() => setPicked(key)}
                  disabled={past}
                  style={styles.cell}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on, disabled: past }}
                  accessibilityLabel={examLongDate(key)}>
                  <View style={[styles.day, on && styles.dayOn, key === todayKey && !on && styles.dayToday]}>
                    <Text
                      style={[
                        styles.dayText,
                        sunday && { color: colors.red },
                        past && { color: colors.disabled },
                        on && { color: '#FFFFFF', fontFamily: fonts.extrabold },
                      ]}>
                      {parseDayKey(key).getDate()}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          <View style={[styles.info, !picked && { backgroundColor: colors.muted }]}>
            <Icon name="calendar" size={17} color={picked ? colors.green : colors.ink3} />
            <Text variant="small" style={{ fontFamily: fonts.bold, flex: 1 }}>
              {picked ? (
                <>
                  {examLongDate(picked)} · <Text variant="small" tone="green" style={{ fontFamily: fonts.bold }}>{examCountdown(picked)}</Text>
                </>
              ) : (
                'Ketuk tanggal ujianmu'
              )}
            </Text>
          </View>

          <View style={styles.actions}>
            <Button title="Belum tahu" kind="secondary" fullWidth={false} onPress={() => onPick(null)} />
            <View style={{ flex: 1 }}>
              <Button title="Pilih tanggal" disabled={!picked} onPress={() => picked && onPick(picked)} />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.line2,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 52,
  },
  backdrop: { flex: 1, backgroundColor: 'rgba(17,19,28,0.48)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.paper,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 10,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  grab: { width: 40, height: 5, borderRadius: 3, backgroundColor: colors.line2, alignSelf: 'center', marginBottom: 14 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nav: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 },
  cell: { width: `${100 / 7}%`, height: 44, alignItems: 'center', justifyContent: 'center' },
  day: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  dayOn: { backgroundColor: colors.red },
  dayToday: { borderWidth: 1.5, borderColor: colors.line2 },
  dayText: { fontFamily: fonts.semibold, fontSize: 15.5, color: colors.ink },
  info: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.greenSoft,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 10,
  },
  actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
});