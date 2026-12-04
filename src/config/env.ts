const rawUrl = process.env.EXPO_PUBLIC_API_URL ?? '';

export const ENV = {
    apiUrl: rawUrl.replace(/\/+$/, ''),
    offlineOnly: process.env.EXPO_PUBLIC_OFFLINE_ONLY === 'true' || rawUrl === '';,
    timeoutMs: 15000,
};