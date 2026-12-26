import { Button, Pill, Surface, Text } from '@/components/atoms';
import { TopBar } from '@/components/molecules';
import { ScreenTemplate } from '@/components/templates';
import { ENV } from '@/config/env';
import { V1 } from '@/services/api/backendV1';
import { apiRaw, type RawResult } from '@/services/api/client';
import { useApp } from '@/store/AppStore';
import { colors, fonts, radius, space } from '@/theme/index';
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, Text as RNText, Share, StyleSheet, TextInput, View } from 'react-native';

type Check = {
  key: string;
  label: string;
  auth: boolean;
  path: (param: string) => string;
  param?: { name: string; placeholder: string };
};

const CHECKS: Check[] = [
  { key: 'health', label: 'Kesehatan server', auth: false, path: () => V1.health },
  { key: 'me', label: 'Akun saya', auth: true, path: () => V1.me },
  { key: 'next', label: 'Pertemuan berikutnya', auth: true, path: () => V1.meetingNext },
  { key: 'meeting', label: 'Detail pertemuan', auth: true, path: (p) => V1.meeting(p), param: { name: 'id', placeholder: 'id pertemuan, contoh 1' } },
  { key: 'due', label: 'Flashcard jatuh tempo', auth: true, path: () => V1.flashcardsDue },
  { key: 'kana', label: 'Grup kana', auth: true, path: (p) => V1.kanaGroup(p), param: { name: 'key', placeholder: 'key grup, contoh a' } },
  { key: 'kanji', label: 'Kanji', auth: true, path: (p) => V1.kanji(p), param: { name: 'kanji_char', placeholder: 'contoh 日' } },
  { key: 'word', label: 'Kata', auth: true, path: (p) => V1.word(p), param: { name: 'word_id', placeholder: 'id kata, contoh 1' } },
  { key: 'story', label: 'Cerita', auth: true, path: (p) => V1.story(p), param: { name: 'id', placeholder: 'id cerita, contoh 1' } },
  { key: 'simpler', label: 'Cerita versi mudah', auth: true, path: (p) => V1.storySimpler(p), param: { name: 'id', placeholder: 'id cerita, contoh 1' } },
  { key: 'qset', label: 'Set soal', auth: true, path: (p) => V1.questionSet(p), param: { name: 'set_id', placeholder: 'id set soal, contoh 1' } },
];

const MONO = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });
const MAX_CHARS = 3000;

function pretty(data: unknown): string {
  if (typeof data === 'string') return data;
  try {
    return JSON.stringify(data, null, 2) ?? '(kosong)';
  } catch {
    return String(data);
  }
}

function report(c: Check, r: RawResult): string {
  return `GET ${r.url}\nstatus ${r.status || 'tidak terhubung'} · ${r.ms} ms\n${pretty(r.data)}`;
}

