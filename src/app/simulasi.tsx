// LAYAR SIMULASI — v7 (seperti ujian CBT JFT-Basic).
//   /simulasi?set=<id>          → pengantar paket, lalu soal
//   /simulasi?set=<id>&hasil=1  → hasil terakhir paket itu
//
// Aturan v7:
//   1. BAGIAN DIKUNCI: navigasi hanya di dalam bagian yang sedang dikerjakan. Saat pindah bagian
//      muncul konfirmasi "Tutup Bagian X?"; setelah itu jawaban bagian tersebut tidak bisa diubah.
//   2. KUOTA HARIAN: Premium 3×/hari, gratis / tiket 2×/hari (lib/simRules.ts). Reset 00.00.
//   3. 1 SIMULASI DALAM 1 WAKTU: sesi aktif disimpan (services/simSession.ts). Paket lain tidak bisa
//      dimulai sebelum sesi itu dikumpulkan / diakhiri. Waktu tetap berjalan walau aplikasi ditutup.
//   4. Hak mulai tetap dari simulationAccess: Premium · gratis 1× · 1 tiket terpakai saat "Mulai".
//   5. Tandai ragu (flag) per soal; nomor soal yang belum dijawab terlihat di navigator.

import { Button, Icon, Surface, Text, type IconName } from '@/components/atoms';
import { TopBar } from '@/components/molecules';
import { ExamResult, QuestionCard } from '@/components/organisms';
import { ScreenTemplate, SessionTemplate } from '@/components/templates';
import { rupiah, TICKET_PRICE } from '@/config/pricing';
import { useContent } from '@/hooks/useContent';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { scoreAttempt, type AttemptResult } from '@/lib/exam';
import { displayNumbers, resetIn, secondsLeft, sectionIndexes, simDailyLimit, simsLeftToday } from '@/lib/simRules';
import { speakJa } from '@/lib/speech';
import { endSimSession, startSimSession, updateSimSession, useSimSession, type SimSession } from '@/services/simSession';
import { useApp } from '@/store/AppStore';
import { isPremium, questionSetsFor, simulationAccess } from '@/store/selectors';
import { colors, fonts } from '@/theme/index';
import type { QuestionSet } from '@/types/content';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

type Sheet = null | { kind: 'close-section' } | { kind: 'submit' };

export default function SimulasiScreen() {
  useStudyTimer();
  const params = useLocalSearchParams<{ set?: string; hasil?: string }>();
  const { state, saveAttempt, spendTicket } = useApp();
  const { content } = useContent();
  const { session, ready } = useSimSession();
  const sets = questionSetsFor(content, 'JFT');
  const set: QuestionSet | undefined = sets.find((s) => s.id === params.set) ?? sets[0];
  const premium = isPremium(state);
  const [result, setResult] = useState<AttemptResult | null>(null);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/tes'));

  // sesi yang paketnya sudah tidak ada (dihapus admin) → dibersihkan
  useEffect(() => {
    if (ready && session && !sets.some((s) => s.id === session.setId)) endSimSession();
  }, [ready, session, sets]);

  if (!set) {
    return (
      <ScreenTemplate header={<TopBar title="Simulasi" onBack={close} />}>
        <Surface tone="warning">
          <Text>Paket simulasi JFT-Basic belum tersedia.</Text>
        </Surface>
      </ScreenTemplate>
    );
  }

  // ----- hasil baru saja dikumpulkan -----
  if (result) {
    return (
      <ScreenTemplate
        header={<TopBar title={`Hasil · ${set.title}`} onBack={() => router.dismissTo('/tes')} backIcon="close" />}
        footer={<Button title="Selesai" kind="secondary" onPress={() => router.dismissTo('/tes')} />}>
        <ExamResult result={result} questions={set.questions} premium={premium} onUpgrade={() => router.push('/premium')} />
      </ScreenTemplate>
    );
  }

  // ----- hasil terakhir paket (dari daftar paket) -----
  if (params.hasil === '1') {
    const last = state.attempts.find((a) => a.questionSetId === set.id);
    return (
      <ScreenTemplate
        header={<TopBar title={`Hasil · ${set.title}`} onBack={close} backIcon="close" />}
        footer={<Button title="Kembali" kind="secondary" onPress={close} />}>
        {last ? (
          <ExamResult result={last} questions={set.questions} premium={premium} onUpgrade={() => router.push('/premium')} />
        ) : (
          <Text tone="muted">Paket ini belum pernah dikerjakan.</Text>
        )}
      </ScreenTemplate>
    );
  }

  if (!ready) return <ScreenTemplate header={<TopBar title="Simulasi" onBack={close} />}><Text tone="muted">Memuat…</Text></ScreenTemplate>;

  // ----- ada simulasi lain yang masih berjalan -----
  if (session && session.setId !== set.id) {
    const other = sets.find((s) => s.id === session.setId);
    return (
      <OtherSessionScreen
        session={session}
        other={other}
        onContinue={() => router.replace({ pathname: '/simulasi', params: { set: session.setId } })}
        onEnd={() => {
          if (other) saveAttempt(scoreAttempt(other, session.answers));
          endSimSession();
        }}
        onBack={close}
      />
    );
  }

  // ----- sedang mengerjakan paket ini -----
  if (session && session.setId === set.id) {
    return (
      <Running
        set={set}
        session={session}
        onClose={close}
        onSubmit={(answers) => {
          const r = scoreAttempt(set, answers);
          saveAttempt(r);
          endSimSession();
          setResult(r);
        }}
      />
    );
  }

  // ----- pengantar -----
  return <Intro set={set} onBack={close} spendTicket={spendTicket} />;
}

