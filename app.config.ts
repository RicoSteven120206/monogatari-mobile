import type { ConfigContext, ExpoConfig } from 'expo/config';

const IS_DEMO = process.env.EXPO_PUBLIC_DEMO === 'true';
const BASE_ID = 'id.jpengu.monogatari';
const APP_ID = IS_DEMO ? `${BASE_ID}.demo` : BASE_ID;

export default ({ config }: ConfigContext): ExpoConfig => {
  const projectId = (config.extra?.eas as { projectId?: string } | undefined)?.projectId;

  return {
    ...config,
    name: IS_DEMO ? 'Monogatari Demo' : 'Monogatari',
    slug: config.slug ?? 'monogatari',
    ios: { ...config.ios, bundleIdentifier: APP_ID },
    android: { ...config.android, package: APP_ID },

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