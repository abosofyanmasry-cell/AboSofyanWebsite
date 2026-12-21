'use client';

// ============================================================
// ThemeToggle — زرار تبديل الثيم الفاتح/الداكن
// ============================================================

import { useEffect, useState } from 'react';
import { Sun, Moon, Palette } from 'lucide-react';
import { useTheme } from '@/components/providers/ThemeProvider';

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();

  const [classic, setClassic] = useState(false);
  useEffect(() => {
    setClassic(document.documentElement.getAttribute('data-design') === 'classic');
  }, []);

  const toggleDesign = () => {
    const next = !classic;
    setClassic(next);
    if (next) document.documentElement.setAttribute('data-design', 'classic');
    else document.documentElement.removeAttribute('data-design');
    try {
      localStorage.setItem('design', next ? 'classic' : 'modern');
    } catch {}
  };

  const designLabel = classic ? 'التبديل للتصميم الحديث' : 'التبديل للتصميم الكلاسيكي';

  return (
    <>
    <button
      type="button"
      onClick={toggleDesign}
      aria-label={designLabel}
      title={designLabel}
      aria-pressed={classic}
      className="inline-flex items-center justify-center w-9 h-9 rounded-full text-text-secondary hover:text-accent hover:bg-glass-white-8 transition-colors shrink-0"
    >
      <Palette size={18} />
    </button>
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === 'dark' ? 'التبديل للوضع الفاتح' : 'التبديل للوضع الداكن'}
      title={theme === 'dark' ? 'الوضع الفاتح' : 'الوضع الداكن'}
      className={
        className ??
        'inline-flex items-center justify-center w-9 h-9 rounded-full text-text-secondary hover:text-accent hover:bg-glass-white-8 transition-colors shrink-0'
      }
    >
      {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
    </button>
    </>
  );
}
