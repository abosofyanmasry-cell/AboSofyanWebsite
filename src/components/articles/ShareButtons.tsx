'use client';

import { useState } from 'react';
import { Check, Link2, MessageCircle } from 'lucide-react';
import { FacebookIcon, TwitterIcon } from '@/components/ui/SocialIcons';

export function ShareButtons({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

  const url = () => (typeof window !== 'undefined' ? window.location.href : '');
  const open = (href: string) => window.open(href, '_blank', 'noopener,noreferrer,width=640,height=560');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url());
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* تجاهل */
    }
  };

  const btn =
    'inline-flex h-10 w-10 items-center justify-center rounded-full border border-glass-white-10 bg-[var(--color-bg-secondary)] text-text-secondary transition-all hover:-translate-y-0.5 hover:border-[var(--accent-line)] hover:text-accent';

  return (
    <div className="flex items-center gap-2">
      <button type="button" className={btn} onClick={() => open(`https://wa.me/?text=${encodeURIComponent(`${title}\n${url()}`)}`)} aria-label="مشاركة عبر واتساب">
        <MessageCircle size={18} />
      </button>
      <button type="button" className={btn} onClick={() => open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url())}`)} aria-label="مشاركة على فيسبوك">
        <FacebookIcon size={18} />
      </button>
      <button type="button" className={btn} onClick={() => open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url())}`)} aria-label="مشاركة على إكس">
        <TwitterIcon size={16} />
      </button>
      <button type="button" className={btn} onClick={copy} aria-label="نسخ الرابط">
        {copied ? <Check size={18} className="text-success" /> : <Link2 size={18} />}
      </button>
    </div>
  );
}
