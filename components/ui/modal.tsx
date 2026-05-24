'use client';

import { ReactNode, useCallback, useEffect, useRef } from 'react';

import { cn } from '@/lib/utils';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  /** Esconde o botão "×" no canto. Use quando o modal tiver controles próprios. */
  hideCloseButton?: boolean;
  children: ReactNode;
}

const sizes: Record<NonNullable<ModalProps['size']>, string> = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

/**
 * Wrapper sobre <dialog> nativo: showModal() entrega foco preso, ESC e backdrop
 * sem JS extra. Click no backdrop fecha; ESC dispara onClose via onCancel.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  size = 'md',
  className,
  hideCloseButton,
  children,
}: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const handleCancel = useCallback(
    (e: React.SyntheticEvent<HTMLDialogElement>) => {
      e.preventDefault();
      onClose();
    },
    [onClose],
  );

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLDialogElement>) => {
      if (e.target === e.currentTarget) onClose();
    },
    [onClose],
  );

  return (
    <dialog
      ref={ref}
      onCancel={handleCancel}
      onClick={handleClick}
      className="rounded-card p-0 bg-transparent backdrop:bg-ink/50 backdrop:backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'relative bg-surface-card rounded-card shadow-modal w-[calc(100vw-2rem)] p-8 max-h-[90vh] overflow-y-auto',
          sizes[size],
          className,
        )}
      >
        {!hideCloseButton && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="absolute top-4 right-4 w-8 h-8 inline-flex items-center justify-center rounded-lg text-ink-secondary hover:bg-surface hover:text-ink transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-light"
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
        )}

        {(title || description) && (
          <header className="mb-6 pr-10">
            {title && (
              <h2 className="font-display text-2xl text-ink">{title}</h2>
            )}
            {description && (
              <p className="font-sans text-sm text-ink-secondary mt-1.5">
                {description}
              </p>
            )}
          </header>
        )}
        {children}
      </div>
    </dialog>
  );
}
