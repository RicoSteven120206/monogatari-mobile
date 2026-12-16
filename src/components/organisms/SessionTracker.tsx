import type { SessionStep, Stamp, TodaySession } from '@/store/progressSelectors';
import { colors, fonts, jpFont, radius, shadow } from '@/theme/index';
import type { ReactNode } from 'react';
import { Text as RNText, StyleSheet, View } from 'react-native';

// ---------- header ----------
export type FinishKind = 'flashcard' | 'pertemuan' | 'tes' | 'cerita';
const KIND_STYLE: Record<FinishKind, { bg: string; icon: string }> = {
  flashcard: { bg: colors.navy, icon: '覚' },
  pertemuan: { bg: colors.red, icon: '物' },
  tes: { bg: colors.red, icon: '試' },
  cerita: { bg: colors.blue, icon: '話' },
};

export type FinishHeaderProps = {
  kind: FinishKind;
  tag: string;          // "PERTEMUAN 3 · BARIS さ"
  title: string;
  sub?: string;
  art?: ReactNode;      // gambar atau stempel 完了
};

export function FinishHeader({ kind, tag, title, sub, art }: FinishHeaderProps) {
  const k = KIND_STYLE[kind];
  return (
    <View style={styles.head}>
      <View style={[styles.tag, { backgroundColor: k.bg }]}>
        <RNText style={styles.tagIc}>{k.icon}</RNText>
        <RNText style={styles.tagText} numberOfLines={1}>{tag}</RNText>
      </View>
      {art}
      <RNText style={styles.title} accessibilityRole="header">{title}</RNText>
      {sub ? <RNText style={styles.sub}>{sub}</RNText> : null}
    </View>
  );
}

/** Stempel bulat 完了 SELESAI. */
export function DoneSeal() {
  return (
    <View style={styles.seal} accessibilityLabel="Selesai">
      <RNText style={styles.sealJp}>完了</RNText>
      <RNText style={styles.sealEn}>SELESAI</RNText>
    </View>
  );
}

// ---------- daftar yang selesai ----------
export type DoneItem = {
  title: string;
  detail?: string;
  score?: string;                 // "3/4"
  scoreTone?: 'green' | 'orange' | 'red';
  done?: boolean;                 // default true
};

export function DoneList({ title = 'Yang baru saja kamu selesaikan', items, children }: { title?: string; items: DoneItem[]; children?: ReactNode }) {
  return (
    <View style={styles.card}>
      <RNText style={styles.label}>{title.toUpperCase()}</RNText>
      {items.map((it, i) => (
        <View key={i} style={styles.row}>
          <View style={[styles.chk, it.done === false && styles.chkNo]}>
            <RNText style={styles.chkText}>{it.done === false ? '–' : '✓'}</RNText>
          </View>
          <View style={{ flex: 1 }}>
            <RNText style={styles.rowTitle}>{it.title}</RNText>
            {it.detail ? <RNText style={styles.rowSub}>{it.detail}</RNText> : null}
          </View>
          {it.score ? (
            <RNText style={[styles.score, { color: it.scoreTone === 'red' ? colors.red : it.scoreTone === 'orange' ? colors.orange : colors.green }]}>
              {it.score}
            </RNText>
          ) : null}
        </View>
      ))}
      {children}
    </View>
  );
}

/** Warna skor: hijau jika ≥ 80%, oranye jika ≥ 50%, merah selain itu. */
export function scoreTone(correct: number, total: number): DoneItem['scoreTone'] {
  const r = total ? correct / total : 0;
  return r >= 0.8 ? 'green' : r >= 0.5 ? 'orange' : 'red';
}

// ---------- sesi hari ini ----------
function StepDot({ step, n }: { step: SessionStep; n: number }) {
  if (step.status === 'done') {
    return (
      <View style={styles.chk}>
        <RNText style={styles.chkText}>✓</RNText>
      </View>
    );
  }
  const next = step.status === 'next';
  return (
    <View style={[styles.num, next ? styles.numNext : styles.numTodo]}>
      <RNText style={[styles.numText, { color: next ? colors.red : colors.ink3 }]}>{n}</RNText>
    </View>
  );
}

