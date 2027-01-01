// LAYAR UJI COBA · LANGKAH 6 · PENGENALAN FLASHCARD (v8 · Paket C).
// Menunjukkan kartu ASLI yang baru dibuat dari Pertemuan 1 (huruf + kosakata). Kartu yang dijawab
// salah di latihan (langkah 5) diberi label merah "SALAH DI LATIHAN" dan muncul paling dulu.
// Ringkasan: jumlah kartu dari materi, jumlah yang salah di latihan, perkiraan waktu.
// "Mulai flashcard" membuka langkah 7: flashcard interaktif di HARI YANG SAMA (khusus mode uji coba).

import { Button, Icon, JpText, Text, type IconName } from '@/components/atoms';
import { SessionTemplate } from '@/components/templates';
import { UT_MEETING_ID, UT_TOTAL } from '@/config/userTest';
import { useContent } from '@/hooks/useContent';
import { cardFace, cardIdsForMeeting, type CardFace } from '@/lib/cards';
import { estimateMinutes } from '@/lib/flashQueue';
import { reachStep, useUserTest } from '@/services/userTest';
import { useApp } from '@/store/AppStore';
import { colors, fonts, radius } from '@/theme/index';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

export default function UjiKartuScreen() {
  const { state } = useApp();
  const { content } = useContent();
  const { data } = useUserTest();

  const faces = cardIdsForMeeting(content, UT_MEETING_ID)
    .filter((id) => state.cards[id])
    .map((id) => cardFace(content, id))
    .filter((f): f is CardFace => !!f);
  const missed = new Set(data.missed);
  const kana = faces.filter((f) => f.kind !== 'kata');
  const words = faces.filter((f) => f.kind === 'kata');
  const wrong = faces.filter((f) => missed.has(f.id)).length;

  const go = () => {
    reachStep(7);
    router.replace('/flashcard');
  };
  const close = () => router.replace('/');

  const tile = (f: CardFace) => {
    const bad = missed.has(f.id);
    return (
      <View key={f.id} style={[styles.tile, bad && styles.tileBad]}>
        {bad ? (
          <View style={styles.badTag}>
            <Text variant="small" color="#FFFFFF" style={styles.badTagText}>
              SALAH DI LATIHAN
            </Text>
          </View>
        ) : null}
        <JpText size={f.front.length <= 1 ? 24 : 18} align="center">
          {f.front}
        </JpText>
        <Text variant="small" tone="faint" align="center" style={{ fontSize: 11 }} numberOfLines={1}>
          {f.kind === 'kata' ? f.meaning : f.romaji}
        </Text>
        <Text variant="small" align="center" style={[styles.kind, { color: f.kind === 'kata' ? colors.blue : colors.red }]}>
          {f.kind === 'kata' ? 'KATA' : 'HURUF'}
        </Text>
      </View>
    );
  };

  const rows: [IconName, string, string, string][] = [
    ['book-outline', 'Dari Materi (huruf + kosakata)', String(faces.length), colors.red],
    ['close', 'Salah di Latihan → muncul paling dulu', String(wrong), colors.red],
    ['time-outline', 'Perkiraan waktu', `± ${estimateMinutes(faces.length)} menit`, colors.ink2],
  ];

  return (
    <SessionTemplate
      title={`Uji coba · Pengenalan flashcard · 6/${UT_TOTAL}`}
      onClose={close}
      progress={5 / UT_TOTAL}
      footer={<Button title={`Mulai flashcard · ${faces.length} kartu`} icon="chevron-forward" onPress={go} />}>
      <Text variant="title">{faces.length} kartu pertamamu sudah jadi</Text>
      <Text tone="muted">Dibuat dari Pertemuan 1 yang baru kamu selesaikan.</Text>

      <View style={styles.grid}>{kana.map(tile)}</View>
      <View style={styles.grid}>{words.map(tile)}</View>

      <View style={styles.box}>
        {rows.map(([icon, label, value, fg], i) => (
          <View key={label} style={[styles.row, i > 0 && styles.rowLine]}>
            <View style={styles.rowIcon}>
              <Icon name={icon} size={15} color={fg} />
            </View>
            <Text variant="small" style={{ flex: 1 }}>
              {label}
            </Text>
            <Text variant="bodyBold">{value}</Text>
          </View>
        ))}
      </View>

      <Text variant="small" tone="muted" align="center">
        Di versi biasa, kartu ini baru muncul besok. Di uji coba kamu langsung mencobanya sekarang.
      </Text>
    </SessionTemplate>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', gap: 8, paddingTop: 8 },
  tile: {
    flex: 1,
    minWidth: 0,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.line,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 4,
    gap: 1,
  },
  tileBad: { borderColor: colors.red, borderWidth: 2 },
  badTag: {
    position: 'absolute',
    top: -9,
    alignSelf: 'center',
    backgroundColor: colors.red,
    borderRadius: 99,
    paddingHorizontal: 6,
    paddingVertical: 1,
    zIndex: 1,
  },
  badTagText: { fontFamily: fonts.extrabold, fontSize: 8.5, letterSpacing: 0.3 },
  kind: { fontFamily: fonts.extrabold, fontSize: 9.5, letterSpacing: 0.5 },
  box: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, paddingHorizontal: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
  rowLine: { borderTopWidth: 1, borderTopColor: colors.line },
  rowIcon: { width: 28, height: 28, borderRadius: 9, backgroundColor: colors.muted, alignItems: 'center', justifyContent: 'center' },
});