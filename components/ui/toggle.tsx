'use client';

import { forwardRef } from 'react';

import { cn } from '@/lib/utils';

export interface ToggleProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  size?: 'sm' | 'md';
  label?: string;
  className?: string;
  id?: string;
  'data-testid'?: string;
}

/**
 * Switch acessível: button role="switch" + aria-checked.
 * Dimensões generosas e thumb com sombra para parecer "elevado".
 */
export const Toggle = forwardRef<HTMLButtonElement, ToggleProps>(
  function Toggle(
    {
      checked,
      onCheckedChange,
      disabled,
      size = 'md',
      label,
      className,
      id,
      ...props
    },
    ref,
  ) {
    const dims =
      size === 'sm'
        ? { track: 'h-5 w-9', thumb: 'h-4 w-4', on: 'translate-x-4' }
        : { track: 'h-7 w-12', thumb: 'h-6 w-6', on: 'translate-x-5' };

    return (
      <button
        ref={ref}
        type="button"
        role="switch"
        id={id}
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onCheckedChange(!checked)}
        className={cn(
          'relative inline-flex items-center shrink-0 rounded-full',
          'transition-colors duration-150',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-light focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          dims.track,
          checked ? 'bg-primary' : 'bg-border-strong',
          className,
        )}
        {...props}
      >
        <span
          aria-hidden="true"
          className={cn(
            'inline-block rounded-full bg-surface-card shadow-md transform transition-transform duration-150',
            dims.thumb,
            checked ? dims.on : 'translate-x-0.5',
          )}
        />
      </button>
    );
  },
);
