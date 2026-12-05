import type { AppContent } from '@/types/content';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'monogatari:content';

type CacheEntry = { savedAt: string; content: AppContent };

export async function loadCachedContent(): Promise<AppContent | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return null;
    const entry = JSON.parse(raw) as CacheEntry;
    return entry?.content?.version > 0 ? entry.content : null;
  } catch {
    return null; // cache rusak → abaikan, pakai konten bawaan
  }
}

export async function saveCachedContent(content: AppContent): Promise<void> {
  const entry: CacheEntry = { savedAt: new Date().toISOString(), content };
  await AsyncStorage.setItem(KEY, JSON.stringify(entry));
}

export async function clearCachedContent(): Promise<void> {
  try {
    await AsyncStorage.removeItem(KEY);
  } catch {
    // abaikan
  }
}