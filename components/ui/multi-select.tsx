'use client';

import { ReactNode, useEffect, useRef, useState } from 'react';

import { cn } from '@/lib/utils';

export interface MultiSelectOption {
  value: string;
  label: string;
}

export interface MultiSelectProps {
  options: MultiSelectOption[];
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  emptyLabel?: string;
  className?: string;
  disabled?: boolean;
  id?: string;
  /** Renderizado dentro do dropdown, no rodape (ex.: "+ Nova fase"). */
  footer?: ReactNode;
}

/**
 * Botao que abre painel com checkboxes — sem dep externa.
 * Suficiente para os filtros e o multi-select de fases do Bloco 2.
 */
export function MultiSelect({
  options,
  value,
  onChange,
  placeholder = 'Selecione…',
  emptyLabel = 'Nenhuma opção',
  className,
  disabled,
  id,
  footer,
}: MultiSelectProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onClick(e: MouseEvent) {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  function toggle(v: string) {
    if (value.includes(v)) {
      onChange(value.filter((x) => x !== v));
    } else {
      onChange([...value, v]);
    }
  }

  const selected = options.filter((o) => value.includes(o.value));

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      <button
        type="button"
        id={id}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'w-full min-h-12 px-4 py-2.5 rounded-xl bg-surface-card text-ink font-sans text-base border-2 text-left',
          'transition-colors duration-150',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-light focus-visible:border-primary',
          'disabled:opacity-50 disabled:cursor-not-allowed',
        )}
      >
        {selected.length === 0 ? (
          <span className="text-ink-muted">{placeholder}</span>
        ) : (
          <span className="flex flex-wrap gap-1">
            {selected.map((o) => (
              <span
                key={o.value}
                className="inline-block bg-primary/10 text-primary text-xs font-medium px-2 py-0.5 rounded"
              >
                {o.label}
              </span>
            ))}
          </span>
        )}
      </button>

      {open && (
        <div
          role="listbox"
          aria-multiselectable="true"
          className="absolute z-10 mt-2 w-full max-h-64 overflow-y-auto bg-surface-card border-2 rounded-xl shadow-card"
        >
          {options.length === 0 ? (
            <p className="px-3 py-2 text-sm text-ink-muted">{emptyLabel}</p>
          ) : (
            options.map((o) => {
              const checked = value.includes(o.value);
              return (
                <label
                  key={o.value}
                  className="flex items-center gap-2 px-3 py-2 text-sm cursor-pointer hover:bg-surface"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggle(o.value)}
                    className="accent-primary"
                  />
                  <span className="text-ink">{o.label}</span>
                </label>
              );
            })
          )}
          {footer && <div className="border-t bg-surface/40">{footer}</div>}
        </div>
      )}
    </div>
  );
}