// =====================================================================
function Intro({ set, onBack, spendTicket }: { set: QuestionSet; onBack: () => void; spendTicket: () => boolean }) {
  const { state } = useApp();
  const { session } = useSimSession();
  const access = simulationAccess(state);
  const limit = simDailyLimit(state);
  const left = simsLeftToday(state, session);
  const perSection = sectionIndexes(set).map((idxs, i) => ({ name: set.sections[i], n: idxs.length }));

  if (left <= 0) {
    return (
      <ScreenTemplate header={<TopBar title={set.title} onBack={onBack} />}>
        <Surface gap={8} style={styles.centerBox}>
          <View style={[styles.bigIcon, { backgroundColor: colors.blueSoft }]}>
            <Icon name="time-outline" size={28} color={colors.blue} />
          </View>
          <Text variant="h2" align="center">Kuota simulasi hari ini habis</Text>
          <Text tone="muted" align="center">
            Kamu sudah memakai {limit} dari {limit} simulasi hari ini. Kuota terisi lagi pukul 00.00 (± {resetIn()} lagi).
          </Text>
        </Surface>
        <Button title="Kembali" kind="secondary" onPress={onBack} />
      </ScreenTemplate>
    );
  }

  if (access === 'none') {
    return (
      <ScreenTemplate header={<TopBar title={set.title} onBack={onBack} />}>
        <Surface gap={6}>
          <Text variant="h3">Butuh 1 tiket</Text>
          <Text variant="small" tone="muted">
            Simulasi gratis sudah dipakai. 1 tiket ({rupiah(TICKET_PRICE)}) = 1 kali simulasi penuh. Premium: simulasi tanpa tiket + pembahasan.
          </Text>
        </Surface>
        <Button title={`Beli tiket · mulai ${rupiah(TICKET_PRICE)}`} onPress={() => router.replace({ pathname: '/tiket', params: { dari: 'simulasi' } })} />
        <Button title="Lihat Premium" kind="secondary" onPress={() => router.replace('/premium')} />
      </ScreenTemplate>
    );
  }

  const rules: { icon: IconName; text: string }[] = [
    { icon: 'lock-closed-outline', text: 'Bagian yang sudah ditutup tidak bisa dibuka lagi.' },
    { icon: 'phone-portrait-outline', text: 'Hanya 1 simulasi aktif per akun dalam satu waktu.' },
    { icon: 'time-outline', text: 'Waktu tetap berjalan walau aplikasi ditutup.' },
    { icon: 'calendar-outline', text: `Memakai 1 kuota hari ini (sisa ${left} dari ${limit}).` },
  ];

  const start = () => {
    if (access === 'ticket' && !spendTicket()) {
      router.replace({ pathname: '/tiket', params: { dari: 'simulasi' } });
      return;
    }
    const now = Date.now();
    startSimSession({
      setId: set.id,
      startedAt: new Date(now).toISOString(),
      deadline: new Date(now + set.minutes * 60_000).toISOString(),
      answers: set.questions.map(() => null),
      flags: [],
      section: 0,
      pos: 0,
      via: access,
    });
  };

  return (
    <ScreenTemplate
      header={<TopBar title={set.title} onBack={onBack} backIcon="close" />}
      footer={<Button title={`Mulai simulasi · ${set.minutes} menit${access === 'ticket' ? ' · 1 tiket' : ''}`} onPress={start} />}>
      <View style={styles.stats}>
        {[
          [String(set.questions.length), 'soal'],
          [String(set.minutes), 'menit'],
          [String(set.sections.length), 'bagian'],
        ].map(([n, t], i) => (
          <View key={t} style={[styles.stat, i > 0 && styles.statBorder]}>
            <Text variant="h2">{n}</Text>
            <Text variant="small" tone="muted">{t}</Text>
          </View>
        ))}
      </View>

      <Surface gap={0} padding={0}>
        {perSection.map((x, i) => (
          <View key={x.name} style={[styles.secRow, i < perSection.length - 1 && styles.rowBorder]}>
            <View style={styles.secNum}>
              <Text variant="bodyBold" style={{ color: '#FFFFFF' }}>{i + 1}</Text>
            </View>
            <Text variant="bodyBold" style={{ flex: 1 }}>{x.name}</Text>
            <Text variant="small" tone="muted">{x.n} soal</Text>
          </View>
        ))}
      </Surface>

      <View style={styles.rules}>
        <Text variant="label" style={{ color: colors.kotobaText }}>ATURAN SEPERTI UJIAN ASLI</Text>
        {rules.map((r) => (
          <View key={r.text} style={styles.rule}>
            <Icon name={r.icon} size={18} color={colors.kotobaText} />
            <Text variant="small" style={{ flex: 1, color: colors.ink }}>{r.text}</Text>
          </View>
        ))}
      </View>

      <Text variant="small" tone="faint" align="center">
        {access === 'ticket'
          ? `Sisa tiket: ${state.entitlements.tickets}. 1 tiket terpakai saat kamu menekan Mulai.`
          : access === 'free'
            ? 'Simulasi gratis 1 kali. Jatah terpakai setelah jawaban dikumpulkan.'
            : 'Termasuk Premium: tanpa tiket.'}
      </Text>
    </ScreenTemplate>
  );
}

