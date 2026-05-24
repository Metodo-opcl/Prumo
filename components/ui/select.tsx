import { SelectHTMLAttributes, forwardRef } from 'react';

import { cn } from '@/lib/utils';

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  error?: boolean;
}

// SVG chevron embutido como background-image (cor #4A4A4A — text-secondary).
const CHEVRON =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%234A4A4A' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'><polyline points='6 9 12 15 18 9'/></svg>\")";

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  function Select({ error, className, children, ...props }, ref) {
    return (
      <select
        ref={ref}
        aria-invalid={error || undefined}
        className={cn(
          'w-full h-12 px-4 pr-10 rounded-xl bg-surface-card text-ink font-sans text-base',
          'border-2 appearance-none cursor-pointer',
          'transition-colors duration-150',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-light focus-visible:border-primary',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          error &&
            'border-danger focus-visible:ring-2 focus-visible:ring-danger focus-visible:border-danger',
          className,
        )}
        style={{
          backgroundImage: CHEVRON,
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'right 14px center',
          ...props.style,
        }}
        {...props}
      >
        {children}
      </select>
    );
  },
);
