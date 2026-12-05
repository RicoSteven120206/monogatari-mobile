const rawUrl = (process.env.EXPO_PUBLIC_API_URL ?? '').trim();

export const ENV = {
    apiUrl: rawUrl.replace(/\/+$/, ''),

    offlineOnly: process.env.EXPO_PUBLIC_OFFLINE_ONLY === 'true' || rawUrl === '',

    timeoutMs: 15_000,

    syncBatchSize: 200,

    storageKey: 'monogatari:v3',
} as const;