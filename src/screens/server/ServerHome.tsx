// BERANDA MODE SERVER (opsi B: server menjadi penentu) — dipakai app/(tabs)/index.tsx
// saat pengguna login & online.
//   1. kepala (tanggal, sapaan, streak, ⚙)
//   2. kartu navy: jumlah kartu jatuh tempo dari server (GET /flashcards/due)
//   3. SESI HARI INI dari server: GET /meetings/next → langkah
//        1) Baca materi & latihan  → /sesi/{id}          (selesai = learn ✓ + exercise ✓)
//        2) Baca cerita            → /sesi/cerita/{id}   (selesai = story ✓)
//      progres tiap langkah dari GET /meetings/{id}
// Data dimuat ulang setiap kali Beranda dibuka lagi (misalnya setelah selesai materi).

import { Button, Surface, Text } from '@/components/atoms';
import { StepRow } from '@/components/molecules';
import { HomeHeader, TodayCard } from '@/components/organisms';
import { ScreenTemplate } from '@/components/templates';
import { ENV } from '@/config/env';
import { useDueCount, useMeetingDetail, useNextMeeting } from '@/hooks/useServerMeeting';
import { useToast } from '@/hooks/useToast';
import { sapaan, tanggalPanjang } from '@/lib/date';
import { useApp } from '@/store/AppStore';
import { helpLevel, streak } from '@/store/selectors';
import { colors, space } from '@/theme/index';
import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

export function ServerHome() {
  const { state } = useApp();
  const toast = useToast();
  const next = useNextMeeting();
  const detail = useMeetingDetail(next.data?.id, !!next.data?.id);
  const due = useDueCount();

  // muat ulang saat Beranda kembali terlihat
  const { reload: reloadNext } = next;
  const { reload: reloadDue } = due;
  const { reload: reloadDetail } = detail;
  useFocusEffect(
    useCallback(() => {
      reloadNext();
      reloadDue();
      reloadDetail();
    }, [reloadNext, reloadDue, reloadDetail]),
  );

  const n = due.data ?? 0;
  const m = next.data;
  const p = detail.data?.progress ?? null;
  const learnDone = !!p?.learnDoneAt && !!p?.exerciseDoneAt;
  const storyDone = !!p?.storyDoneAt;
  const hasStory = !!(detail.data?.story ?? m?.storyTitle);

  return (
    <ScreenTemplate edges={['top']} gap={space.md}>
      <HomeHeader dateLabel={tanggalPanjang()} greeting={sapaan()} streak={streak(state)} onSettings={() => router.push('/pengaturan')} />

      <TodayCard
        label={`FLASHCARD HARI INI · TAHAP ${helpLevel(state)}`}
        title={due.loading ? 'Memuat kartu…' : n > 0 ? `${n} kartu jatuh tempo` : 'Belum ada kartu jatuh tempo'}
        text={due.error ? `Gagal memuat: ${due.error}` : 'Jadwal kartu dihitung oleh server.'}
      />

      <Text variant="label" style={styles.ch}>SESI HARI INI · DARI SERVER</Text>
      {next.loading ? (
        <Surface row gap={10}>
          <ActivityIndicator color={colors.red} />
          <Text variant="small" tone="muted">Memuat sesi dari server…</Text>
        </Surface>
      ) : next.error ? (
        <Surface tone="warning" gap={8}>
          <Text variant="small">Sesi tidak bisa dimuat: {next.error}</Text>
          <Button title="Coba lagi" kind="secondary" size="sm" onPress={reloadNext} />
        </Surface>
      ) : !m ? (
        <Surface tone="warning">
          <Text variant="small">Belum ada pertemuan berikutnya dari server. Terus ulang flashcard dan coba simulasi di tab Tes.</Text>
        </Surface>
      ) : (
        <>
          <Surface gap={2}>
            <Text variant="h3">{m.title}</Text>
            <Text variant="small" tone="muted">
              {m.phaseName}
              {m.subtitle ? ` · ${m.subtitle}` : ''}
            </Text>
          </Surface>
          <StepRow
            index={1}
            title="Baca materi & latihan"
            subtitle={`Huruf baru ${m.newChars || '-'} · latihan singkat`}
            done={learnDone}
            locked={false}
            now={!learnDone}
            onPress={() => router.push(`/sesi/${m.id}`)}
          />
          {hasStory ? (
            <StepRow
              index={2}
              title="Baca cerita"
              subtitle={m.storyTitle ?? detail.data?.story?.title ?? 'Cerita'}
              done={storyDone}
              locked={!learnDone}
              now={learnDone && !storyDone}
              onPress={learnDone ? () => router.push(`/sesi/cerita/${m.id}`) : () => toast('Selesaikan materi & latihan dulu ya.')}
            />
          ) : null}
        </>
      )}

      <View style={styles.note}>
        <Text variant="small" tone="faint" align="center">
          Mode server: urutan pertemuan dan jadwal kartu ditentukan server{ENV.demo ? ` (${ENV.apiUrl})` : ''}.
        </Text>
      </View>
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  ch: { marginTop: 8 },
  note: { marginTop: 12 },
});