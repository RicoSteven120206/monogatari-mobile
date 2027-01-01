// LAYAR UJI COBA · LANGKAH 8 · SATU SIKLUS SELESAI (v8 · Paket C).
// Semua angka ASLI:
//   - latihan benar & flashcard benar (services/userTest.ts, disimpan saat langkah 5 dan 7 selesai)
//   - menit belajar dari catatan waktu aplikasi (useStudyTimer → state.activity)
//   - jadwal kartu berikutnya dari tanggal jatuh tempo FSRS setiap kartu Pertemuan 1
// "Lihat Beranda" → Beranda versi selesai. "Ulangi demo" (dengan konfirmasi) → kembali ke langkah 1.

import { Button, Icon, Text } from '@/components/atoms';
import { useRestartDemo } from '@/components/organisms';
import { ScreenTemplate } from '@/components/templates';
import { UT_MEETING_ID } from '@/config/userTest';
import { useContent } from '@/hooks/useContent';
import { cardIdsForMeeting } from '@/lib/cards';
import { studyMinutes, useUserTest } from '@/services/userTest';
import { useApp } from '@/store/AppStore';
import { colors, radius } from '@/theme/index';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

export default function UjiSelesaiScreen() {
  const { state } = useApp();
  const { content } = useContent();
  const { data } = useUserTest();
  const restart = useRestartDemo();

  // jadwal kartu berikutnya dari due date FSRS
  const buckets = { today: 0, tomorrow: 0, week: 0, later: 0 };
  const now = Date.now();
  for (const id of cardIdsForMeeting(content, UT_MEETING_ID)) {
    const c = state.cards[id];
    if (!c) continue;
    const days = (new Date(c.due).getTime() - now) / 86400000;
    if (days < 0.75) buckets.today += 1;
    else if (days < 1.75) buckets.tomorrow += 1;
    else if (days < 7) buckets.week += 1;
    else buckets.later += 1;
  }
  const schedule: [string, string, number][] = [
    [colors.red, 'Hari ini (± 10 menit lagi)', buckets.today],
    [colors.orange, 'Besok', buckets.tomorrow],
    [colors.green, '2–6 hari lagi', buckets.week],
    [colors.blue, 'Seminggu lagi atau lebih', buckets.later],
  ];

  return (
    <ScreenTemplate
      footer={
        <>
          <Button title="Lihat Beranda" icon="chevron-forward" onPress={() => router.replace('/')} />
          <Button title="Ulangi demo" kind="secondary" icon="refresh" onPress={restart} />
        </>
      }>
      <View style={styles.head}>
        <View style={styles.trophy}>
          <Icon name="trophy" size={34} color="#FFFFFF" />
        </View>
        <Text variant="title" align="center">
          Satu siklus selesai!
        </Text>
        <Text tone="muted" align="center">
          Materi → Cerita → Latihan → Flashcard
        </Text>
      </View>

      <View style={styles.tiles}>
        <View style={[styles.tile, { backgroundColor: colors.blueSoft }]}>
          <Text variant="h2" style={{ color: colors.blue }}>
            {data.latihan ? `${data.latihan.benar}/${data.latihan.total}` : '–'}
          </Text>
          <Text variant="small" tone="muted">
            latihan benar
          </Text>
        </View>
        <View style={[styles.tile, { backgroundColor: colors.greenSoft }]}>
          <Text variant="h2" style={{ color: colors.green }}>
            {data.flash ? `${data.flash.benar}/${data.flash.total}` : '–'}
          </Text>
          <Text variant="small" tone="muted">
            flashcard benar
          </Text>
        </View>
        <View style={[styles.tile, { backgroundColor: colors.muted }]}>
          <Text variant="h2">{studyMinutes(state, data.startedAt)}</Text>
          <Text variant="small" tone="muted">
            menit
          </Text>
        </View>
      </View>

      <View style={styles.box}>
        <Text variant="label">JADWAL KARTU BERIKUTNYA</Text>
        {schedule
          .filter(([, , n]) => n > 0)
          .map(([c, t, n]) => (
            <View key={t} style={styles.row}>
              <View style={[styles.dot, { backgroundColor: c }]} />
              <Text variant="small" style={{ flex: 1 }}>
                {t}
              </Text>
              <Text variant="bodyBold">{n} kartu</Text>
            </View>
          ))}
        <Text variant="small" tone="faint">
          Kartu yang salah muncul lagi paling cepat; yang dijawab cepat dan benar baru muncul beberapa hari lagi.
        </Text>
      </View>
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: 'center', gap: 8, paddingTop: 12 },
  trophy: {
    width: 76,
    height: 76,
    borderRadius: 22,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  tiles: { flexDirection: 'row', gap: 8 },
  tile: { flex: 1, borderRadius: 16, paddingVertical: 14, alignItems: 'center', gap: 2 },
  box: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, padding: 14, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 10, height: 10, borderRadius: 5 },
});