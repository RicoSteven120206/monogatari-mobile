// v8 · Paket C — TAB "TAMPILAN SAJA" MODE UJI COBA: Simulasi, Progres, Profil.
// Dipakai oleh app/(tabs)/tes.tsx, progres.tsx, profil.tsx saat EXPO_PUBLIC_USER_TEST=true.
// - Isi dari src/data/sampleData.ts (hanya-baca) + label "DATA CONTOH" di samping judul.
// - Semua tombol aksi (Mulai, Hasil, Beli tiket, filter, menu) tetap bisa diketuk → toast
//   "Belum tersedia di versi uji coba". Tidak ada yang ditulis ke progres pengguna.
// - Profil: satu-satunya aksi aktif = "Ulangi demo" (untuk fasilitator tes) dan, di web setelah siklus
//   selesai, "Pasang di layar utama".
// - Desktop (web ≥ 1024 px) otomatis dua kolom lewat <Columns>.

import { Icon, SampleBadge, Text, type IconName } from '@/components/atoms';
import { StatTile } from '@/components/molecules';
import { InstallAppSheet, useRestartDemo } from '@/components/organisms';
import { Column, Columns, ScreenTemplate } from '@/components/templates';
import { UT_UNAVAILABLE } from '@/config/userTest';
import {
    SAMPLE_EXAM,
    SAMPLE_INDICATORS,
    SAMPLE_MINUTES,
    SAMPLE_PACKAGE_INFO,
    SAMPLE_PACKAGES,
    SAMPLE_PHASES,
    SAMPLE_PROFILE,
    SAMPLE_QUOTA,
    SAMPLE_STATS,
} from '@/data/sampleData';
import { useContent } from '@/hooks/useContent';
import { useToast } from '@/hooks/useToast';
import { effectiveStep, useUserTest } from '@/services/userTest';
import { useApp } from '@/store/AppStore';
import { INDICATOR_EMOJI, INDICATOR_LABEL, INDICATOR_ORDER } from '@/store/cardSelectors';
import { colors, fonts, gradeColors, radius, shadow, space } from '@/theme/index';
import { useState } from 'react';
import { Platform, Pressable, Text as RNText, StyleSheet, View } from 'react-native';

function Header({ title }: { title: string }) {
  return (
    <View style={styles.header}>
      <Text variant="h1" accessibilityRole="header" style={{ flex: 1 }}>
        {title}
      </Text>
      <SampleBadge />
    </View>
  );
}

