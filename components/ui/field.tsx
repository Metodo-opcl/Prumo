import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

import { Label } from './label';

/**
 * Padrão "label + descrição secundária + controle" usado nos forms.
 * Mantém o pattern visual consistente (label maior, descrição cinza
 * abaixo, controle embaixo). Inspirado em Linear/Vercel.
 */
export function Field({
  label,
  description,
  htmlFor,
  children,
  className,
}: {
  label: string;
  description?: string;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('space-y-2', className)}>
      <div>
        <Label htmlFor={htmlFor} className="mb-0 text-ink text-sm">
          {label}
        </Label>
        {description && (
          <p className="font-sans text-sm text-ink-secondary mt-0.5">
            {description}
          </p>
        )}
      </div>
      <div>{children}</div>
    </div>
  );
}
