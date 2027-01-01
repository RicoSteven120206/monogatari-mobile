// TAB BELAJAR (Beranda) — tampilan mengikuti monogatari_2.apk:
//   1. kepala: tanggal, sapaan, 🔥 streak, ⚙ pengaturan
//   2. kartu navy "FLASHCARD HARI INI · TAHAP n" + cincin target harian (0/2)
//   3. "SESI HARI INI · PERTEMUAN n · x SLOT MATERI TERSISA" + langkah sesi
//   4. "Peta belajar": 3 fase + semua pertemuan
// Aturan (urutan flashcard → materi, batas 15–20 kartu, 3 pertemuan/hari) tetap dari selectors.ts.
// v5.2 (opsi B): jika login & online (useServerMode), Beranda diganti ServerHome:
// sesi hari ini dan jumlah kartu jatuh tempo diambil dari server.
// v6: - chip ⚡ energi (gratis 2/hari, premium tanpa batas)
//     - pop up free trial 7 hari setelah membuat akun (TrialOfferModal)
//     - SESI HARI INI: mulai hari kedua FLASHCARD selalu langkah pertama (wajib sebelum materi)
// v6.1: - energi di-hold (chip & label ⚡ tidak tampil)
//       - satu pertemuan = 1. Materi dasar → 2. Cerita → 3. Latihan (lihat meetingStage)
//       - hari pertama: materi dasar → cerita → latihan → kenalan dengan flashcard
//       - Fase 3 = Fase Lanjut (A1–A2)
// v7:   - TARGET 3 PERTEMUAN PER HARI: "TARGET HARI INI · x DARI 3 PERTEMUAN", satu baris per pertemuan
//         (subjudul = tahap berikutnya: materi dasar → cerita → latihan). Pertemuan ke-4 terkunci sampai besok.
//       - Hari pertama: tanpa flashcard. Baris "Flashcard mulai besok" (terkunci) di bawah daftar.
//       - Mulai hari kedua: flashcard interaktif langkah pertama (wajib sekali di awal hari).
// v8 · Paket C — MODE UJI COBA (EXPO_PUBLIC_USER_TEST=true):
//       - kartu "UJI COBA · LANGKAH X DARI 8" (UserTestFlowCard) menggantikan kartu flashcard & target 3 pertemuan
//       - Peta belajar tetap tampil; pertemuan selain Pertemuan 1 bergembok "Terkunci di versi uji coba"

import { Surface, Text } from '@/components/atoms';
import { EnergyPill, ListRow, PhaseGrid, StepRow } from '@/components/molecules';
import { HomeHeader, TodayCard, TrialOfferModal, UserTestFlowCard } from '@/components/organisms';
import { Column, Columns, ScreenTemplate } from '@/components/templates';
import { ENERGY_ENABLED, TRIAL_DAYS } from '@/config/pricing';
import { USER_TEST, UT_MEETING_ID, UT_UNAVAILABLE } from '@/config/userTest';
import { phaseHeading } from '@/data/content';
import { useContent } from '@/hooks/useContent';
import { useServerMode } from '@/hooks/useServer';
import { useToast } from '@/hooks/useToast';
import { sapaan, tanggalPanjang } from '@/lib/date';
import { FC_MAX_DAILY, FC_MIN } from '@/lib/flashQueue';
import { ServerHome } from '@/screens/server/ServerHome';
import { effectiveStep, stepHref, useUserTest } from '@/services/userTest';
import { useApp } from '@/store/AppStore';
import {
  dailyRing,
  daysToExam,
  energyLeft,
  energyMax,
  flashcardDoneToday,
  flashStatus,
  helpLevel,
  isFirstDayFlow,
  isPremium,
  meetingLock,
  MEETINGS_PER_DAY,
  meetingsDoneToday,
  meetingStage,
  nextMeeting,
  storyForMeeting,
  streak,
  todayMeetings,
  type FlashStatus,
} from '@/store/selectors';
import { colors, space } from '@/theme/index';
import type { AppContent, Meeting } from '@/types/content';
import { router } from 'expo-router';
import { Fragment } from 'react';
import { Image, StyleSheet, View } from 'react-native';

const PHASES = [
  { title: 'Fase 1', sub: 'Hiragana' },
  { title: 'Fase 2', sub: '+ Katakana' },
  { title: 'Fase Lanjut', sub: 'A1–A2' },
];

const studyWoman = require('../../../assets/img/study_woman.webp');

/**
 * Isi kartu navy sesuai status flashcard.
 * v7: hari pertama tidak ada flashcard — kartu dari latihan hari ini baru muncul besok.
 */
