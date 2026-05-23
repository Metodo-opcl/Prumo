import {
  HTMLAttributes,
  TableHTMLAttributes,
  TdHTMLAttributes,
  ThHTMLAttributes,
  forwardRef,
} from 'react';

import { cn } from '@/lib/utils';

export const Table = forwardRef<
  HTMLTableElement,
  TableHTMLAttributes<HTMLTableElement>
>(function Table({ className, ...props }, ref) {
  return (
    <table
      ref={ref}
      className={cn('w-full text-sm font-sans border-collapse', className)}
      {...props}
    />
  );
});

export const THead = forwardRef<
  HTMLTableSectionElement,
  HTMLAttributes<HTMLTableSectionElement>
>(function THead({ className, ...props }, ref) {
  return (
    <thead
      ref={ref}
      className={cn(
        'bg-surface text-ink-secondary text-xs uppercase tracking-wide font-mono',
        className,
      )}
      {...props}
    />
  );
});

export const TBody = forwardRef<
  HTMLTableSectionElement,
  HTMLAttributes<HTMLTableSectionElement>
>(function TBody({ className, ...props }, ref) {
  return <tbody ref={ref} className={cn('divide-y', className)} {...props} />;
});

export const Tr = forwardRef<
  HTMLTableRowElement,
  HTMLAttributes<HTMLTableRowElement>
>(function Tr({ className, ...props }, ref) {
  return (
    <tr
      ref={ref}
      className={cn('hover:bg-surface/60 transition-colors', className)}
      {...props}
    />
  );
});

export const Th = forwardRef<
  HTMLTableCellElement,
  ThHTMLAttributes<HTMLTableCellElement>
>(function Th({ className, ...props }, ref) {
  return (
    <th
      ref={ref}
      className={cn('text-left px-4 py-2 font-medium', className)}
      {...props}
    />
  );
});

export const Td = forwardRef<
  HTMLTableCellElement,
  TdHTMLAttributes<HTMLTableCellElement>
>(function Td({ className, ...props }, ref) {
  return (
    <td
      ref={ref}
      className={cn('px-4 py-2 text-ink align-middle', className)}
      {...props}
    />
  );
});
