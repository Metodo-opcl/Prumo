import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

/**
 * "?" pequeno com tooltip via title= HTML nativo. Sem JS, sem dep.
 * Suficiente para a maioria dos hints do Bloco 2; substituir por
 * tooltip rich quando a UX exigir (hover popup com formatacao).
 */
export function Hint({
  text,
  children,
  className,
}: {
  text: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <span className={cn('inline-flex items-center gap-1.5', className)}>
      {children}
      <span
        role="img"
        aria-label={text}
        title={text}
        className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-border text-ink-secondary text-[10px] font-mono cursor-help"
      >
        ?
      </span>
    </span>
  );
}
