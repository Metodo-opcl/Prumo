'use client';

import { ReactNode, useCallback, useEffect } from 'react';

import { cn } from '@/lib/utils';

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  className?: string;
}

export function Drawer({ open, onClose, title, children, className }: DrawerProps) {
  const handleEsc = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    },
    [onClose],
  );

  useEffect(() => {
    if (!open) return;
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [open, handleEsc]);

  if (!open) return null;

  return (
    <>
      <div
        className="fixed inset-0 bg-ink/40 z-40"
        aria-hidden="true"
        onClick={onClose}
      />
      <aside
        className={cn(
          'fixed right-0 top-0 h-full w-[440px] max-w-[calc(100vw-2rem)] bg-surface-card shadow-modal z-50 flex flex-col',
          className,
        )}
        role="dialog"
        aria-modal="true"
      >
        <header className="flex items-center justify-between px-6 py-5 border-b border-DEFAULT">
          {title && (
            <h2 className="font-display text-xl text-ink pr-4">{title}</h2>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="ml-auto shrink-0 w-8 h-8 inline-flex items-center justify-center rounded-lg text-ink-secondary hover:bg-surface hover:text-ink transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-light"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </aside>
    </>
  );
}