const STATUS_TEXT: Record<SessionStep['status'], string> = { done: 'selesai', next: 'berikutnya', todo: 'nanti', skip: '—' };

export function SessionTracker({ session }: { session: TodaySession }) {
  return (
    <View style={styles.card}>
      <RNText style={styles.label}>
        SESI HARI INI · {session.done} DARI {session.total}
        {session.done === session.total && session.total > 0 ? ' ✓' : ''}
      </RNText>
      {session.steps.map((st, i) => (
        <View key={st.key} style={[styles.row, st.status === 'skip' && { opacity: 0.45 }]}>
          <StepDot step={st} n={i + 1} />
          <View style={{ flex: 1 }}>
            <RNText style={styles.rowTitle}>{st.title}</RNText>
            <RNText style={styles.rowSub}>{st.detail}</RNText>
          </View>
          <RNText
            style={[
              styles.status,
              { color: st.status === 'done' ? colors.green : st.status === 'next' ? colors.red : colors.ink3 },
            ]}>
            {STATUS_TEXT[st.status]}
          </RNText>
        </View>
      ))}
    </View>
  );
}

// ---------- stempel ----------
export function StampCard({ stamp }: { stamp: Stamp }) {
  return (
    <View style={[styles.card, styles.stampCard]}>
      <View style={styles.hanko}>
        <RNText style={[styles.hankoText, stamp.char.length > 1 && { fontSize: 16 }]}>{stamp.char}</RNText>
      </View>
      <View style={{ flex: 1 }}>
        <RNText style={[styles.label, { color: colors.red }]}>STEMPEL BARU</RNText>
        <RNText style={styles.rowTitle}>{stamp.title}</RNText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: 'center', gap: 8, paddingTop: 8 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6, maxWidth: '100%' },
  tagIc: { color: '#FFFFFF', fontFamily: jpFont, fontSize: 13, fontWeight: '700' },
  tagText: { color: '#FFFFFF', fontFamily: fonts.extrabold, fontSize: 12, letterSpacing: 0.4 },
  title: { fontFamily: fonts.extrabold, fontSize: 25, lineHeight: 31, color: colors.ink, textAlign: 'center' },
  sub: { fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 20, color: colors.ink2, textAlign: 'center' },
  seal: {
    width: 116,
    height: 116,
    borderRadius: 58,
    borderWidth: 5,
    borderColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-10deg' }],
    backgroundColor: 'rgba(255,255,255,0.7)',
    marginVertical: 6,
  },
  sealJp: { fontFamily: jpFont, fontSize: 32, lineHeight: 38, fontWeight: '900', color: colors.red },
  sealEn: { fontFamily: fonts.extrabold, fontSize: 9, letterSpacing: 2, color: colors.red },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, padding: 14, gap: 10, ...shadow.sh1 },
  label: { fontFamily: fonts.extrabold, fontSize: 11, letterSpacing: 0.9, color: colors.ink3 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  chk: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center' },
  chkNo: { backgroundColor: colors.disabled },
  chkText: { color: '#FFFFFF', fontFamily: fonts.extrabold, fontSize: 13 },
  rowTitle: { fontFamily: fonts.extrabold, fontSize: 15, color: colors.ink },
  rowSub: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: colors.ink2 },
  score: { fontFamily: fonts.extrabold, fontSize: 16 },
  num: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  numNext: { borderWidth: 2.5, borderColor: colors.red },
  numTodo: { borderWidth: 2, borderColor: colors.line2, borderStyle: 'dashed' },
  numText: { fontFamily: fonts.extrabold, fontSize: 12 },
  status: { fontFamily: fonts.bold, fontSize: 12 },
  stampCard: { flexDirection: 'row', alignItems: 'center', gap: 12, borderColor: colors.redLine, backgroundColor: '#FFFAF9' },
  hanko: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '6deg' }],
  },
  hankoText: { color: '#FFFFFF', fontFamily: jpFont, fontSize: 19, fontWeight: '900' },
});