'use client';

import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// ── Types ──

export type ToastVariant = 'success' | 'error' | 'info' | 'warning';

export interface ToastData {
  id: string;
  message: string;
  variant: ToastVariant;
  duration?: number;
}

interface ToastContextValue {
  toast: (message: string, variant?: ToastVariant, duration?: number) => void;
  dismissToast: (id: string) => void;
}

// ── Icons ──

const toastIcons: Record<ToastVariant, React.ReactNode> = {
  success: <CheckCircle size={18} className="text-success" />,
  error: <AlertCircle size={18} className="text-error" />,
  warning: <AlertTriangle size={18} className="text-warning" />,
  info: <Info size={18} className="text-info" />,
};

// ── Context ──

const ToastContext = createContext<ToastContextValue | null>(null);

// ── Hook ──

function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}

// ── Individual Toast Item ──

interface ToastItemProps {
  toast: ToastData;
  onDismiss: (id: string) => void;
}

function ToastItem({ toast: t, onDismiss }: ToastItemProps) {
  const timerRef = useRef<ReturnType<typeof setTimeout>>();
  const duration = t.duration ?? 4000;

  useEffect(() => {
    timerRef.current = setTimeout(() => {
      onDismiss(t.id);
    }, duration);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [t.id, duration, onDismiss]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.95 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className={cn(
        'flex items-center gap-3',
        'px-4 py-3 rounded-md',
        'bg-[var(--color-surface-glass)] border border-glass-white-20 backdrop-blur-lg',
        'shadow-lg',
        'min-w-[280px] max-w-[400px]',
        'pointer-events-auto'
      )}
      role="alert"
      aria-live="assertive"
    >
      {/* Icon */}
      <span className="shrink-0">{toastIcons[t.variant]}</span>

      {/* Message */}
      <p className="flex-1 text-sm text-text-primary">{t.message}</p>

      {/* Dismiss button */}
      <button
        type="button"
        onClick={() => onDismiss(t.id)}
        className={cn(
          'shrink-0 inline-flex items-center justify-center',
          'w-5 h-5 rounded-sm',
          'text-text-muted hover:text-text-primary hover:bg-glass-white-8',
          'transition-colors duration-150',
          'focus-visible:outline-none'
        )}
        aria-label="إغلاق"
      >
        <X size={14} />
      </button>
    </motion.div>
  );
}

// ── Toast Provider ──

interface ToastProviderProps {
  children: React.ReactNode;
}

function ToastProvider({ children }: ToastProviderProps) {
  const [toasts, setToasts] = useState<ToastData[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, variant: ToastVariant = 'info', duration?: number) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      setToasts((prev) => [...prev, { id, message, variant, duration }]);
    },
    []
  );

  return (
    <ToastContext.Provider value={{ toast, dismissToast }}>
      {children}

      {/* Toast container — fixed bottom-center */}
      <div
        className={cn(
          'fixed bottom-6 left-1/2 -translate-x-1/2 z-[800]',
          'flex flex-col items-center gap-2',
          'pointer-events-none'
        )}
        aria-live="polite"
        aria-relevant="additions removals"
      >
        <AnimatePresence mode="popLayout">
          {toasts.map((t) => (
            <ToastItem key={t.id} toast={t} onDismiss={dismissToast} />
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export { ToastProvider, ToastContext, useToast };
export type { ToastContextValue };
