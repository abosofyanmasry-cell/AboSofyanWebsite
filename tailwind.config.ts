import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Background — يتغيّر تلقائيًا مع الثيم الداكن عبر متغيرات CSS
        bg: {
          DEFAULT: 'var(--color-bg-default)',
          end: 'var(--color-bg-end)',
          secondary: 'var(--color-bg-secondary)',
        },
        // Primary Accent (Orange) — driven by CSS vars so the admin can change it at runtime
        accent: {
          50: 'var(--color-orange-50)',
          100: 'var(--color-orange-100)',
          200: 'var(--color-orange-200)',
          300: 'var(--color-orange-300)',
          400: 'var(--color-orange-400)',
          500: 'var(--color-orange-500)',
          600: 'var(--color-orange-600)',
          700: 'var(--color-orange-700)',
          800: 'var(--color-orange-800)',
          900: 'var(--color-orange-900)',
          DEFAULT: 'var(--color-orange-500)',
          // لون نص الأزرار/الروابط: داكن في الثيم الفاتح وفاتح في الداكن لتباين أوضح
          text: 'var(--color-accent-text)',
          solid: 'var(--color-accent-solid)',
          'solid-hover': 'var(--color-accent-solid-hover)',
        },
        // Secondary Accent (Navy — deep/indigo tones) — driven by CSS vars
        navy: {
          50: 'var(--color-navy-50)',
          100: 'var(--color-navy-100)',
          200: 'var(--color-navy-200)',
          300: 'var(--color-navy-300)',
          400: 'var(--color-navy-400)',
          500: 'var(--color-navy-500)',
          600: 'var(--color-navy-600)',
          700: 'var(--color-navy-700)',
          800: 'var(--color-navy-800)',
          900: 'var(--color-navy-900)',
          DEFAULT: 'var(--color-navy-900)',
        },
        // Text — يتغيّر تلقائيًا مع الثيم الداكن عبر متغيرات CSS
        text: {
          primary: 'var(--color-text-primary)',
          secondary: 'var(--color-text-secondary)',
          muted: 'var(--color-text-muted)',
          disabled: 'var(--color-text-disabled)',
          inverse: 'var(--color-text-inverse)',
        },
        // Glass utility — يتغيّر تلقائيًا مع الثيم الداكن عبر متغيرات CSS
        glass: {
          white: {
            '4': 'var(--glass-white-4)',
            '6': 'var(--glass-white-6)',
            '8': 'var(--glass-white-8)',
            '10': 'var(--glass-white-10)',
            '15': 'var(--glass-white-15)',
            '20': 'var(--glass-white-20)',
          },
        },
        // Status
        success: '#34D399',
        warning: '#FBBF24',
        error: '#F87171',
        info: '#60A5FA',
      },

      fontFamily: {
        heading: ['var(--font-cairo)', 'system-ui', '-apple-system', 'sans-serif'],
        body: ['var(--font-cairo)', 'system-ui', '-apple-system', 'sans-serif'],
        arabic: ['var(--font-cairo)', 'system-ui', '-apple-system', 'sans-serif'],
        quran: ['var(--font-amiri)', 'Traditional Arabic', 'serif'],
        mono: ['ui-monospace', 'SF Mono', 'monospace'],
      },

      fontSize: {
        xs: ['0.75rem', { lineHeight: '1.5' }],
        sm: ['0.875rem', { lineHeight: '1.6' }],
        base: ['1rem', { lineHeight: '1.8' }],
        lg: ['1.125rem', { lineHeight: '1.7' }],
        xl: ['1.25rem', { lineHeight: '1.5' }],
        '2xl': ['1.5rem', { lineHeight: '1.4' }],
        '3xl': ['1.875rem', { lineHeight: '1.3' }],
        '4xl': ['2.25rem', { lineHeight: '1.2' }],
        '5xl': ['3rem', { lineHeight: '1.15' }],
        '6xl': ['3.75rem', { lineHeight: '1.1' }],
      },

      borderRadius: {
        sm: '0.5rem',
        md: '1rem',
        lg: '1.5rem',
        xl: '2rem',
        '2xl': '2.5rem',
      },

      boxShadow: {
        card: '0 1px 3px rgba(15, 23, 42, 0.08), 0 1px 2px rgba(15, 23, 42, 0.04)',
        'card-hov': '0 4px 12px rgba(15, 23, 42, 0.10), 0 2px 4px rgba(15, 23, 42, 0.06)',
        glass: '0 0 30px rgba(249, 115, 22, 0.10)',
        modal: '0 12px 48px rgba(15, 23, 42, 0.18)',
      },

      zIndex: {
        dropdown: 'var(--z-dropdown)',
        sticky: 'var(--z-sticky)',
        navbar: 'var(--z-navbar)',
        'modal-bg': 'var(--z-modal-bg)',
        modal: 'var(--z-modal)',
        popover: 'var(--z-popover)',
        tooltip: 'var(--z-tooltip)',
        toast: 'var(--z-toast)',
      },

      backdropBlur: {
        xs: '8px',
        sm: '16px',
        md: '20px',
        lg: '24px',
        xl: '40px',
      },

      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
        '28': '7rem',
        '30': '7.5rem',
        '34': '8.5rem',
      },

      transitionDuration: {
        '250': '250ms',
      },

      animation: {
        shimmer: 'shimmer 12s ease-in-out infinite',
      },

      keyframes: {
        shimmer: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
      },
    },
  },
  plugins: [],
};

export default config;
