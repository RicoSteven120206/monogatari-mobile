// TAB BELAJAR (Beranda) — tampilan mengikuti monogatari_2.apk:
//   1. kepala: tanggal, sapaan, 🔥 streak, ⚙ pengaturan
//   2. kartu navy "FLASHCARD HARI INI · TAHAP n" + cincin target harian (0/2)
//   3. "SESI HARI INI · PERTEMUAN n · x SLOT MATERI TERSISA" + langkah sesi
//   4. "Peta belajar": 3 fase + semua pertemuan
// Aturan (urutan flashcard → materi, batas 15/30 kartu, 2 pertemuan/hari) tetap dari selectors.ts.
// v5.2 (opsi B): jika login & online (useServerMode), Beranda diganti ServerHome:
// sesi hari ini dan jumlah kartu jatuh tempo diambil dari server.
// v6: - chip ⚡ energi (gratis 2/hari, premium tanpa batas)
//     - pop up free trial 7 hari setelah membuat akun (TrialOfferModal)
//     - SESI HARI INI: mulai hari kedua FLASHCARD selalu langkah pertama (wajib sebelum materi)
// v6.1: - energi di-hold (chip & label ⚡ tidak tampil)
//       - satu pertemuan = 1. Materi dasar → 2. Cerita → 3. Latihan (lihat meetingStage)
//       - hari pertama: materi dasar → cerita → latihan → kenalan dengan flashcard
//       - Fase 3 = Fase Lanjut (A1–A2)

