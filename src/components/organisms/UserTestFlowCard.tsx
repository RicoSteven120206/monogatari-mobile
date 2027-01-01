// ORGANISM (v8 · Paket C): KARTU LANGKAH UJI COBA di Beranda (menggantikan kartu Flashcard & target 3 pertemuan).
// - saat alur berjalan: kartu navy "UJI COBA · LANGKAH X DARI 8", 8 langkah (✓ selesai · angka = aktif · gembok),
//   tombol "Lanjutkan" membuka langkah aktif. Langkah terkunci tidak bisa diketuk.
// - setelah siklus (langkah 8): kartu hijau "Pertemuan 1 tuntas" + angka asli (latihan, flashcard, kartu)
//   + tombol "Lihat hasil" dan "Ulangi demo".
// useRestartDemo(): konfirmasi → hapus data uji coba + progres aplikasi → kembali ke langkah 1.

import { UT_MEETING_ID, UT_STEPS, UT_TOTAL } from '@/config/userTest';
import { useContent } from '@/hooks/useContent';
import { cardIdsForMeeting, findMeeting } from '@/lib/cards';
import { endSimSession } from '@/services/simSession';
import { clearUserTest, effectiveStep, stepHref, useUserTest } from '@/services/userTest';
import { useApp } from '@/store/AppStore';
import { storyForMeeting } from '@/store/selectors';
import { colors, fonts, radius, shadow } from '@/theme/index';
import { router } from 'expo-router';
import { Alert, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Icon, Text } from '../atoms';
import { TodayCard } from './TodayCard';

/** "Ulangi demo": tanya dulu, lalu hapus progres uji coba dan mulai dari langkah 1. */
export function useRestartDemo() {
  const { resetAll } = useApp();
  return () => {
    const run = async () => {
      await clearUserTest();
      endSimSession();
      await resetAll();
      router.replace('/uji/intro');
    };
    const title = 'Ulangi demo?';
    const msg = 'Semua progres uji coba (kartu, pertemuan, hasil) dihapus dan kamu mulai lagi dari langkah 1.';
    if (Platform.OS === 'web') {
      if (window.confirm(`${title}\n\n${msg}`)) void run();
      return;
    }
    Alert.alert(title, msg, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Ulangi', style: 'destructive', onPress: () => void run() },
    ]);
  };
}

/** Judul langkah dengan nama materi & cerita asli. */
function useStepTitles(): string[] {
  const { content } = useContent();
  const m = findMeeting(content, UT_MEETING_ID);
  const story = storyForMeeting(content, UT_MEETING_ID);
  return UT_STEPS.map((s) =>
    s.n === 3 ? `Materi · ${m?.title ?? 'Pertemuan 1'}` : s.n === 4 ? `Cerita · ${story?.title ?? 'Pertemuan 1'}` : s.short,
  );
}

export function UserTestFlowCard() {
  const { state } = useApp();
  const { content } = useContent();
  const { data } = useUserTest();
  const restart = useRestartDemo();
  const titles = useStepTitles();
  const step = effectiveStep(data, state, content);

  if (step >= UT_TOTAL) {
    const cards = cardIdsForMeeting(content, UT_MEETING_ID).filter((id) => state.cards[id]).length;
    return (
      <View style={styles.done}>
        <Text variant="label" color="rgba(255,255,255,0.8)">
          SIKLUS UJI COBA SELESAI
        </Text>
        <Text variant="h2" tone="inverse">
          Pertemuan 1 tuntas
        </Text>
        <View style={styles.tiles}>
          <Tile value={data.latihan ? `${data.latihan.benar}/${data.latihan.total}` : '–'} label="latihan" />
          <Tile value={data.flash ? `${data.flash.benar}/${data.flash.total}` : '–'} label="flashcard" />
          <Tile value={String(cards)} label="kartu" />
        </View>
        <View style={styles.doneBtns}>
          <Pressable onPress={() => router.push('/uji/selesai')} style={[styles.btn, styles.btnLight]} accessibilityRole="button">
            <Text variant="bodyBold" style={{ color: colors.red }}>
              Lihat hasil
            </Text>
          </Pressable>
          <Pressable onPress={restart} style={[styles.btn, styles.btnGhost]} accessibilityRole="button">
            <Icon name="refresh" size={16} color="#FFFFFF" />
            <Text variant="bodyBold" tone="inverse">
              Ulangi demo
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const doneCount = step - 1;
  return (
    <TodayCard
      label={`UJI COBA · LANGKAH ${step} DARI ${UT_TOTAL}`}
      title={`Lanjut: ${titles[step - 1]}`}
      action={{ title: 'Lanjutkan', onPress: () => router.push(stepHref(step, content)) }}>
      <View style={styles.badge}>
        <Text variant="small" color="#FFFFFF" style={styles.badgeText}>
          {doneCount} selesai
        </Text>
      </View>
      <View style={styles.grid}>
        {UT_STEPS.map((s, i) => {
          const done = s.n < step;
          const now = s.n === step;
          return (
            <View key={s.n} style={styles.item} accessibilityLabel={`${titles[i]}: ${done ? 'selesai' : now ? 'aktif' : 'terkunci'}`}>
              <View style={[styles.dot, done ? styles.dotDone : now ? styles.dotNow : styles.dotLock]}>
                {done ? (
                  <Icon name="checkmark" size={12} color="#FFFFFF" />
                ) : now ? (
                  <Text variant="small" style={styles.dotNum}>
                    {s.n}
                  </Text>
                ) : (
                  <Icon name="lock-closed" size={10} color="rgba(255,255,255,0.6)" />
                )}
              </View>
              <Text variant="small" style={[styles.itemText, now && styles.itemNow, !done && !now && styles.itemLock]} numberOfLines={2}>
                {titles[i]}
              </Text>
            </View>
          );
        })}
      </View>
    </TodayCard>
  );
}

function Tile({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.tile}>
      <Text variant="h3" tone="inverse">
        {value}
      </Text>
      <Text variant="small" color="rgba(255,255,255,0.8)">
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    right: 16,
    top: 14,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 99,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  badgeText: { fontFamily: fonts.extrabold, fontSize: 11 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 10, marginTop: 8 },
  item: { width: '50%', flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 6 },
  dot: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  dotDone: { backgroundColor: colors.green },
  dotNow: { backgroundColor: colors.gold },
  dotLock: { borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.35)' },
  dotNum: { fontFamily: fonts.extrabold, fontSize: 11.5, color: colors.navy },
  itemText: { flex: 1, color: 'rgba(255,255,255,0.88)', fontSize: 12.5, lineHeight: 16 },
  itemNow: { color: '#FFFFFF', fontFamily: fonts.extrabold },
  itemLock: { color: 'rgba(255,255,255,0.5)' },
  done: { backgroundColor: colors.green, borderRadius: radius.xl, padding: 18, gap: 10, ...shadow.today },
  tiles: { flexDirection: 'row', gap: 8 },
  tile: { flex: 1, backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 14, paddingVertical: 10, alignItems: 'center' },
  doneBtns: { flexDirection: 'row', gap: 8, marginTop: 2 },
  btn: { flex: 1, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 },
  btnLight: { backgroundColor: '#FFFFFF' },
  btnGhost: { borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.6)' },
});