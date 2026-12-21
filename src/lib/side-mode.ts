'use client';

// ============================================================
// وضع القائمة الجانبية (كاملة / مصغّرة) — مشترك بين لوحة الطالب ولوحة المدير واللعبة.
// بيتحفظ في المتصفح وبيتطبّق عن طريق data-side="mini" على <html> (القواعد في globals.css).
// ============================================================

import { useCallback, useEffect, useState } from 'react';

export type SideMode = 'full' | 'mini';

const KEY = 'ui-side';
const EVT = 'ui-side-change';

function read(): SideMode {
  try {
    return localStorage.getItem(KEY) === 'mini' ? 'mini' : 'full';
  } catch {
    return 'full';
  }
}

function apply(m: SideMode) {
  const root = document.documentElement;
  if (m === 'mini') root.setAttribute('data-side', 'mini');
  else root.removeAttribute('data-side');
}

export function useSideMode() {
  const [mode, setModeState] = useState<SideMode>('full');

  useEffect(() => {
    const sync = () => {
      const m = read();
      setModeState(m);
      apply(m);
    };
    sync();
    window.addEventListener(EVT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const setMode = useCallback((m: SideMode) => {
    try {
      localStorage.setItem(KEY, m);
    } catch {
      /* تجاهل */
    }
    apply(m);
    window.dispatchEvent(new Event(EVT));
  }, []);

  const toggle = useCallback(() => setMode(read() === 'mini' ? 'full' : 'mini'), [setMode]);

  return { mode, setMode, toggle };
}
