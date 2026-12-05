import * as Speech from 'expo-speech';

const RATE = 0.85; // sedikit lebih lambat dari normal agar mudah ditangkap

export function speakJa(text: string, rate: number = RATE) {
  if (!text.trim()) return;
  Speech.stop();
  Speech.speak(text, { language: 'ja-JP', rate });
}

export function stopSpeech() {
  Speech.stop();
}

/** true jika HP/browser punya minimal satu suara bahasa Jepang. */
export async function hasJapaneseVoice(): Promise<boolean> {
  try {
    const voices = await Speech.getAvailableVoicesAsync();
    return voices.some((v) => v.language?.toLowerCase().startsWith('ja'));
  } catch {
    return false;
  }
}