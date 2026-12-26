// LAYAR SUARA JEPANG (Pengaturan → SUARA → Suara Jepang) — v5.5, khusus frontend.
// Memilih suara bahasa Jepang yang terpasang di HP (expo-speech), tanpa server:
//   • daftar suara Jepang diurutkan dari kualitas terbaik (Terbaik / Bagus / Standar)
//   • ketuk ▶ untuk mencoba, ketuk "Pakai" untuk memilih (tersimpan di HP)
//   • kecepatan bicara: Lambat / Normal / Cepat (berlaku di semua layar)
//   • jika HP belum punya suara Jepang → tombol menuju pengaturan suara HP + petunjuk

import { Button, Chip, Pill, Surface, Text } from '@/components/atoms';
import { TopBar } from '@/components/molecules';
import { ScreenTemplate } from '@/components/templates';
import {
    openVoiceSettings,
    previewVoice,
    speakJa,
    SPEEDS,
    stopSpeech,
    useJapaneseVoices,
    type JaVoice,
    type SpeedKey,
} from '@/lib/speech';
import { colors, jpFont, radius, space } from '@/theme/index';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

const SAMPLES = ['ありがとうございます', 'えきは どこですか。', 'ともだち', 'きのう、えいがを みました。'];

const TIER: Record<JaVoice['tier'], { text: string; tone: 'green' | 'blue' | 'neutral' }> = {
  3: { text: 'Terbaik', tone: 'green' },
  2: { text: 'Bagus', tone: 'blue' },
  1: { text: 'Standar', tone: 'neutral' },
};

const HELP: Record<string, string> = {
  android:
    'Pengaturan HP → cari "Output text-to-speech" → Mesin pilihan: Speech Services by Google → ⚙ → Instal data suara → Jepang (日本語). Setelah selesai, kembali ke sini dan ketuk "Periksa ulang".',
  ios: 'Pengaturan iPhone → Aksesibilitas → Konten Lisan → Suara → Jepang → unduh suara bertanda "Enhanced" atau "Premium" (misalnya Kyoko atau Otoya). Lalu kembali ke sini dan ketuk "Periksa ulang".',
  web: 'Browser ini tidak punya suara Jepang. Gunakan Microsoft Edge (suara "Nanami Online (Natural)") atau Google Chrome (suara "Google 日本語").',
};

