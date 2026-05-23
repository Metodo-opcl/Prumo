'use client';

import { ReactNode, useCallback, useEffect, useRef } from 'react';

import { cn } from '@/lib/utils';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  children: ReactNode;
}

const sizes: Record<NonNullable<ModalProps['size']>, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-2xl',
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
      className="rounded-card p-0 bg-transparent backdrop:bg-ink/40 backdrop:backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'bg-surface-card rounded-card shadow-card border w-[calc(100vw-2rem)] p-6',
          sizes[size],
          className,
        )}
      >
        {(title || description) && (
          <header className="mb-4">
            {title && (
              <h2 className="font-display text-2xl text-ink">{title}</h2>
            )}
            {description && (
              <p className="font-sans text-sm text-ink-secondary mt-1">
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
