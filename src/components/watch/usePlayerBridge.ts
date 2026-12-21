'use client';

// ============================================================
// جسر Player.js — يقرأ وقت الفيديو ويتحكم به من خارج الـ iframe.
// Bunny Stream (iframe.mediadelivery.net) يدعم هذا البروتوكول بدون أي مكتبة.
// لو المشغّل لا يدعمه (مثلاً رابط يوتيوب قديم) تتحول الحالة إلى 'unsupported'
// وتختفي المزايا المرتبطة بالوقت بهدوء بدون أي خطأ.
// ============================================================

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

export type BridgeStatus = 'idle' | 'loading' | 'ready' | 'unsupported';

export interface PlayerSnapshot {
  seconds: number;
  duration: number;
}

interface Options {
  iframeRef: RefObject<HTMLIFrameElement>;
  /** هل الـ iframe يحمل فيديو حقيقيًا (وليس about:blank)؟ */
  active: boolean;
  /** يتغير مع تغيّر الفيديو ليُعاد تهيئة الجسر */
  resetKey: string;
  onReady?: () => void;
  onTimeUpdate?: (snap: PlayerSnapshot) => void;
  onPlay?: () => void;
  onPause?: () => void;
  onEnded?: () => void;
}

const EVENTS = ['timeupdate', 'play', 'pause', 'ended'] as const;
const UNSUPPORTED_AFTER_MS = 7000;

export function usePlayerBridge(opts: Options) {
  const { iframeRef, active, resetKey } = opts;
  const [status, setStatus] = useState<BridgeStatus>('idle');
  const [playing, setPlaying] = useState(false);

  // نحتفظ بآخر نسخة من الدوال حتى لا نعيد تسجيل المستمعين مع كل render
  const cbRef = useRef(opts);
  cbRef.current = opts;

  const snapRef = useRef<PlayerSnapshot>({ seconds: 0, duration: 0 });
  const readyRegisteredRef = useRef(false);
  const fallbackRegisteredRef = useRef(false);
  const gotMessageRef = useRef(false);

  const targetOrigin = useCallback((): string | null => {
    const src = iframeRef.current?.src;
    if (!src || src === 'about:blank') return null;
    try {
      return new URL(src).origin;
    } catch {
      return null;
    }
  }, [iframeRef]);

  const send = useCallback(
    (method: string, value?: unknown) => {
      const win = iframeRef.current?.contentWindow;
      const origin = targetOrigin();
      if (!win || !origin) return;
      const payload: Record<string, unknown> = { context: 'player.js', version: '0.0.11', method };
      if (value !== undefined) payload.value = value;
      win.postMessage(JSON.stringify(payload), origin);
    },
    [iframeRef, targetOrigin]
  );

  // التسجيل الموثوق يتم بعد حدث ready؛ والتسجيل الاحتياطي (بعد التحميل) قد يضيع لو كان
  // المشغّل لم يجهز بعد، لذلك لا نمنع تسجيل ready حتى لو سبقه احتياطي (التكرار آمن:
  // نتجاهل التحديثات المتطابقة أدناه).
  const register = useCallback(
    (reason: 'ready' | 'fallback') => {
      if (reason === 'ready') {
        if (readyRegisteredRef.current) return;
        readyRegisteredRef.current = true;
      } else {
        if (fallbackRegisteredRef.current || readyRegisteredRef.current) return;
        fallbackRegisteredRef.current = true;
      }
      EVENTS.forEach((ev) => send('addEventListener', ev));
    },
    [send]
  );

  // إعادة التهيئة عند تغيّر الفيديو/تفعيل الـ iframe
  useEffect(() => {
    readyRegisteredRef.current = false;
    fallbackRegisteredRef.current = false;
    gotMessageRef.current = false;
    snapRef.current = { seconds: 0, duration: 0 };
    setPlaying(false);
    if (!active) {
      setStatus('idle');
      return;
    }
    setStatus('loading');

    // احتياطي: لو لم يصل حدث ready نسجّل المستمعين بعد تحميل الـ iframe بقليل
    const fallback = window.setTimeout(() => register('fallback'), 1500);
    const giveUp = window.setTimeout(() => {
      if (!gotMessageRef.current) setStatus('unsupported');
    }, UNSUPPORTED_AFTER_MS);
    return () => {
      window.clearTimeout(fallback);
      window.clearTimeout(giveUp);
    };
  }, [active, resetKey, register]);

  useEffect(() => {
    if (!active) return;

    const onMessage = (e: MessageEvent) => {
      const win = iframeRef.current?.contentWindow;
      if (!win || e.source !== win) return;

      let data: unknown = e.data;
      if (typeof data === 'string') {
        try {
          data = JSON.parse(data);
        } catch {
          return;
        }
      }
      if (!data || typeof data !== 'object') return;
      const msg = data as { context?: string; event?: string; value?: unknown };
      if (msg.context !== 'player.js') return;

      gotMessageRef.current = true;
      const cb = cbRef.current;

      switch (msg.event) {
        case 'ready':
          setStatus('ready');
          register('ready');
          cb.onReady?.();
          break;
        case 'timeupdate': {
          const v = (msg.value || {}) as { seconds?: number; duration?: number };
          const seconds = typeof v.seconds === 'number' ? v.seconds : snapRef.current.seconds;
          const duration = typeof v.duration === 'number' ? v.duration : snapRef.current.duration;
          const prev = snapRef.current;
          if (prev.seconds === seconds && prev.duration === duration) break; // تحديث مكرر
          snapRef.current = { seconds, duration };
          setStatus((st) => (st === 'ready' ? st : 'ready'));
          cb.onTimeUpdate?.(snapRef.current);
          break;
        }
        case 'play':
          setPlaying(true);
          cb.onPlay?.();
          break;
        case 'pause':
          setPlaying(false);
          cb.onPause?.();
          break;
        case 'ended':
          setPlaying(false);
          cb.onEnded?.();
          break;
        default:
          break;
      }
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [active, iframeRef, register]);

  const seek = useCallback(
    (seconds: number, andPlay = false) => {
      const s = Math.max(0, seconds);
      send('setCurrentTime', s);
      snapRef.current = { ...snapRef.current, seconds: s };
      if (andPlay) send('play');
    },
    [send]
  );

  return {
    status,
    playing,
    seek,
    play: useCallback(() => send('play'), [send]),
    pause: useCallback(() => send('pause'), [send]),
    getSnapshot: useCallback(() => snapRef.current, []),
    /** يُستدعى من onLoad الخاص بالـ iframe */
    handleIframeLoad: useCallback(() => {
      window.setTimeout(() => register('fallback'), 800);
    }, [register]),
  };
}
