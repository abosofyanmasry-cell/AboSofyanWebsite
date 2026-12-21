'use client';

// ============================================================
// ThemeToggle — زرار تبديل الثيم الفاتح/الداكن
// ============================================================

import { Sun, Moon } from 'lucide-react';
import { useTheme } from '@/components/providers/ThemeProvider';

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();

  return (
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
  );
}
