import { TextareaHTMLAttributes, forwardRef } from 'react';

import { cn } from '@/lib/utils';

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea({ error, className, ...props }, ref) {
    return (
      <textarea
        ref={ref}
        aria-invalid={error || undefined}
        className={cn(
          'w-full px-4 py-3 rounded-xl bg-surface-card text-ink font-sans text-base',
          'border-2 placeholder:text-ink-muted',
          'transition-colors duration-150 resize-y min-h-[110px]',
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
