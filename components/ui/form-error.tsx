import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

export function FormError({
  id,
  children,
  className,
}: {
  id?: string;
  children?: ReactNode;
  className?: string;
}) {
  if (!children) return null;
  return (
    <p
      id={id}
      role="alert"
      className={cn('text-sm font-sans text-danger mt-1.5', className)}
    >
      {children}
    </p>
  );
}