export default function BackendTesScreen() {
  const { state } = useApp();
  const [params, setParams] = useState<Record<string, string>>({});
  const [results, setResults] = useState<Record<string, RawResult>>({});
  const [running, setRunning] = useState<string | null>(null);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/pengaturan'));
  const signedIn = state.auth.status === 'signed_in';

  const run = async (c: Check) => {
    if (c.param && !params[c.key]?.trim()) return;
    setRunning(c.key);
    const r = await apiRaw(c.path(params[c.key]?.trim() ?? ''), { auth: c.auth });
    setResults((x) => ({ ...x, [c.key]: r }));
    setRunning(null);
  };

  const runAll = async () => {
    for (const c of CHECKS) {
      if (c.param && !params[c.key]?.trim()) continue;
      await run(c);
    }
  };

  const shareAll = () => {
    const text = CHECKS.filter((c) => results[c.key])
      .map((c) => `### ${c.label}\n${report(c, results[c.key])}`)
      .join('\n\n');
    if (text) void Share.share({ message: text });
  };

  return (
    <ScreenTemplate header={<TopBar title="Tes koneksi backend" onBack={close} />} gap={space.md}>
      <Surface gap={6}>
        <Text variant="small">
          <Text variant="small" style={{ fontFamily: fonts.bold }}>Alamat server: </Text>
          {ENV.apiUrl || '(kosong)'}
        </Text>
        <Text variant="small">
          <Text variant="small" style={{ fontFamily: fonts.bold }}>Login: </Text>
          {signedIn && state.auth.status === 'signed_in' ? `ya · ${state.auth.user.email}` : 'belum (endpoint 🔒 akan menjawab 401)'}
        </Text>
        {ENV.offlineOnly ? (
          <Text variant="small" tone="danger">
            Aplikasi dalam mode offline. Isi .env: EXPO_PUBLIC_OFFLINE_ONLY=false dan EXPO_PUBLIC_API_URL=http://&lt;ip-laptop&gt;:&lt;port&gt;/api, lalu
            jalankan ulang npx expo start --clear.
          </Text>
        ) : null}
      </Surface>

      <View style={styles.row}>
        <Button title={running ? 'Menjalankan…' : 'Jalankan semua'} onPress={() => void runAll()} disabled={!!running} style={{ flex: 1 }} />
        <Button title="Bagikan hasil" kind="secondary" onPress={shareAll} disabled={Object.keys(results).length === 0} style={{ flex: 1 }} />
      </View>
      <Text variant="small" tone="faint" align="center">
        Isi kolom id dulu untuk endpoint yang butuh id. Tekan "Bagikan hasil" lalu kirim teksnya ke developer.
      </Text>

      {CHECKS.map((c) => {
        const r = results[c.key];
        const tone = !r ? 'neutral' : r.ok ? 'green' : 'red';
        const label = !r ? 'belum dites' : r.status === 0 ? 'tidak terhubung' : `${r.status} · ${r.ms} ms`;
        const body = r ? pretty(r.data) : '';
        return (
          <Surface key={c.key} gap={8}>
            <View style={styles.between}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="bodyBold">{c.auth ? '🔒 ' : ''}{c.label}</Text>
                <RNText style={styles.path}>GET {c.path(c.param ? `{${c.param.name}}` : '')}</RNText>
              </View>
              <Pill text={label} tone={tone} />
            </View>
            {c.param ? (
              <TextInput
                value={params[c.key] ?? ''}
                onChangeText={(v) => setParams((x) => ({ ...x, [c.key]: v }))}
                placeholder={c.param.placeholder}
                placeholderTextColor={colors.placeholder}
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.input}
                accessibilityLabel={c.param.name}
              />
            ) : null}
            <View style={styles.row}>
              <Button
                title={running === c.key ? 'Memanggil…' : 'Tes'}
                size="sm"
                kind="secondary"
                disabled={!!running || (!!c.param && !params[c.key]?.trim())}
                onPress={() => void run(c)}
                style={{ flex: 1 }}
              />
              {r ? (
                <Button title="Bagikan" size="sm" kind="ghost" onPress={() => void Share.share({ message: report(c, r) })} style={{ flex: 1 }} />
              ) : null}
            </View>
            {r ? (
              <Pressable accessibilityRole="text" style={styles.json}>
                <RNText style={styles.jsonText} selectable>
                  {body.length > MAX_CHARS ? `${body.slice(0, MAX_CHARS)}\n… (${body.length - MAX_CHARS} karakter lagi, pakai Bagikan)` : body}
                </RNText>
              </Pressable>
            ) : null}
          </Surface>
        );
      })}
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10 },
  between: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  path: { fontFamily: MONO, fontSize: 11.5, color: colors.ink2 },
  input: {
    borderWidth: 1.5,
    borderColor: colors.line2,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.ink,
    backgroundColor: '#FFFFFF',
  },
  json: { backgroundColor: colors.navy, borderRadius: radius.md, padding: 10 },
  jsonText: { fontFamily: MONO, fontSize: 11, lineHeight: 15, color: '#E6E9F5' },
});