import { Surface, Text } from '@/components/atoms';
import { EnergyPill, ListRow, PhaseGrid, StepRow } from '@/components/molecules';
import { HomeHeader, TodayCard, TrialOfferModal } from '@/components/organisms';
import { ScreenTemplate } from '@/components/templates';
import { ENERGY_ENABLED, TRIAL_DAYS } from '@/config/pricing';
import { phaseHeading } from '@/data/content';
import { useContent } from '@/hooks/useContent';
import { useServerMode } from '@/hooks/useServer';
import { useToast } from '@/hooks/useToast';
import { sapaan, tanggalPanjang } from '@/lib/date';
import { FC_MAX_COMEBACK, FC_MIN } from '@/lib/flashQueue';
import { ServerHome } from '@/screens/server/ServerHome';
import { useApp } from '@/store/AppStore';
import {
  dailyRing,
  daysToExam,
  energyLeft,
  energyMax,
  firstFlashcardReady,
  flashcardOwed,
  flashStatus,
  helpLevel,
  isFirstDayFlow,
  isPremium,
  meetingLock,
  meetingStage,
  nextMeeting,
  sessionMeeting,
  storyForMeeting,
  streak,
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
 * Isi kartu navy sesuai status flashcard (teks sama dengan APK & prototype v0.3).
 * v6: hari pertama → flashcard dikenalkan setelah materi, latihan, dan cerita.
 */
function todayContent(fc: FlashStatus, firstDay: boolean, firstReady: boolean, owed: boolean): { title: string; text: string; button?: string } {
  if (firstDay && fc.kind !== 'none') {
    return firstReady
      ? { title: 'Kenalan dengan flashcard 🎴', text: 'Materi & cerita hari ini selesai. Yuk lihat cara kerja flashcard, lalu ulang kartu pertamamu.', button: 'Kenalan dengan flashcard' }
      : { title: 'Kartu pertamamu sudah dibuat', text: 'Hari pertama: selesaikan materi dasar, cerita, dan latihannya dulu, lalu kamu dikenalkan dengan flashcard.' };
  }
  if (owed && fc.kind === 'done') {
    return { title: 'Ulang kartu pertemuan tadi', text: 'Selesaikan flashcard dulu sebelum membuka pertemuan berikutnya.', button: 'Mulai flashcard' };
  }
  switch (fc.kind) {
    case 'none':
      return { title: 'Belum ada kartu', text: 'Kartu pertamamu dibuat setelah materi dasar, cerita, dan latihan hari ini.' };
    case 'done':
      if (fc.mode === 'comeback' && fc.remaining > 0) {
        return {
          title: '✓ Cicilan hari ini beres',
          text: `Sisa ${fc.remaining} kartu tertunda dicicil besok (maks. ${FC_MAX_COMEBACK}/hari).${fc.hold ? ` Materi baru dibuka lagi setelah sisa ≤ ${FC_MIN} kartu.` : ''}`,
        };
      }
      if (fc.remaining > 0) {
        return { title: '✓ Flashcard hari ini beres', text: `${fc.remaining} kartu siap diulang lagi kalau mau.`, button: 'Ulang lagi' };
      }
      return { title: '✓ Flashcard hari ini beres', text: 'Kartu berikutnya muncul tepat saat ingatanmu mulai turun.' };
    case 'todo': {
      const { plan, minutes } = fc;
      const n = plan.sessionIds.length;
      const due = plan.dueIds.length;
      const early = plan.earlyIds.length;
      if (plan.mode === 'comeback') {
        if (due > FC_MAX_COMEBACK) {
          return {
            title: 'Selamat datang kembali! 👋',
            text: `Ada ${due} kartu tertunda. Hari ini cukup ${n} kartu, mulai dari yang paling rawan lupa. Sisanya dicicil.`,
            button: 'Mulai flashcard',
          };
        }
        return {
          title: 'Yuk lanjut lagi 👋',
          text: `Flashcard kemarin terlewat. ${due} kartu tertunda diulang hari ini${early ? ` + ${early} ulang lebih awal (minimal ${FC_MIN})` : ''}.`,
          button: 'Mulai flashcard',
        };
      }
      return {
        title: `${n} kartu hari ini`,
        text: early
          ? `${due} jatuh tempo + ${early} ulang lebih awal (minimal ${FC_MIN}) · ± ${minutes} menit`
          : `± ${minutes} menit · materi kemarin dan sebelumnya`,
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

  const fc = flashStatus(state, content);
  const firstDay = isFirstDayFlow(state);
  const firstReady = firstFlashcardReady(state, content);
  const owed = flashcardOwed(state, content);
  const today = todayContent(fc, firstDay, firstReady, owed);
  const ring = dailyRing(state, content);
  const level = helpLevel(state);
  const hasCards = Object.keys(state.cards).length > 0;
  const days = isPremium(state) ? daysToExam(state) : null;
  const energy = energyLeft(state);

  const current = nextMeeting(state, content);
  const session = sessionMeeting(state, content);
  const currentPhase = current ? current.phase - 1 : undefined;

  // ----- langkah sesi hari ini -----
  // v6.1: hari ke-2 dst. → Flashcard (wajib dulu) · Materi dasar · Cerita · Latihan
  //       hari pertama   → Materi dasar · Cerita · Latihan · Kenalan dengan flashcard
  const steps = (() => {
    if (!session) return [];
    const done = !!state.meetingsDone[session.id];
    const lock = meetingLock(state, content, session);
    const stage = meetingStage(state, content, session);
    const story = storyForMeeting(content, session.id);
    const isKanji = session.kanaIds.some((id) => content.kana[id]?.script === 'kanji');
    const chars = session.kanaIds.map((id) => content.kana[id]?.char).filter(Boolean).join(isKanji ? '・' : '');
    // kunci pertemuan (flashcard dulu, pertemuan sebelumnya, …) hanya berlaku sebelum mulai
    const meetingLocked = !done && stage === 'materi' && lock.locked && !lock.reason.startsWith('Energi habis') ? lock.reason : '';
    type Step = { title: string; sub: string; done: boolean; lock: string; go: () => void };
    const list: Step[] = [];

    const flashDone = fc.kind !== 'todo' && !owed;
    if (!firstDay && hasCards) {
      list.push({
        title: 'Flashcard',
        sub: flashDone ? 'Kartu hari ini sudah diulang' : `${today.title} · wajib sebelum materi`,
        done: flashDone,
        lock: '',
        go: () => router.push('/flashcard'),
      });
    }

    if (session.kind === 'tes') {
      list.push({
        title: session.title,
        sub: 'Soal campuran dari fase ini',
        done,
        lock: meetingLocked,
        go: () => router.push(`/materi/${session.id}`),
      });
    } else {
      const energyTag = ENERGY_ENABLED && !done && !state.unlocked[session.id] && Number.isFinite(energy) ? ' · ⚡1' : '';
      list.push({
        title: 'Materi dasar',
        sub: `${isKanji ? 'Kanji baru' : 'Huruf baru'} ${chars}${session.wordIds.length ? ` + ${session.wordIds.length} kosakata` : ''}${session.grammar?.length ? ` + ${session.grammar.length} pola kalimat` : ''}${energyTag}`,
        done: stage !== 'materi',
        lock: meetingLocked,
        go: () => router.push(`/materi/${session.id}`),
      });
      if (story) {
        list.push({
          title: 'Cerita',
          sub: `${story.title} · Part ${story.part}`,
          done: done || !!state.storiesDone[story.id],
          lock: meetingLocked || (stage === 'materi' ? 'Baca materi dasar dulu ya.' : ''),
          go: () => router.push({ pathname: '/cerita/[id]', params: { id: story.id, m: session.id } }),
        });
      }
      list.push({
        title: 'Latihan',
        sub: `Soal huruf, kosakata${story ? ' & cerita' : ''}`,
        done,
        lock: meetingLocked || (stage === 'materi' ? 'Baca materi dasar dulu ya.' : stage === 'cerita' ? 'Baca ceritanya dulu ya.' : ''),
        go: () => router.push({ pathname: '/latihan/[id]', params: { id: session.id, pertemuan: '1' } }),
      });
    }
    if (firstDay) {
      list.push({
        title: 'Kenalan dengan flashcard',
        sub: 'Cara kerja flashcard, lalu ulang kartu pertamamu',
        done: false,
        lock: firstReady ? '' : 'Selesaikan materi dasar, cerita, dan latihan dulu ya.',
        go: () => router.push('/flashcard'),
      });
    }
    return list;
  })();
  const nowStep = steps.find((s) => !s.done && !s.lock);

  return (
    <ScreenTemplate edges={['top']} gap={space.md}>
      <HomeHeader
        dateLabel={tanggalPanjang()}
        greeting={sapaan()}
        streak={streak(state)}
        onSettings={() => router.push('/pengaturan')}
      />

      {days !== null && days >= 0 ? (
        <View style={styles.pill2}>
          <Text variant="small" tone="blue" style={styles.pill2Text}>📅 {days} hari menuju JFT-Basic</Text>
        </View>
      ) : null}

      <EnergyPill left={energy} max={energyMax(state)} onPress={Number.isFinite(energy) ? () => router.push('/premium') : undefined} />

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
              Mulai dari pertemuan 1 di bawah. Hari ini kamu kenalan dengan {content.meetings[0]?.kanaIds.length ?? 0} huruf
              hiragana pertama.
            </Text>
          </View>
        </Surface>
      ) : null}

      {session ? (
        <>
          <Text variant="label" style={styles.ch}>
            SESI HARI INI · {session.kind === 'tes' ? 'MINI TES' : `PERTEMUAN ${meetingNo(content, session)}`}
            {session.level ? ` · ${session.level}` : ''}
            {ENERGY_ENABLED ? (Number.isFinite(energy) ? ` · ⚡ ${energy} ENERGI` : ' · ⚡ TANPA BATAS') : ''}
          </Text>
          {steps.map((s, i) => (
            <StepRow
              key={`${i}-${s.title}`}
              index={i + 1}
              title={s.title}
              subtitle={s.sub}
              done={s.done}
              locked={!!s.lock}
              now={s === nowStep}
              onPress={s.lock ? () => toast(s.lock) : s.go}
            />
          ))}
        </>
      ) : (
        <Surface tone="warning">
          <Text variant="small">
            Semua pertemuan di versi ini sudah selesai. Terus ulang flashcard dan coba di tab Simulasi Tes.
          </Text>
        </Surface>
      )}

      <Text variant="h1" style={styles.mt}>Peta belajar</Text>
      <PhaseGrid phases={PHASES} current={currentPhase} />

      {content.meetings.map((m, i) => {
        const showPhase = i === 0 || content.meetings[i - 1].phase !== m.phase;
        const done = !!state.meetingsDone[m.id];
        const prev = i > 0 ? content.meetings[i - 1] : undefined;
        const open = done || !prev || !!state.meetingsDone[prev.id];
        const isNow = m.id === current?.id;
        const story = storyForMeeting(content, m.id);
        const firstChar = content.kana[m.kanaIds[0]]?.char;
        return (
          <Fragment key={m.id}>
            {showPhase ? (
              <Text variant="label" style={styles.ch}>
                {phaseHeading(m.phase)}
              </Text>
            ) : null}
            <ListRow
              badge={done ? '✓' : m.kind === 'tes' ? '試' : firstChar ?? m.code}
              title={meetingTitle(content, m)}
              subtitle={m.kind === 'tes' ? 'Mini tes' : `Materi dasar · ${story ? `cerita "${story.title}" · ` : ''}latihan`}
              status={done ? 'done' : isNow ? 'current' : open ? 'open' : 'locked'}
              onPress={open ? () => router.push(`/materi/${m.id}`) : () => toast('Selesaikan pertemuan sebelumnya dulu.')}
            />
          </Fragment>
        );
      })}
      <Text variant="small" tone="faint" align="center" style={styles.mt}>
        Setiap pertemuan: materi dasar → cerita → latihan. Pertemuan berikutnya terbuka setelah pertemuan sebelumnya selesai.
      </Text>
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  ch: { marginTop: 8 },
  mt: { marginTop: 12 },
  pill2: { alignSelf: 'flex-start', backgroundColor: colors.blueSoft2, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 7 },
  pill2Text: { fontWeight: '700' },
  welcome: { alignItems: 'center' },
  welcomePic: { width: 64, height: 64 },
});