export default function SuaraJepangScreen() {
  const { voices, settings, active, loading, refresh, chooseVoice, chooseSpeed } = useJapaneseVoices();
  const [text, setText] = useState(SAMPLES[0]);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/pengaturan'));

  // Daftar suara diperbarui setiap layar dibuka (mis. setelah memasang suara di pengaturan HP).
  useFocusEffect(
    useCallback(() => {
      void refresh();
      return () => stopSpeech();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const autoSelected = settings.voiceId === null || !voices.some((v) => v.id === settings.voiceId);

  return (
    <ScreenTemplate header={<TopBar title="Suara Jepang" onBack={close} />} gap={space.md}>
      {/* Suara yang dipakai sekarang + uji kalimat */}
      <Surface gap={8}>
        <Text variant="small" tone="muted">Suara yang dipakai di semua latihan</Text>
        <View style={styles.row}>
          <Text variant="bodyBold" style={{ flex: 1 }}>
            {loading ? 'Memeriksa suara HP…' : active ? active.name : 'Belum ada suara Jepang'}
          </Text>
          {active ? <Pill text={TIER[active.tier].text} tone={TIER[active.tier].tone} /> : null}
        </View>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Tulis teks Jepang…"
          placeholderTextColor={colors.placeholder}
          style={styles.input}
        />
        <View style={styles.chips}>
          {SAMPLES.map((s) => (
            <Chip key={s} label={s} selected={s === text} onPress={() => setText(s)} />
          ))}
        </View>
        <View style={styles.row}>
          <Button title="Dengar" icon="volume-high" onPress={() => speakJa(text)} style={{ flex: 1 }} disabled={!text.trim()} />
          <Button title="Pelan" kind="secondary" onPress={() => speakJa(text, 0.6)} style={{ flex: 1 }} disabled={!text.trim()} />
        </View>
      </Surface>

      {/* Kecepatan */}
      <Text variant="label" style={styles.ch}>KECEPATAN BICARA</Text>
      <View style={styles.chips}>
        {(Object.keys(SPEEDS) as SpeedKey[]).map((k) => (
          <Chip
            key={k}
            label={SPEEDS[k].label}
            selected={settings.speed === k}
            onPress={() => {
              void chooseSpeed(k).then(() => speakJa(text));
            }}
          />
        ))}
      </View>

      {/* Belum ada suara Jepang */}
      {!loading && voices.length === 0 ? (
        <Surface gap={8} style={styles.warn}>
          <Text variant="bodyBold">HP ini belum punya suara Jepang</Text>
          <Text variant="small">
            Tanpa suara Jepang, HP akan membaca dengan suara bahasa lain atau diam. {HELP[Platform.OS] ?? HELP.android}
          </Text>
          {Platform.OS !== 'web' ? (
            <Button title="Buka pengaturan suara HP" kind="secondary" icon="settings-outline" onPress={() => void openVoiceSettings()} />
          ) : null}
        </Surface>
      ) : null}

      {/* Daftar suara Jepang */}
      {voices.length > 0 ? (
        <>
          <Text variant="label" style={styles.ch}>PILIH SUARA ({voices.length} SUARA JEPANG DI HP INI)</Text>
          <VoiceRow
            title="Otomatis"
            subtitle={voices[0] ? `Pakai yang terbaik: ${voices[0].name}` : ''}
            selected={autoSelected}
            onPreview={() => previewVoice(null)}
            onChoose={() => void chooseVoice(null)}
          />
          {voices.map((v) => (
            <VoiceRow
              key={v.id}
              title={v.name}
              subtitle={v.online ? 'Online · paling halus jika ada internet' : 'Offline · tetap jalan tanpa internet'}
              tier={v.tier}
              selected={!autoSelected && settings.voiceId === v.id}
              onPreview={() => previewVoice(v.id)}
              onChoose={() => void chooseVoice(v.id)}
            />
          ))}
          <Text variant="small" tone="faint" align="center">
            Suara bertanda Online butuh internet. Saat offline, HP otomatis memakai suara Jepang lain yang terpasang.
          </Text>
          {Platform.OS !== 'web' ? (
            <Button title="Tambah suara Jepang di HP" kind="ghost" onPress={() => void openVoiceSettings()} />
          ) : null}
        </>
      ) : null}

      <Button title="Periksa ulang" kind="ghost" onPress={() => void refresh()} />
    </ScreenTemplate>
  );
}

function VoiceRow({
  title,
  subtitle,
  tier,
  selected,
  onPreview,
  onChoose,
}: {
  title: string;
  subtitle: string;
  tier?: JaVoice['tier'];
  selected: boolean;
  onPreview: () => void;
  onChoose: () => void;
}) {
  return (
    <Pressable
      onPress={onChoose}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={[styles.voice, selected && styles.voiceOn]}>
      <View style={[styles.radio, selected && styles.radioOn]}>{selected ? <View style={styles.dot} /> : null}</View>
      <View style={{ flex: 1, gap: 2 }}>
        <View style={styles.row}>
          <Text variant="bodyBold" style={{ flexShrink: 1 }}>{title}</Text>
          {tier ? <Pill text={TIER[tier].text} tone={TIER[tier].tone} /> : null}
        </View>
        {subtitle ? <Text variant="small" tone="muted">{subtitle}</Text> : null}
      </View>
      <Pressable onPress={onPreview} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Coba suara ${title}`} style={styles.play}>
        <Text variant="bodyBold" tone="red">▶</Text>
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  ch: { marginTop: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: {
    borderWidth: 1.5,
    borderColor: colors.line2,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: jpFont,
    fontSize: 18,
    color: colors.ink,
    backgroundColor: '#FFFFFF',
  },
  warn: { backgroundColor: '#FFF7E6', borderColor: '#F5C46B' },
  voice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.line,
    borderRadius: radius.lg,
    padding: 14,
  },
  voiceOn: { borderColor: colors.ink },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.line2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { borderColor: colors.ink },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.ink },
  play: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FDECEC',
  },
});