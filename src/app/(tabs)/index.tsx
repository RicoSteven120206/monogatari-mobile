import { Surface, Text } from '@/components/atoms';
import { ListRow, PhaseGrid, StepRow } from '@/components/molecules';
import { HomeHeader, TodayCard } from '@/components/organisms';
import { ScreenTemplate } from '@/components/templates';
import { PHASE_TITLE } from '@/data/content';
import { useContent } from '@/hooks/useContent';
import { useToast } from '@/hooks/useToast';
import { sapaan, tanggalPanjang } from '@/lib/date';
import { FC_MAX_COMEBACK, FC_MIN } from '@/lib/flashQueue';
import { useApp } from '@/store/AppStore';
import {
  dailyRing,
  daysToExam,
  flashStatus,
  helpLevel,
  materialSlotsLeft,
  meetingLock,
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
  { title: 'Fase 3', sub: '+ Kanji' },
];

const studyWoman = require('../../../assets/img/study_woman.webp');

/** Isi kartu navy sesuai status flashcard (teks sama dengan APK & prototype v0.3). */
function todayContent(fc: FlashStatus): { title: string; text: string; button?: string } {
  switch (fc.kind) {
    case 'none':
      return { title: 'Belum ada kartu', text: 'Kartu pertamamu dibuat setelah materi dan latihan hari ini.' };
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
  const { state } = useApp();
  const { content } = useContent();
  const toast = useToast();
  const { profile } = state;

  const fc = flashStatus(state, content);
  const today = todayContent(fc);
  const ring = dailyRing(state, content);
  const level = helpLevel(state);
  const hasCards = Object.keys(state.cards).length > 0;
  const days = profile.premium ? daysToExam(state) : null;

  const current = nextMeeting(state, content);
  const session = sessionMeeting(state, content);
  const currentPhase = current ? current.phase - 1 : undefined;

  // ----- langkah sesi hari ini -----
  const steps = (() => {
    if (!session) return [];
    const done = !!state.meetingsDone[session.id];
    const lock = meetingLock(state, content, session);
    const story = storyForMeeting(content, session.id);
    const isKanji = session.kanaIds.some((id) => content.kana[id]?.script === 'kanji');
    const chars = session.kanaIds.map((id) => content.kana[id]?.char).filter(Boolean).join(isKanji ? '・' : '');
    const list: { title: string; sub: string; done: boolean; lock: string; go: () => void }[] = [
      {
        title: session.kind === 'tes' ? session.title : 'Baca materi & latihan',
        sub:
          session.kind === 'tes'
            ? 'Soal campuran dari fase ini'
            : `${isKanji ? 'Kanji baru' : 'Huruf baru'} ${chars}${session.wordIds.length ? ` + ${session.wordIds.length} kata` : ''} · latihan singkat`,
        done,
        lock: !done && lock.locked ? lock.reason : '',
        go: () => router.push(`/materi/${session.id}`),
      },
    ];
    if (story) {
      list.push({
        title: 'Baca cerita',
        sub: `${story.title} · Part ${story.part}`,
        done: !!state.storiesDone[story.id],
        lock: done ? '' : 'Selesaikan materi dulu ya.',
        go: () => router.push(`/cerita/${story.id}`),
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
          <Text variant="small" tone="blue" style={styles.pill2Text}>📅 {days} hari menuju {profile.exam === 'JFT' ? 'JFT-Basic' : 'JLPT N4'}</Text>
        </View>
      ) : null}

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
            SESI HARI INI · {session.kind === 'tes' ? 'MINI TES' : `PERTEMUAN ${meetingNo(content, session)}`} · {materialSlotsLeft(state)} SLOT MATERI TERSISA
          </Text>
          {steps.map((s, i) => (
            <StepRow
              key={s.title}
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
            Semua pertemuan di versi ini sudah selesai. Terus ulang flashcard dan coba simulasi di tab Tes.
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
                FASE {m.phase} · {(PHASE_TITLE[m.phase] ?? '').toUpperCase()}
              </Text>
            ) : null}
            <ListRow
              badge={done ? '✓' : m.kind === 'tes' ? '試' : firstChar ?? m.code}
              title={meetingTitle(content, m)}
              subtitle={story ? `Cerita: ${story.title}` : m.kind === 'tes' ? 'Mini tes' : undefined}
              status={done ? 'done' : isNow ? 'current' : open ? 'open' : 'locked'}
              onPress={open ? () => router.push(`/materi/${m.id}`) : () => toast('Selesaikan pertemuan sebelumnya dulu.')}
            />
          </Fragment>
        );
      })}
      <Text variant="small" tone="faint" align="center" style={styles.mt}>
        Pertemuan berikutnya terbuka setelah pertemuan sebelumnya selesai.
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