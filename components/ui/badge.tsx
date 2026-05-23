import { HTMLAttributes, forwardRef } from 'react';

import { cn } from '@/lib/utils';

export type BadgeVariant =
  | 'neutral'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'free'
  | 'starter'
  | 'silver'
  | 'gold';

const variants: Record<BadgeVariant, string> = {
  neutral: 'bg-border text-ink',
  success: 'bg-success text-ink-on-dark',
  warning: 'bg-warning text-ink',
  danger: 'bg-danger text-ink-on-dark',
  info: 'bg-info text-ink-on-dark',
  free: 'bg-plan-free text-ink-on-dark',
  starter: 'bg-plan-starter text-ink-on-dark',
  silver: 'bg-plan-silver text-ink-on-dark',
  gold: 'bg-plan-gold text-ink',
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  function Badge({ variant = 'neutral', className, ...props }, ref) {
    return (
      <span
        ref={ref}
        className={cn(
          'inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono uppercase tracking-wide',
          variants[variant],
          className,
        )}
        {...props}
      />
    );
  },
);
