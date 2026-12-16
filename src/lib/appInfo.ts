import { ENV } from '@/config/env';
import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { Platform } from 'react-native';

export type AppInfo = {
  version: string;
  variant: 'Demo' | 'Production';
  channel: string;
  /** "bawaan build" atau "OTA <6 huruf id> · <tanggal>" */
  source: string;
  otaEnabled: boolean;
};

const otaEnabled = () => Platform.OS !== 'web' && !__DEV__ && Updates.isEnabled;

export function appInfo(): AppInfo {
  const enabled = otaEnabled();
  let source = 'mode development';
  if (enabled) {
    source = Updates.isEmbeddedLaunch || !Updates.updateId
      ? 'bawaan build'
      : `OTA ${Updates.updateId.slice(0, 6)}${Updates.createdAt ? ` · ${Updates.createdAt.toLocaleDateString('id-ID')}` : ''}`;
  }
  return {
    version: Constants.expoConfig?.version ?? '-',
    variant: ENV.demo ? 'Demo' : 'Production',
    channel: enabled ? (Updates.channel ?? '-') : '-',
    source,
    otaEnabled: enabled,
  };
}

export type UpdateCheck = 'disabled' | 'none' | 'reloading' | 'error';

/** Cek update OTA sekarang. Jika ada, unduh dan langsung muat ulang aplikasi. */
export async function checkUpdateNow(): Promise<UpdateCheck> {
  if (!otaEnabled()) return 'disabled';
  try {
    const check = await Updates.checkForUpdateAsync();
    if (!check.isAvailable) return 'none';
    const res = await Updates.fetchUpdateAsync();
    if (!res.isNew) return 'none';
    await Updates.reloadAsync();
    return 'reloading';
  } catch {
    return 'error';
  }
}