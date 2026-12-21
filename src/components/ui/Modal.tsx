'use client';

import React, { useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// ── Types ──

export type ModalSize = 'sm' | 'md' | 'lg';

export interface ModalProps {
  /** Whether the modal is open */
  isOpen: boolean;
  /** Close callback */
  onClose: () => void;
  /** Modal size */
  size?: ModalSize;
  /** Modal title (for accessibility) */
  title?: string;
  /** Modal content */
  children: React.ReactNode;
  /** Additional className for the modal panel */
  className?: string;
}

// ── Size Classes ──

const sizeClasses: Record<ModalSize, string> = {
  sm: 'max-w-[384px]',
  md: 'max-w-[512px]',
  lg: 'max-w-[640px]',
};

// ── Animation Variants ──

const backdropVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.2, ease: 'easeOut' as const } },
  exit: { opacity: 0, transition: { duration: 0.15, ease: 'easeIn' as const } },
};

const panelVariants = {
  hidden: { opacity: 0, scale: 0.95 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.2, ease: 'easeOut' as const },
  },
  exit: {
    opacity: 0,
    scale: 0.95,
    transition: { duration: 0.15, ease: 'easeIn' as const },
  },
};

// ── Component ──

function Modal({ isOpen, onClose, size = 'md', title, children, className }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const previousActiveElement = useRef<Element | null>(null);

  // ── Body scroll lock ──
  useEffect(() => {
    if (isOpen) {
      previousActiveElement.current = document.activeElement;
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // ── Focus trap ──
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }

      if (e.key === 'Tab' && panelRef.current) {
        const focusableElements = panelRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        const firstFocusable = focusableElements[0];
        const lastFocusable = focusableElements[focusableElements.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === firstFocusable) {
            e.preventDefault();
            lastFocusable?.focus();
          }
        } else {
          if (document.activeElement === lastFocusable) {
            e.preventDefault();
            firstFocusable?.focus();
          }
        }
      }
    },
    [onClose]
  );

  // ── Focus first element on open ──
  useEffect(() => {
    if (isOpen && panelRef.current) {
      const firstFocusable = panelRef.current.querySelector<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      // Delay to let animation start
      const timer = setTimeout(() => firstFocusable?.focus(), 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // ── Restore focus on close ──
  useEffect(() => {
    if (!isOpen && previousActiveElement.current) {
      const el = previousActiveElement.current as HTMLElement;
      el?.focus?.();
    }
  }, [isOpen]);

  // ── Render ──
  if (typeof window === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="modal-backdrop"
          className="fixed inset-0 z-modal-bg flex items-center justify-center p-4"
          variants={backdropVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          style={{ backgroundColor: 'var(--color-overlay)' }}
          onClick={(e) => {
            // Close on backdrop click
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            ref={panelRef}
            key="modal-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? 'modal-title' : undefined}
            className={cn(
              // Base glass panel
              'relative w-full rounded-xl',
              'bg-[var(--color-surface-glass)] border border-glass-white-15 backdrop-blur-sm',
              'shadow-modal',
              // Focus trap container
              'outline-none',
              // Size
              sizeClasses[size],
              className
            )}
            variants={panelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onKeyDown={handleKeyDown}
            tabIndex={-1}
          >
            {/* Close button — top-left for RTL */}
            <button
              type="button"
              onClick={onClose}
              className={cn(
                'absolute top-4 left-4',
                'inline-flex items-center justify-center',
                'h-8 w-8 rounded-md',
                'text-text-secondary hover:text-text-primary hover:bg-glass-white-8',
                'transition-colors duration-150',
                'focus-visible:outline-none'
              )}
              aria-label="إغلاق"
            >
              <X size={18} />
            </button>

            {/* Title */}
            {title && (
              <h2
                id="modal-title"
                className="text-xl font-semibold text-text-primary px-6 pt-6 pb-2"
              >
                {title}
              </h2>
            )}

            {/* Content */}
            <div className={cn('p-6', title && 'pt-2')}>{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

export { Modal };
