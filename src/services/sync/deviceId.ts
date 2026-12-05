import { uuid } from '@/lib/id';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'monogatari.device_id';
let cached: string | null = null;

export async function getDeviceId(): Promise<string> {
  if (cached) return cached;
  try {
    const saved = await AsyncStorage.getItem(KEY);
    if (saved) return (cached = saved);
    const fresh = uuid();
    await AsyncStorage.setItem(KEY, fresh);
    return (cached = fresh);
  } catch {
    // penyimpanan gagal: tetap kembalikan id untuk sesi ini
    return (cached = cached ?? uuid());
  }
}