// =====================================================================
function Running({
  set,
  session,
  onClose,
  onSubmit,
}: {
  set: QuestionSet;
  session: SimSession;
  onClose: () => void;
  onSubmit: (answers: (number | null)[]) => void;
}) {
  const sections = useMemo(() => sectionIndexes(set), [set]);
  const numbers = useMemo(() => displayNumbers(set), [set]);
  const b = Math.min(session.section, sections.length - 1);
  const idxs = sections[b] ?? [];
  const pos = Math.min(session.pos, Math.max(0, idxs.length - 1));
  const qIndex = idxs[pos];
  const q = set.questions[qIndex];
  const lastSection = b >= sections.length - 1;
  const lastInSection = pos >= idxs.length - 1;

  const [choice, setChoice] = useState<number | null>(session.answers[qIndex] ?? null);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [, setTick] = useState(0);
  const submitted = useRef(false);
  const left = secondsLeft(session);

  const submit = useCallback(() => {
    if (submitted.current) return;
    submitted.current = true;
    onSubmit(session.answers);
  }, [onSubmit, session.answers]);

  // detik berjalan; waktu habis → otomatis dikumpulkan
  useEffect(() => {
    if (left <= 0) {
      submit();
      return;
    }
    const t = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [left, submit]);

  // pindah soal → pilihan mengikuti jawaban tersimpan
  useEffect(() => {
    setChoice(session.answers[qIndex] ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qIndex]);

  if (!q) return null;

  const goTo = (p: number) => updateSimSession({ pos: p });
  const pending = choice !== null && choice !== session.answers[qIndex];
  const flagged = session.flags.includes(qIndex);
  const saveAnswer = () => {
    if (choice === null) return;
    const answers = session.answers.map((v, j) => (j === qIndex ? choice : v));
    updateSimSession({ answers, pos: lastInSection ? pos : pos + 1 });
  };
  const toggleFlag = () =>
    updateSimSession({ flags: flagged ? session.flags.filter((f) => f !== qIndex) : [...session.flags, qIndex] });

  const unansweredHere = idxs.filter((i) => session.answers[i] === null);
  const flaggedHere = idxs.filter((i) => session.flags.includes(i));
  const unansweredAll = session.answers.filter((a) => a === null).length;
  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');

  const subheader = (
    <View style={{ gap: 10 }}>
      <View style={styles.track}>
        {set.sections.map((name, i) => {
          const locked = i < b;
          const now = i === b;
          return (
            <View key={name} style={[styles.trackItem, locked && styles.trackLocked, now && styles.trackNow]}>
              {locked ? <Icon name="lock-closed" size={11} color={colors.ink3} /> : null}
              <Text style={[styles.trackText, now && { color: '#FFFFFF' }, locked && { color: colors.ink3 }]} numberOfLines={1}>
                {i + 1} {name.split(' ')[0]}
              </Text>
            </View>
          );
        })}
      </View>
      <View style={styles.nums}>
        {idxs.map((i, p) => {
          const answered = session.answers[i] !== null;
          const cur = p === pos;
          return (
            <Pressable
              key={i}
              onPress={() => goTo(p)}
              style={[styles.num, answered && styles.numDone, cur && styles.numCur]}
              accessibilityRole="button"
              accessibilityLabel={`Soal ${numbers[i]}${answered ? ', sudah dijawab' : ''}${session.flags.includes(i) ? ', ditandai' : ''}`}>
              <Text style={[styles.numText, answered && { color: '#FFFFFF' }, cur && { color: colors.red }]}>{numbers[i]}</Text>
              {session.flags.includes(i) ? <View style={styles.flagDot} /> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  const primary = pending ? (
    <Button title="Jawab" onPress={saveAnswer} style={{ flex: 1 }} />
  ) : lastInSection ? (
    lastSection ? (
      <Button title="Kumpulkan" kind="dark" onPress={() => setSheet({ kind: 'submit' })} style={{ flex: 1 }} />
    ) : (
      <Button title="Tutup bagian ›" kind="dark" onPress={() => setSheet({ kind: 'close-section' })} style={{ flex: 1 }} />
    )
  ) : (
    <Button
      title={session.answers[qIndex] === null ? 'Lewati ›' : 'Berikutnya ›'}
      kind={session.answers[qIndex] === null ? 'secondary' : 'primary'}
      onPress={() => goTo(pos + 1)}
      style={{ flex: 1 }}
    />
  );

  return (
    <>
      <SessionTemplate
        title={`Bagian ${b + 1} dari ${set.sections.length} · ${set.sections[b]}`}
        onClose={onClose}
        right={
          <View style={[styles.timer, left < 60 && { backgroundColor: colors.red }]}>
            <Icon name="time-outline" size={15} color="#FFFFFF" />
            <Text style={styles.timerText} accessibilityLabel={`Sisa waktu ${mm} menit ${ss} detik`}>{mm}:{ss}</Text>
          </View>
        }
        subheader={subheader}
        footer={
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button title="‹" kind="secondary" fullWidth={false} disabled={pos === 0} onPress={() => goTo(pos - 1)} />
            <Pressable onPress={toggleFlag} style={[styles.flagBtn, flagged && styles.flagBtnOn]} accessibilityRole="button" accessibilityLabel={flagged ? 'Hapus tanda' : 'Tandai soal'}>
              <Icon name={flagged ? 'flag' : 'flag-outline'} size={18} color={colors.orange} />
              <Text variant="bodyBold" style={{ color: flagged ? colors.orange : colors.ink }}>Tandai</Text>
            </Pressable>
            {primary}
          </View>
        }>
        <Text variant="small" tone="muted">
          Soal {numbers[qIndex]} dari {set.questions.length} · {pos === 0 ? 'soal pertama bagian ini' : `${pos + 1}/${idxs.length} di bagian ini`}
        </Text>
        <QuestionCard
          prompt={q.prompt}
          textJp={q.textJp}
          audioText={q.audioText}
          options={q.options}
          selected={choice}
          onSelect={setChoice}
          onPlayAudio={q.audioText ? () => speakJa(q.audioText!) : undefined}
        />
      </SessionTemplate>

      <Modal visible={!!sheet} transparent animationType="slide" onRequestClose={() => setSheet(null)} statusBarTranslucent>
        <View style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setSheet(null)} accessibilityLabel="Tutup" />
          <View style={styles.sheet}>
            <View style={styles.grab} />
            <View style={[styles.bigIcon, { backgroundColor: colors.redSoft }]}>
              <Icon name={sheet?.kind === 'submit' ? 'checkmark-done' : 'lock-closed'} size={26} color={colors.red} />
            </View>
            <Text variant="h2" style={{ marginTop: 12 }}>
              {sheet?.kind === 'submit' ? 'Kumpulkan jawaban?' : `Tutup Bagian ${b + 1}?`}
            </Text>
            <Text tone="muted" style={{ marginTop: 4 }}>
              {sheet?.kind === 'submit'
                ? unansweredAll > 0
                  ? `Masih ada ${unansweredAll} soal kosong. Setelah dikumpulkan, nilai langsung dihitung.`
                  : 'Semua soal sudah dijawab. Nilai langsung dihitung setelah dikumpulkan.'
                : `Setelah lanjut ke Bagian ${b + 2} · ${set.sections[b + 1] ?? ''}, jawaban Bagian ${b + 1} dikunci dan tidak bisa diubah lagi.`}
            </Text>
            {sheet?.kind === 'close-section' && (unansweredHere.length > 0 || flaggedHere.length > 0) ? (
              <View style={styles.warnBox}>
                <Text variant="small" style={{ fontFamily: fonts.extrabold, color: colors.orange }}>
                  {unansweredHere.length} soal belum dijawab{flaggedHere.length ? ` · ${flaggedHere.length} ditandai` : ''}
                </Text>
                <View style={styles.warnChips}>
                  {unansweredHere.map((i) => (
                    <Pressable
                      key={`u${i}`}
                      onPress={() => {
                        setSheet(null);
                        goTo(idxs.indexOf(i));
                      }}
                      style={styles.warnChip}>
                      <Text variant="small" style={{ fontFamily: fonts.bold }}>{numbers[i]}</Text>
                    </Pressable>
                  ))}
                  {flaggedHere.map((i) => (
                    <Pressable
                      key={`f${i}`}
                      onPress={() => {
                        setSheet(null);
                        goTo(idxs.indexOf(i));
                      }}
                      style={styles.warnChip}>
                      <Icon name="flag" size={12} color={colors.orange} />
                      <Text variant="small" style={{ fontFamily: fonts.bold, color: colors.orange }}>{numbers[i]}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : null}
            <View style={styles.sheetActions}>
              <View style={{ flex: 1 }}>
                <Button title="Periksa lagi" kind="secondary" onPress={() => setSheet(null)} />
              </View>
              <View style={{ flex: 1 }}>
                <Button
                  title={sheet?.kind === 'submit' ? 'Kumpulkan' : 'Kunci & lanjut'}
                  onPress={() => {
                    const k = sheet?.kind;
                    setSheet(null);
                    if (k === 'submit') submit();
                    else updateSimSession({ section: b + 1, pos: 0 });
                  }}
                />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

// =====================================================================
function OtherSessionScreen({
  session,
  other,
  onContinue,
  onEnd,
  onBack,
}: {
  session: SimSession;
  other: QuestionSet | undefined;
  onContinue: () => void;
  onEnd: () => void;
  onBack: () => void;
}) {
  const left = secondsLeft(session);
  const started = new Date(session.startedAt);
  const hh = String(started.getHours()).padStart(2, '0');
  const mi = String(started.getMinutes()).padStart(2, '0');
  return (
    <ScreenTemplate header={<TopBar title="Simulasi" onBack={onBack} />}>
      <Surface gap={8} style={styles.centerBox}>
        <View style={[styles.bigIcon, { backgroundColor: colors.blueSoft }]}>
          <Icon name="time-outline" size={28} color={colors.blue} />
        </View>
        <Text variant="h2" align="center">Masih ada simulasi yang berjalan</Text>
        <Text tone="muted" align="center">
          Satu akun hanya bisa menjalankan 1 simulasi dalam satu waktu. Selesaikan atau akhiri dulu sebelum mulai paket lain.
        </Text>
      </Surface>
      <Surface row gap={12}>
        <View style={[styles.bigIcon, { width: 44, height: 44, backgroundColor: colors.greenSoft }]}>
          <Icon name="document-text-outline" size={20} color={colors.green} />
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="bodyBold">{other?.title ?? 'Simulasi'}</Text>
          <Text variant="small" tone="muted">
            Bagian {session.section + 1} · dimulai {hh}.{mi} · sisa {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
          </Text>
        </View>
      </Surface>
      <Button title="Lanjutkan simulasi itu" onPress={onContinue} />
      <Button title="Akhiri & hitung nilai" kind="secondary" onPress={onEnd} />
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  centerBox: { alignItems: 'center', paddingVertical: 20 },
  bigIcon: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  stats: { flexDirection: 'row', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 18, paddingVertical: 12 },
  stat: { flex: 1, alignItems: 'center' },
  statBorder: { borderLeftWidth: 1, borderLeftColor: colors.line },
  secRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 15, paddingVertical: 12 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.line },
  secNum: { width: 30, height: 30, borderRadius: 10, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center' },
  rules: { backgroundColor: colors.kotobaSoft, borderRadius: 18, padding: 14, gap: 10 },
  rule: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  timer: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.navy, borderRadius: 99, paddingHorizontal: 11, paddingVertical: 6 },
  timerText: { fontFamily: fonts.extrabold, fontSize: 14, color: '#FFFFFF' },
  track: { flexDirection: 'row', gap: 4 },
  trackItem: {
    flex: 1,
    height: 30,
    borderRadius: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingHorizontal: 3,
  },
  trackLocked: { backgroundColor: colors.muted, borderColor: colors.muted },
  trackNow: { backgroundColor: colors.navy, borderColor: colors.navy },
  trackText: { fontFamily: fonts.extrabold, fontSize: 11, color: colors.ink2 },
  nums: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  num: {
    width: 40,
    height: 36,
    borderRadius: 11,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numDone: { backgroundColor: colors.navy, borderColor: colors.navy },
  numCur: { backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: colors.red },
  numText: { fontFamily: fonts.extrabold, fontSize: 14, color: colors.ink2 },
  flagDot: { position: 'absolute', top: -5, right: -4, width: 13, height: 13, borderRadius: 7, backgroundColor: colors.orange, borderWidth: 2, borderColor: colors.paper },
  flagBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.line2,
    backgroundColor: '#FFFFFF',
    minHeight: 52,
  },
  flagBtnOn: { borderColor: colors.orange, backgroundColor: colors.warningSoft },
  backdrop: { flex: 1, backgroundColor: 'rgba(17,19,28,0.48)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.paper,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 30,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  grab: { width: 40, height: 5, borderRadius: 3, backgroundColor: colors.line2, alignSelf: 'center', marginBottom: 14 },
  warnBox: { marginTop: 14, backgroundColor: colors.warningSoft, borderRadius: 16, padding: 12, gap: 8 },
  warnChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  warnChip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#FFFFFF', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6 },
  sheetActions: { flexDirection: 'row', gap: 10, marginTop: 18 },
});