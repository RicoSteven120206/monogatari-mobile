/// <references types="expo/types" />

declare namespace NodeJS {
  interface ProcessEnv {
    EXPO_PUBLIC_DEMO?: 'true' | 'false';
    EXPO_PUBLIC_API_URL?: string;
    EXPO_PUBLIC_OFFLINE_ONLY?: 'true' | 'false';
  }
}