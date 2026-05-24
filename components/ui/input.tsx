import { InputHTMLAttributes, forwardRef } from 'react';

import { cn } from '@/lib/utils';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  function Input({ error, className, ...props }, ref) {
    return (
      <input
        ref={ref}
        aria-invalid={error || undefined}
        className={cn(
          'w-full h-12 px-4 rounded-xl bg-surface-card text-ink font-sans text-base',
          'border-2 placeholder:text-ink-muted',
          'transition-colors duration-150',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-light focus-visible:border-primary',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          error &&
            'border-danger focus-visible:ring-2 focus-visible:ring-danger focus-visible:border-danger',
          className,
        )}
        {...props}
      />
    );
  },
);
