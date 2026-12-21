'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { getWhatsAppLink } from '@/lib/whatsapp';

// Official WhatsApp glyph (not the generic lucide "message" icon)
function WhatsAppIcon({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path d="M16.004 3C9.377 3 4 8.373 4 15c0 2.294.638 4.44 1.744 6.27L4 29l7.9-1.706A11.94 11.94 0 0 0 16.004 27C22.63 27 28 21.627 28 15S22.63 3 16.004 3Zm0 21.75c-1.885 0-3.64-.516-5.15-1.412l-.37-.219-4.69 1.013 1.037-4.567-.24-.375A9.71 9.71 0 0 1 5.25 15c0-5.937 4.817-10.75 10.754-10.75S26.75 9.063 26.75 15 21.94 24.75 16.004 24.75Zm5.93-8.145c-.324-.163-1.917-.946-2.214-1.055-.297-.108-.513-.163-.729.163-.216.325-.837 1.055-1.026 1.271-.189.216-.378.244-.702.081-.324-.163-1.368-.504-2.606-1.608-.963-.859-1.614-1.92-1.803-2.245-.189-.325-.02-.5.143-.663.146-.146.324-.379.486-.568.163-.19.216-.325.324-.542.108-.216.054-.406-.027-.569-.081-.163-.729-1.756-.999-2.406-.263-.633-.53-.547-.729-.557l-.621-.011c-.216 0-.567.081-.864.406-.297.325-1.134 1.108-1.134 2.7 0 1.593 1.161 3.132 1.323 3.348.162.216 2.286 3.492 5.538 4.897.774.334 1.377.534 1.848.683.776.247 1.482.212 2.041.129.623-.093 1.917-.783 2.187-1.54.27-.758.27-1.408.189-1.541-.081-.135-.297-.216-.621-.379Z" />
    </svg>
  );
}

export interface WhatsAppFloatButtonProps {
  phoneNumber: string;
  message?: string;
}

function WhatsAppFloatButton({ phoneNumber, message }: WhatsAppFloatButtonProps) {
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname() || '';
  // صفحات الدورة/الباقة فيها شريط شراء ثابت أسفل الجوال — نرفع الزر فوقه عشان ما يغطيش زر "اشتر الآن"
  const hasMobileBuyBar = /^\/(courses|course-bundle)\/[^/]+\/?$/.test(pathname);

  useEffect(() => {
    setMounted(true);
  }, []);

  const href = message
    ? getWhatsAppLink(message)
    : `https://wa.me/${phoneNumber.replace(/[^0-9]/g, '')}`;

  return (
    <motion.div
      data-html2canvas-ignore="true"
      style={{ marginBottom: 'env(safe-area-inset-bottom, 0px)' }}
      className={cn(
        'fixed left-4 md:left-6 z-[700] group print:hidden',
        // الجوال: أسفل اليسار. الكمبيوتر: فوق زر العودة للأعلى (48px + مسافة 16px)
        hasMobileBuyBar ? 'bottom-24 md:bottom-[10.5rem] lg:bottom-[5.5rem]' : 'bottom-6 md:bottom-[5.5rem]'
      )}
      initial={{ opacity: 0, scale: 0.5 }}
      animate={
        mounted
          ? { opacity: 1, scale: 1 }
          : { opacity: 0, scale: 0.5 }
      }
      transition={{
        type: 'spring',
        stiffness: 300,
        damping: 15,
        mass: 0.8,
        delay: 0.5,
      }}
    >
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="تواصل معنا عبر واتساب"
        className={cn(
          'flex items-center justify-center',
          'w-14 h-14 rounded-full',
          'bg-[#25D366] text-white',
          'shadow-lg hover:shadow-xl',
          'transition-all duration-150 motion-reduce:transition-none',
          'hover:scale-110 active:scale-95',
          'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-offset-2 focus-visible:ring-[#128C7E]'
        )}
      >
        <WhatsAppIcon size={28} />
      </a>

      {/* Tooltip */}
      <div
        className={cn(
          'absolute bottom-0 left-[calc(100%+12px)]',
          'hidden md:block',
          'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150',
          'pointer-events-none'
        )}
      >
        <div
          className={cn(
            'whitespace-nowrap px-3 py-2 rounded-md text-xs',
            'bg-[var(--color-surface-glass)] backdrop-blur-md border border-glass-white-10',
            'text-text-primary shadow-glass'
          )}
        >
          تواصل معنا عبر واتساب
        </div>
      </div>
    </motion.div>
  );
}

export { WhatsAppFloatButton };
