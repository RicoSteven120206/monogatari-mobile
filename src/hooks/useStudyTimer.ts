import { useApp } from '@/store/AppStore';
import { useEffect, useRef } from 'react';
import { AppState as RNAppState } from 'react-native';

const MAX_CHUNK_SECONDS = 30 * 60; // HP yang ditinggal menyala tidak dihitung lebih dari 30 menit

export function useStudyTimer(active: boolean = true) {
  const { addStudyTime } = useApp();
  const start = useRef<number | null>(null);

  useEffect(() => {
    if (!active) return;
    start.current = Date.now();

    const flush = () => {
      if (start.current === null) return;
      const sec = (Date.now() - start.current) / 1000;
      start.current = null;
      addStudyTime(Math.min(sec, MAX_CHUNK_SECONDS));
    };

    const sub = RNAppState.addEventListener('change', (st) => {
      if (st === 'active') {
        if (start.current === null) start.current = Date.now();
      } else {
        flush();
      }
    });

    return () => {
      sub.remove();
      flush();
    };
  }, [active, addStudyTime]);
}