// ===================== SIMULASI =====================
export function UjiTes() {
  const toast = useToast();
  const soon = () => toast(UT_UNAVAILABLE);
  const passPct = ((SAMPLE_EXAM.pass - SAMPLE_EXAM.min) / (SAMPLE_EXAM.max - SAMPLE_EXAM.min)) * 100;
  const scorePct = ((SAMPLE_EXAM.lastScore - SAMPLE_EXAM.min) / (SAMPLE_EXAM.max - SAMPLE_EXAM.min)) * 100;

  return (
    <ScreenTemplate edges={['top']} gap={space.md} wide>
      <Header title="Simulasi Tes" />
      <Columns>
        <Column>
          <View style={styles.navy}>
            <View style={{ flexDirection: 'row' }}>
              <View style={styles.navyCol}>
                <RNText style={styles.navyLabel}>UJIAN JFT-BASIC</RNText>
                <RNText style={styles.navyBig}>{SAMPLE_EXAM.daysLeft}</RNText>
                <RNText style={styles.navySub}>hari lagi · {SAMPLE_EXAM.dateLabel}</RNText>
              </View>
              <View style={[styles.navyCol, styles.navyColRight]}>
                <RNText style={styles.navyLabel}>SIMULASI TERAKHIR</RNText>
                <RNText style={styles.navyBig}>{SAMPLE_EXAM.lastScore}</RNText>
                <RNText style={styles.navySub}>
                  {SAMPLE_EXAM.pass - SAMPLE_EXAM.lastScore} poin lagi ke {SAMPLE_EXAM.pass}
                </RNText>
              </View>
            </View>
            <View style={styles.bar}>
              <View style={[styles.passTick, { left: `${passPct}%` }]} />
              <View style={[styles.marker, { left: `${scorePct}%` }]} />
            </View>
          </View>
          <Pressable onPress={soon} style={styles.quota} accessibilityRole="button">
            <Text variant="small" style={{ flex: 1 }}>
              <Text variant="small" style={{ fontFamily: fonts.extrabold }}>
                Sisa hari ini:
              </Text>{' '}
              {SAMPLE_QUOTA.left} dari {SAMPLE_QUOTA.limit} simulasi
            </Text>
            <View style={styles.dots}>
              {Array.from({ length: SAMPLE_QUOTA.limit }, (_, i) => (
                <View key={i} style={[styles.dot, i >= SAMPLE_QUOTA.left && styles.dotUsed]} />
              ))}
            </View>
          </Pressable>
          <Pressable onPress={soon} style={styles.buy} accessibilityRole="button">
            <Icon name="ticket-outline" size={18} color={colors.red} />
            <Text variant="bodyBold" style={{ flex: 1 }}>
              Beli tiket simulasi
            </Text>
            <Icon name="chevron-forward" size={16} color={colors.ink3} />
          </Pressable>
        </Column>
        <Column flex={1.1}>
          <View style={styles.pkgHead}>
            <Text variant="h2" style={{ flex: 1 }}>
              Paket simulasi
            </Text>
            <Text variant="small" tone="muted">
              {SAMPLE_PACKAGE_INFO}
            </Text>
          </View>
          <View style={styles.filters}>
            {['Semua', 'Belum dikerjakan', 'Selesai'].map((f, i) => (
              <Pressable key={f} onPress={soon} style={[styles.filter, i === 0 && styles.filterOn]} accessibilityRole="button">
                <Text variant="small" style={[styles.filterText, i === 0 && { color: '#FFFFFF' }]}>
                  {f}
                </Text>
              </Pressable>
            ))}
          </View>
          {SAMPLE_PACKAGES.map((p) => (
            <View key={p.no} style={styles.pkg}>
              <View style={[styles.pkgNo, { backgroundColor: p.done ? colors.greenSoft : colors.redSoft }]}>
                <RNText style={[styles.pkgNoText, { color: p.done ? colors.green : colors.red }]}>{String(p.no).padStart(2, '0')}</RNText>
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="bodyBold">{p.title}</Text>
                <Text variant="small" tone="muted">
                  {p.meta}
                </Text>
              </View>
              <Pressable onPress={soon} style={[styles.btn, p.done ? styles.btnGhost : styles.btnPrimary]} accessibilityRole="button">
                <RNText style={p.done ? styles.btnGhostText : styles.btnPrimaryText}>{p.done ? 'Hasil' : 'Mulai'}</RNText>
              </Pressable>
            </View>
          ))}
          <Text variant="small" tone="faint" align="center">
            Simulasi penuh belum tersedia di versi uji coba. Angka di layar ini hanya contoh.
          </Text>
        </Column>
      </Columns>
    </ScreenTemplate>
  );
}

