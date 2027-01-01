// KONFIGURASI DINAMIS EXPO (dibaca setelah app.json).
// Satu kode, tiga varian aplikasi, ditentukan variabel EXPO_PUBLIC_USER_TEST & EXPO_PUBLIC_DEMO:
//   USER_TEST=true → "Monogatari Uji", package id.jpengu.monogatari.uji  (v8 · APK sesi uji coba)
//   DEMO=true      → "Monogatari Demo", package id.jpengu.monogatari.demo (bisa dipasang berdampingan dengan versi asli)
//   keduanya false → "Monogatari",      package id.jpengu.monogatari      (yang diunggah ke Play Store)
// Ketiganya bisa terpasang bersamaan di satu HP karena package id-nya berbeda.
// Nilainya diambil dari .env saat development, dan dari Environment variables di expo.dev
// (preview = demo, production = asli) saat build/update di EAS.
//
// v5.3: plugin "expo-audio" ditambahkan di sini (bukan di app.json) karena config ini dinamis.
// Aplikasi hanya MEMUTAR audio pendek saat layar terbuka, jadi izin mikrofon dan
// pemutaran di latar belakang dimatikan (Play Store tidak menanyakan izin yang tidak dipakai).

import type { ConfigContext, ExpoConfig } from 'expo/config';

const IS_USER_TEST = process.env.EXPO_PUBLIC_USER_TEST === 'true';
const IS_DEMO = process.env.EXPO_PUBLIC_DEMO === 'true' && !IS_USER_TEST;
const BASE_ID = 'id.jpengu.monogatari';
const APP_ID = IS_USER_TEST ? `${BASE_ID}.uji` : IS_DEMO ? `${BASE_ID}.demo` : BASE_ID;
const APP_NAME = IS_USER_TEST ? 'Monogatari Uji' : IS_DEMO ? 'Monogatari Demo' : 'Monogatari';

type PluginEntry = NonNullable<ExpoConfig['plugins']>[number];

/** Tambahkan plugin jika belum ada (aman walau app.json sudah menulisnya). */
function withPlugin(list: ExpoConfig['plugins'], entry: PluginEntry): PluginEntry[] {
  const name = Array.isArray(entry) ? entry[0] : entry;
  const rest = (list ?? []).filter((p) => (Array.isArray(p) ? p[0] : p) !== name);
  return [...rest, entry];
}

export default ({ config }: ConfigContext): ExpoConfig => {
  const projectId = (config.extra?.eas as { projectId?: string } | undefined)?.projectId;

  return {
    ...config,
    name: APP_NAME,
    slug: config.slug ?? 'monogatari',
    ios: { ...config.ios, bundleIdentifier: APP_ID },
    android: { ...config.android, package: APP_ID },

    plugins: withPlugin(config.plugins, [
      'expo-audio',
      {
        microphonePermission: false, // tidak merekam suara
        recordAudioAndroid: false, // tanpa izin RECORD_AUDIO di Android
        enableBackgroundPlayback: false, // audio berhenti saat aplikasi ditutup
      },
    ]),

    // OTA update hanya dikirim ke build yang kode native-nya sama persis (sidik jari/fingerprint).
    runtimeVersion: { policy: 'fingerprint' },
    updates: {
      ...config.updates,
      ...(projectId ? { url: `https://u.expo.dev/${projectId}` } : null),
      checkAutomatically: 'ON_LOAD',
      fallbackToCacheTimeout: 0,
    },
  };
};