function todayContent(fc: FlashStatus, firstDay: boolean): { title: string; text: string; button?: string } {
  switch (fc.kind) {
    case 'none':
      return firstDay
        ? {
            title: 'Flashcard mulai besok',
            text: 'Hari pertama fokus 3 pertemuan. Soal yang kamu kerjakan hari ini jadi flashcard interaktif besok.',
          }
        : { title: 'Belum ada soal hari ini', text: 'Kartu dari latihan hari ini baru muncul besok. Lanjutkan pertemuan hari ini.' };
    case 'done':
      if (fc.mode === 'comeback' && fc.remaining > 0) {
        return {
          title: '✓ Cicilan hari ini beres',
          text: `Sisa ${fc.remaining} kartu tertunda dicicil besok (maks. ${FC_MAX_DAILY}/hari).${fc.hold ? ` Materi baru dibuka lagi setelah sisa ≤ ${FC_MIN} kartu.` : ''}`,
        };
      }
      if (fc.remaining > 0) {
        return { title: '✓ Flashcard hari ini beres', text: `${fc.remaining} soal siap diulang lagi kalau mau.`, button: 'Ulang lagi' };
      }
      return { title: '✓ Flashcard hari ini beres', text: 'Soal berikutnya muncul tepat saat ingatanmu mulai turun.' };
    case 'todo': {
      const { plan, minutes } = fc;
      const n = plan.sessionIds.length;
      const due = plan.dueIds.length;
      if (plan.mode === 'comeback' && due > FC_MAX_DAILY) {
        return {
          title: 'Selamat datang kembali! 👋',
          text: `Ada ${due} kartu tertunda. Hari ini cukup ${n} soal, mulai dari yang paling rawan lupa. Sisanya dicicil.`,
          button: 'Mulai flashcard',
        };
      }
      return {
        title: `Flashcard interaktif · ${n} soal`,
        text: `Dari latihan sebelumnya · ± ${minutes} menit · wajib sebelum pertemuan`,
        button: 'Mulai flashcard',
      };
    }
  }
}

/** "Pertemuan 4" — nomor urut pertemuan materi (mini tes tidak dihitung). */
function meetingNo(content: AppContent, m: Meeting): number {
  return content.meetings.filter((x) => x.kind === 'materi' && x.order <= m.order).length;
}

function meetingTitle(content: AppContent, m: Meeting): string {
  return m.kind === 'tes' ? m.title : `Pertemuan ${meetingNo(content, m)} · ${m.title}`;
}

export default function BelajarScreen() {
  const serverMode = useServerMode();
  const { state, startTrial, dismissTrialOffer } = useApp();
  const toast = useToast();
  // v6: pop up free trial — sekali, setelah berhasil membuat akun
  const showTrial =
    state.auth.status === 'signed_in' && state.entitlements.trialOffer === 'pending' && !state.entitlements.trialUsed && !isPremium(state);
  return (
    <>
      {serverMode ? <ServerHome /> : <LocalHome />}
      <TrialOfferModal
        visible={showTrial}
        onAccept={() => {
          startTrial();
          toast(`Trial Premium ${TRIAL_DAYS} hari aktif ✨`);
        }}
        onLater={dismissTrialOffer}
      />
    </>
  );
}