// ===================== PROGRES =====================
export function UjiProgres() {
  const max = Math.max(...SAMPLE_MINUTES.map((d) => d.min));
  const indTotal = INDICATOR_ORDER.reduce((n, k) => n + SAMPLE_INDICATORS[k], 0);
  const phaseColor = { red: colors.red, blue: colors.blue, green: colors.green } as const;

  return (
    <ScreenTemplate edges={['top']} gap={space.md} wide>
      <Header title="Progres" />
      <Columns>
        <Column>
          <View style={styles.stats}>
            <StatTile value={String(SAMPLE_STATS.streak)} label="hari beruntun" />
            <StatTile value={String(SAMPLE_STATS.cards)} label="kartu" />
            <StatTile value={`${SAMPLE_STATS.hours}j`} label="belajar" tone="green" />
          </View>
          <Text variant="label" style={styles.ch}>
            MENIT PER HARI · 7 HARI
          </Text>
          <View style={styles.chart}>
            {SAMPLE_MINUTES.map((d, i) => (
              <View key={i} style={styles.barCol}>
                <View
                  style={[
                    styles.barFill,
                    { height: `${(d.min / max) * 100}%`, backgroundColor: i === SAMPLE_MINUTES.length - 1 ? colors.red : '#EFB3AD' },
                  ]}
                />
                <Text variant="small" tone="faint" align="center" style={{ fontSize: 11 }}>
                  {d.day}
                </Text>
              </View>
            ))}
          </View>
        </Column>
        <Column>
          <Text variant="label">FASE</Text>
          <View style={styles.box}>
            {SAMPLE_PHASES.map((p) => (
              <View key={p.name} style={{ gap: 5 }}>
                <View style={styles.between}>
                  <Text variant="bodyBold">{p.name}</Text>
                  <Text variant="small" tone="muted">
                    {p.pct}%
                  </Text>
                </View>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${p.pct}%`, backgroundColor: phaseColor[p.color] }]} />
                </View>
              </View>
            ))}
          </View>
          <Text variant="label" style={styles.ch}>
            KONDISI KARTU · {indTotal} KARTU
          </Text>
          <View style={styles.box}>
            <View style={styles.indBar}>
              {INDICATOR_ORDER.map((k) => (
                <View key={k} style={{ flex: SAMPLE_INDICATORS[k], backgroundColor: gradeColors[k] }} />
              ))}
            </View>
            <View style={styles.indLegend}>
              {INDICATOR_ORDER.map((k) => (
                <Text key={k} variant="small" style={{ fontFamily: fonts.extrabold, color: gradeColors[k], fontSize: 12.5 }}>
                  {INDICATOR_EMOJI[k]} {INDICATOR_LABEL[k]} · {SAMPLE_INDICATORS[k]}
                </Text>
              ))}
            </View>
          </View>
          <Text variant="small" tone="faint" align="center">
            Grafik dan fase diisi angka contoh. Hasil uji coba kamu ada di Beranda dan layar Selesai.
          </Text>
        </Column>
      </Columns>
    </ScreenTemplate>
  );
}

// ===================== PROFIL =====================
function MenuRow({
  icon,
  title,
  value,
  onPress,
  last,
}: {
  icon: IconName;
  title: string;
  value?: string;
  onPress: () => void;
  last?: boolean;
}) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={[styles.menuRow, !last && styles.menuBorder]}>
      <Icon name={icon} size={19} color={colors.ink2} />
      <Text variant="bodyBold" style={{ flex: 1, fontSize: 14.5 }}>
        {title}
      </Text>
      {value ? (
        <Text variant="small" tone="muted">
          {value}
        </Text>
      ) : null}
      <Icon name="chevron-forward" size={16} color={colors.ink3} />
    </Pressable>
  );
}

export function UjiProfil() {
  const toast = useToast();
  const soon = () => toast(UT_UNAVAILABLE);
  const restart = useRestartDemo();
  const { state } = useApp();
  const { content } = useContent();
  const { data } = useUserTest();
  const done = effectiveStep(data, state, content) >= 8;
  const [installOpen, setInstallOpen] = useState(false);
  const web = Platform.OS === 'web';

  return (
    <ScreenTemplate edges={['top']} gap={space.md} wide>
      <Header title="Profil" />
      <Columns>
        <Column>
          <View style={styles.card}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{SAMPLE_PROFILE.name[0]}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="h3">{SAMPLE_PROFILE.name}</Text>
              <Text variant="small" tone="muted">
                {SAMPLE_PROFILE.email} · {SAMPLE_PROFILE.plan}
              </Text>
            </View>
          </View>
          <View style={styles.menu}>
            <MenuRow icon="ticket-outline" title="Tiket simulasi" value={String(SAMPLE_PROFILE.tickets)} onPress={soon} />
            <MenuRow icon="calendar-outline" title="Tanggal ujian" value={SAMPLE_PROFILE.examDate} onPress={soon} />
            <MenuRow icon="time-outline" title="Jadwal belajar" value={SAMPLE_PROFILE.studyTime} onPress={soon} />
            <MenuRow icon="settings-outline" title="Pengaturan" onPress={soon} last />
          </View>
        </Column>
        <Column>
          <Text variant="label">UJI COBA</Text>
          <Pressable onPress={restart} style={[styles.action, styles.actionOn]} accessibilityRole="button">
            <View style={[styles.actionIcon, { backgroundColor: colors.redSoft }]}>
              <Icon name="refresh" size={18} color={colors.red} />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="bodyBold">Ulangi demo</Text>
              <Text variant="small" tone="muted">
                Hapus progres uji coba, mulai dari langkah 1
              </Text>
            </View>
          </Pressable>
          {web ? (
            <Pressable
              onPress={done ? () => setInstallOpen(true) : () => toast('Tersedia setelah siklus uji coba selesai')}
              style={[styles.action, !done && { opacity: 0.6 }]}
              accessibilityRole="button">
              <View style={[styles.actionIcon, { backgroundColor: colors.greenSoft }]}>
                <Icon name="download-outline" size={18} color={colors.green} />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="bodyBold">Pasang di layar utama</Text>
                <Text variant="small" tone="muted">
                  {done ? 'Buka lebih cepat, bisa dipakai offline' : 'Tersedia setelah siklus selesai'}
                </Text>
              </View>
            </Pressable>
          ) : null}
          <Text variant="small" tone="faint" align="center">
            Akun di atas hanya contoh. Versi uji coba tidak memakai akun atau server.
          </Text>
        </Column>
      </Columns>
      {web ? <InstallAppSheet visible={installOpen} onClose={() => setInstallOpen(false)} /> : null}
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  ch: { marginTop: 6 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  // simulasi
  navy: { backgroundColor: colors.navy, borderRadius: 24, padding: 16, paddingBottom: 18, ...shadow.sh2 },
  navyCol: { flex: 1, gap: 2, paddingRight: 10 },
  navyColRight: { paddingLeft: 14, paddingRight: 0, borderLeftWidth: 1, borderLeftColor: 'rgba(255,255,255,0.14)' },
  navyLabel: { fontFamily: fonts.extrabold, fontSize: 11, letterSpacing: 1, color: 'rgba(255,255,255,0.65)' },
  navyBig: { fontFamily: fonts.extrabold, fontSize: 34, color: '#FFFFFF' },
  navySub: { fontFamily: fonts.medium, fontSize: 12, color: 'rgba(255,255,255,0.8)' },
  bar: { height: 10, borderRadius: 5, marginTop: 18, backgroundColor: '#E8B04A' },
  passTick: { position: 'absolute', top: -6, width: 2, height: 22, backgroundColor: '#FFFFFF' },
  marker: {
    position: 'absolute',
    top: -4,
    width: 18,
    height: 18,
    marginLeft: -9,
    borderRadius: 9,
    backgroundColor: colors.red,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  quota: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  dots: { flexDirection: 'row', gap: 5 },
  dot: { width: 11, height: 11, borderRadius: 6, backgroundColor: colors.line2 },
  dotUsed: { backgroundColor: colors.red },
  buy: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 16,
    padding: 14,
  },
  pkgHead: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  filters: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  filter: { backgroundColor: colors.muted, borderRadius: 99, paddingHorizontal: 14, paddingVertical: 8 },
  filterOn: { backgroundColor: colors.navy },
  filterText: { fontFamily: fonts.bold, color: colors.ink2 },
  pkg: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    padding: 14,
    ...shadow.sh1,
  },
  pkgNo: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  pkgNoText: { fontFamily: fonts.extrabold, fontSize: 16 },
  btn: { minWidth: 70, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  btnPrimary: { backgroundColor: colors.red, borderBottomWidth: 3, borderBottomColor: colors.redDark },
  btnPrimaryText: { fontFamily: fonts.extrabold, fontSize: 14.5, color: '#FFFFFF' },
  btnGhost: { backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: colors.line2 },
  btnGhostText: { fontFamily: fonts.extrabold, fontSize: 14.5, color: colors.ink },
  // progres
  stats: { flexDirection: 'row', gap: 10 },
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    height: 160,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 8,
  },
  barCol: { flex: 1, height: '100%', justifyContent: 'flex-end', gap: 4 },
  barFill: { borderTopLeftRadius: 5, borderTopRightRadius: 5, minHeight: 4 },
  box: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, padding: 14, gap: 12 },
  track: { height: 6, borderRadius: 4, backgroundColor: colors.line, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
  indBar: { flexDirection: 'row', height: 14, borderRadius: 7, overflow: 'hidden' },
  indLegend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  // profil
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    padding: 14,
  },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.extrabold, fontSize: 22, color: '#FFFFFF' },
  menu: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, paddingHorizontal: 14 },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13 },
  menuBorder: { borderBottomWidth: 1, borderBottomColor: colors.line },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    padding: 14,
  },
  actionOn: { borderWidth: 1.5, borderColor: colors.red },
  actionIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});