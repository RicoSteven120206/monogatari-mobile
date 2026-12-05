/// <references types="expo/types" />

declare namespace NodeJS {
    interface ProcessEnv {
        EXPO_PUBLIC_API_URl?: string;
        EXPO_PUBLIC_OFFLINE_ONLY?: 'true' | 'false';
    }
}