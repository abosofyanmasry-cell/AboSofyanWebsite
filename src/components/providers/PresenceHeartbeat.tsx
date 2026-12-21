// ============================================================
// Presence Heartbeat — يحدّث "آخر ظهور" للمستخدم بشكل دوري
// ============================================================

'use client';

import { useEffect } from 'react';
import { useSession } from 'next-auth/react';

const HEARTBEAT_INTERVAL_MS = 5 * 60_000; // كل 5 دقائق (كان دقيقة) لتخفيف استهلاك الـ CPU على Vercel

let lastBeatAt = 0;

function sendHeartbeat(minGapMs = 3000) {
  // منع النبضات المتكررة (hidden + pagehide + beforeunload تحدث معًا عند الإغلاق).
  // عند العودة للتبويب نستخدم فاصلاً أطول (30ث) حتى لا يتحول التنقل بين التبويبات إلى كتابات متكررة في القاعدة.
  const now = Date.now();
  if (now - lastBeatAt < minGapMs) return;
  lastBeatAt = now;
  try {
    // sendBeacon أفضل هنا لأنه بيضمن إرسال الطلب حتى لو التبويب بيتقفل
    if (navigator.sendBeacon) {
      navigator.sendBeacon('/api/heartbeat', new Blob());
    } else {
      fetch('/api/heartbeat', { method: 'POST', keepalive: true });
    }
  } catch {
    // تجاهل أي خطأ شبكة بسيط — مش حرج
  }
}

export function PresenceHeartbeat() {
  const { status } = useSession();

  useEffect(() => {
    if (status !== 'authenticated') return;
    // أثناء شاشة الصيانة لا نرسل نبضات (لتخفيف الضغط على السيرفر)
    if ((window as unknown as { __MAINTENANCE__?: boolean }).__MAINTENANCE__) return;

    // نبضة فورية عند فتح الصفحة
    sendHeartbeat();

    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') sendHeartbeat();
    }, HEARTBEAT_INTERVAL_MS);

    // نبضة إضافية لحظة ما المستخدم يسيب الصفحة/يقفل التبويب، عشان
    // "آخر ظهور" يبقى قريب جدًا من وقت الخروج الفعلي
    const handleLeave = () => sendHeartbeat();
    const handleVisibility = () => {
      // عند الإخفاء نرسل نبضة فورًا (آخر ظهور دقيق)؛ وعند العودة نرسل فقط لو مرّ 30 ثانية
      if (document.visibilityState === 'hidden') sendHeartbeat();
      else sendHeartbeat(30_000);
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handleLeave);
    window.addEventListener('beforeunload', handleLeave);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handleLeave);
      window.removeEventListener('beforeunload', handleLeave);
    };
  }, [status]);

  return null;
}
