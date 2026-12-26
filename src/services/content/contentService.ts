import { ENV } from '@/config/env';
import { BUNDLED_CONTENT } from '@/data/content';
import type { AppContent } from '@/types/content';
import { BACKEND_FEATURES } from '../api/backendV1';
import { api } from '../api/endpoints';
import { ApiError, userMessage } from '../api/errors';
import { loadCachedContent, saveCachedContent } from './contentCache';
import { contentFromDto, validateContent } from './contentMapper';

export async function loadInitialContent(): Promise<AppContent> {
  const cached = await loadCachedContent();
  if (cached && validateContent(cached).length === 0) return cached;
  return BUNDLED_CONTENT;
}

export type RefreshResult =
  | { status: 'updated'; content: AppContent }
  | { status: 'up_to_date' }
  | { status: 'offline' }
  | { status: 'invalid'; problems: string[] }   // konten dari server rusak → tidak dipakai
  | { status: 'error'; message: string };

/** Cek dan unduh konten terbaru. Tidak pernah melempar error. */
export async function refreshContent(currentVersion: number): Promise<RefreshResult> {
  if (ENV.offlineOnly) return { status: 'offline' };
  // backend tim belum punya endpoint konten sekaligus → pakai konten bawaan / cache
  if (!BACKEND_FEATURES.contentBundle) return { status: 'up_to_date' };
  try {
    const { version } = await api.contentVersion();
    if (version <= currentVersion) return { status: 'up_to_date' };

    const dto = await api.content(version);
    const content = contentFromDto(dto);
    const problems = validateContent(content);
    if (problems.length > 0) {
      console.warn('[konten] versi', version, 'ditolak:', problems);
      return { status: 'invalid', problems };
    }

    await saveCachedContent(content);
    return { status: 'updated', content };
  } catch (e) {
    if (e instanceof ApiError && (e.kind === 'network' || e.kind === 'timeout' || e.kind === 'offline')) {
      return { status: 'offline' };
    }
    return { status: 'error', message: userMessage(e) };
  }
}