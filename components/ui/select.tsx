import { SelectHTMLAttributes, forwardRef } from 'react';

import { cn } from '@/lib/utils';

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  error?: boolean;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  function Select({ error, className, children, ...props }, ref) {
    return (
      <select
        ref={ref}
        aria-invalid={error || undefined}
        className={cn(
          'w-full h-11 px-3 rounded bg-surface-card text-ink font-sans',
          'border',
          'transition-colors duration-150',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-light focus-visible:border-primary',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          error &&
            'border-danger focus-visible:ring-danger/40 focus-visible:border-danger',
          className,
        )}
        {...props}
      >
        {children}
      </select>
    );
  },
);
