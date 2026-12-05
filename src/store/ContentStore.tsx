import { BUNDLED_CONTENT } from '@/data/content';
import { loadInitialContent, refreshContent, type RefreshResult } from '@/services/content/contentService';
import type { AppContent } from '@/types/content';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

type ContentCtx = {
  content: AppContent;
  ready: boolean;                    // konten awal sudah dimuat
  refreshing: boolean;
  lastRefresh: RefreshResult | null;
  refresh: () => Promise<void>;
};

const Ctx = createContext<ContentCtx | null>(null);

export function ContentProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<AppContent>(BUNDLED_CONTENT);
  const [ready, setReady] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<RefreshResult | null>(null);
  const versionRef = useRef(BUNDLED_CONTENT.version);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    const res = await refreshContent(versionRef.current);
    if (res.status === 'updated') {
      versionRef.current = res.content.version;
      setContent(res.content);
    }
    setLastRefresh(res);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    let alive = true;
    loadInitialContent()
      .then((c) => {
        if (!alive) return;
        versionRef.current = c.version;
        setContent(c);
      })
      .finally(() => {
        if (!alive) return;
        setReady(true);
        void refresh(); // cek versi baru tanpa menahan tampilan
      });
    return () => {
      alive = false;
    };
  }, [refresh]);

  const value = useMemo(
    () => ({ content, ready, refreshing, lastRefresh, refresh }),
    [content, ready, refreshing, lastRefresh, refresh],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useContentStore(): ContentCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useContentStore harus dipakai di dalam <ContentProvider>');
  return ctx;
}