/** Beranda mode lokal (tamu / offline): semua aturan dihitung di HP. */
function LocalHome() {
  const { state } = useApp();
  const { content } = useContent();
  const toast = useToast();
  const ut = useUserTest();
  const utStep = USER_TEST ? effectiveStep(ut.data, state, content) : 0;

  const fc = flashStatus(state, content);
  const firstDay = isFirstDayFlow(state);
  const today = todayContent(fc, firstDay);
  const ring = dailyRing(state, content);
  const level = helpLevel(state);
  const hasCards = Object.keys(state.cards).length > 0;
  const days = isPremium(state) ? daysToExam(state) : null;
  const energy = energyLeft(state);

  const current = nextMeeting(state, content);
  const currentPhase = current ? current.phase - 1 : undefined;
  const meetings = todayMeetings(state, content);
  const doneCount = Math.min(MEETINGS_PER_DAY, meetingsDoneToday(state));
  const targetMet = doneCount >= MEETINGS_PER_DAY;

  // ----- langkah hari ini -----
  // v7: hari ke-2 dst. → Flashcard interaktif (wajib dulu) · Pertemuan A · Pertemuan B · Pertemuan C
  //     hari pertama   → Pertemuan 1 · 2 · 3 · (Flashcard mulai besok, terkunci)
  type Step = { title: string; sub: string; done: boolean; lock: string; go: () => void };
  const steps: Step[] = [];
  const flashDone = fc.kind !== 'todo';
  if (!firstDay && hasCards && (fc.kind !== 'none' || flashcardDoneToday(state))) {
    steps.push({
      title: 'Flashcard interaktif',
      sub: flashDone
        ? 'Soal hari ini sudah dijawab'
        : `${fc.kind === 'todo' ? fc.plan.sessionIds.length : 0} soal · wajib sebelum pertemuan`,
      done: flashDone,
      lock: '',
      go: () => router.push('/flashcard'),
    });
  }
  meetings.forEach((m, i) => {
    const done = !!state.meetingsDone[m.id];
    const stage = meetingStage(state, content, m);
    const story = storyForMeeting(content, m.id);
    const lock = meetingLock(state, content, m);
    const prevInList = i > 0 ? meetings[i - 1] : undefined;
    const waitPrev = !done && prevInList && !state.meetingsDone[prevInList.id];
    const isKanji = m.kanaIds.some((id) => content.kana[id]?.script === 'kanji');
    const chars = m.kanaIds
      .map((id) => content.kana[id]?.char)
      .filter(Boolean)
      .join(isKanji ? '・' : '');
    let sub: string;
    if (m.kind === 'tes') sub = done ? 'Mini tes selesai' : 'Soal campuran dari fase ini';
    else if (done) sub = story ? 'Materi · cerita · latihan ✓' : 'Materi · latihan ✓';
    else if (stage === 'cerita') sub = `Lanjut: cerita "${story?.title ?? ''}"`;
    else if (stage === 'latihan' && state.basicsDone[m.id]) sub = 'Lanjut: latihan';
    else
      sub = `${isKanji ? 'Kanji' : 'Huruf'} ${chars}${m.wordIds.length ? ` + ${m.wordIds.length} kosakata` : ''} · materi → ${story ? 'cerita → ' : ''}latihan`;
    const go = () => {
      if (m.kind === 'tes' || stage === 'materi' || done) return router.push(`/materi/${m.id}`);
      if (stage === 'cerita' && story) return router.push({ pathname: '/cerita/[id]', params: { id: story.id, m: m.id } });
      return router.push({ pathname: '/latihan/[id]', params: { id: m.id, pertemuan: '1' } });
    };
    steps.push({
      title: meetingTitle(content, m),
      sub,
      done,
      lock: done
        ? ''
        : waitPrev
          ? `Terbuka setelah ${meetingTitle(content, prevInList!).split(' · ')[0]} selesai.`
          : lock.locked && !lock.reason.startsWith('Energi habis')
            ? `${lock.reason}.`
            : '',
      go,
    });
  });
  if (firstDay && current) {
    steps.push({
      title: 'Flashcard interaktif',
      sub: 'Mulai besok · dibuat dari latihanmu hari ini',
      done: false,
      lock: 'Flashcard mulai besok. Soal yang kamu kerjakan hari ini jadi flashcard besok.',
      go: () => {},
    });
  }
  const nowStep = steps.find((s) => !s.done && !s.lock);

  return (
    <ScreenTemplate edges={['top']} gap={space.md} wide>
      <HomeHeader dateLabel={tanggalPanjang()} greeting={sapaan()} streak={streak(state)} onSettings={() => router.push('/pengaturan')} />

      {/* v8 · Paket B: desktop = kiri (hari ini) · kanan (peta belajar); HP = satu kolom seperti biasa */}
      <Columns>
        <Column flex={1.15}>
          {USER_TEST ? (
            <UserTestFlowCard />
          ) : (
            <>
              {days !== null && days >= 0 ? (
                <View style={styles.pill2}>
                  <Text variant="small" tone="blue" style={styles.pill2Text}>
                    📅 {days} hari menuju JFT-Basic
                  </Text>
                </View>
              ) : null}

              <EnergyPill
                left={energy}
                max={energyMax(state)}
                onPress={Number.isFinite(energy) ? () => router.push('/premium') : undefined}
              />

              <TodayCard
                label={`FLASHCARD HARI INI · TAHAP ${level}`}
                title={today.title}
                text={today.text}
                ring={ring}
                action={today.button ? { title: today.button, onPress: () => router.push('/flashcard') } : undefined}
              />

              {!hasCards ? (
                <Surface row gap={12} style={styles.welcome}>
                  <Image source={studyWoman} style={styles.welcomePic} resizeMode="contain" accessibilityIgnoresInvertColors />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text variant="bodyBold">Selamat datang di Monogatari!</Text>
                    <Text variant="small" tone="muted">
                      Target hari ini {MEETINGS_PER_DAY} pertemuan. Mulai dari pertemuan 1: kenalan dengan{' '}
                      {content.meetings[0]?.kanaIds.length ?? 0} huruf hiragana pertama.
                    </Text>
                  </View>
                </Surface>
              ) : null}

              {current || meetings.length ? (
                <>
                  <View style={styles.targetRow}>
                    <Text variant="label" style={{ flex: 1 }}>
                      TARGET HARI INI · {doneCount} DARI {MEETINGS_PER_DAY} PERTEMUAN
                      {ENERGY_ENABLED ? (Number.isFinite(energy) ? ` · ⚡ ${energy} ENERGI` : ' · ⚡ TANPA BATAS') : ''}
                    </Text>
                    <View style={styles.dots}>
                      {Array.from({ length: MEETINGS_PER_DAY }, (_, i) => (
                        <View key={i} style={[styles.dot, i < doneCount && styles.dotOn]} />
                      ))}
                    </View>
                  </View>
                  {steps.map((st, i) => (
                    <StepRow
                      key={`${i}-${st.title}`}
                      index={i + 1}
                      title={st.title}
                      subtitle={st.sub}
                      done={st.done}
                      locked={!!st.lock}
                      now={st === nowStep}
                      onPress={st.lock ? () => toast(st.lock) : st.go}
                    />
                  ))}
                  {targetMet ? (
                    <Surface tone="success">
                      <Text variant="bodyBold" tone="green">
                        🎉 Target hari ini tercapai
                      </Text>
                      <Text variant="small" tone="muted">
                        {MEETINGS_PER_DAY} pertemuan selesai. Besok mulai dengan flashcard interaktif, lalu {MEETINGS_PER_DAY} pertemuan
                        berikutnya.
                      </Text>
                    </Surface>
                  ) : null}
                </>
              ) : (
                <Surface tone="warning">
                  <Text variant="small">
                    Semua pertemuan di versi ini sudah selesai. Terus ulang flashcard dan coba di tab Simulasi Tes.
                  </Text>
                </Surface>
              )}
            </>
          )}
        </Column>
        <Column>
          <Text variant="h1" style={styles.mt}>
            Peta belajar
          </Text>
          <PhaseGrid phases={PHASES} current={currentPhase} />

          {content.meetings.map((m, i) => {
            const showPhase = i === 0 || content.meetings[i - 1].phase !== m.phase;
            const done = !!state.meetingsDone[m.id];
            const prev = i > 0 ? content.meetings[i - 1] : undefined;
            const open = done || !prev || !!state.meetingsDone[prev.id];
            const isNow = m.id === current?.id;
            const story = storyForMeeting(content, m.id);
            const firstChar = content.kana[m.kanaIds[0]]?.char;
            if (USER_TEST) {
              // mode uji coba: hanya Pertemuan 1 yang bisa dibuka
              const isTest = m.id === UT_MEETING_ID;
              const testDone = isTest && utStep >= 6;
              return (
                <Fragment key={m.id}>
                  {showPhase ? (
                    <Text variant="label" style={styles.ch}>
                      {phaseHeading(m.phase)}
                    </Text>
                  ) : null}
                  <ListRow
                    badge={testDone ? '✓' : m.kind === 'tes' ? '試' : (firstChar ?? m.code)}
                    title={meetingTitle(content, m)}
                    subtitle={
                      !isTest
                        ? 'Terkunci di versi uji coba'
                        : testDone
                          ? `Selesai · ${Object.keys(state.cards).length} kartu dibuat`
                          : 'Sedang dicoba · materi → cerita → latihan'
                    }
                    status={testDone ? 'done' : isTest ? 'current' : 'locked'}
                    onPress={
                      !isTest
                        ? () => toast(UT_UNAVAILABLE)
                        : testDone
                          ? () => router.push(`/materi/${m.id}`)
                          : () => router.push(stepHref(utStep, content))
                    }
                  />
                </Fragment>
              );
            }
            return (
              <Fragment key={m.id}>
                {showPhase ? (
                  <Text variant="label" style={styles.ch}>
                    {phaseHeading(m.phase)}
                  </Text>
                ) : null}
                <ListRow
                  badge={done ? '✓' : m.kind === 'tes' ? '試' : (firstChar ?? m.code)}
                  title={meetingTitle(content, m)}
                  subtitle={m.kind === 'tes' ? 'Mini tes' : `Materi dasar · ${story ? `cerita "${story.title}" · ` : ''}latihan`}
                  status={done ? 'done' : isNow ? 'current' : open ? 'open' : 'locked'}
                  onPress={open ? () => router.push(`/materi/${m.id}`) : () => toast('Selesaikan pertemuan sebelumnya dulu.')}
                />
              </Fragment>
            );
          })}
          <Text variant="small" tone="faint" align="center" style={styles.mt}>
            Setiap pertemuan: materi dasar → cerita → latihan. Maksimal {MEETINGS_PER_DAY} pertemuan per hari, berurutan.
          </Text>
        </Column>
      </Columns>
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  ch: { marginTop: 8 },
  mt: { marginTop: 12 },
  pill2: { alignSelf: 'flex-start', backgroundColor: colors.blueSoft2, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 7 },
  pill2Text: { fontWeight: '700' },
  welcome: { alignItems: 'center' },
  targetRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  dots: { flexDirection: 'row', gap: 5 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.line2 },
  dotOn: { backgroundColor: colors.red },
  welcomePic: { width: 64, height: 64 },
});