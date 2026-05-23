'use client';

import { cn } from '@/lib/utils';
import type { Plan } from '@/lib/types/database';

export type PlanCardData = {
  plan: Plan;
  max_members: number | null;
  max_works: number | null;
};

const planLabels: Record<Plan, { title: string; subtitle: string; recommended?: boolean }> = {
  free:    { title: 'Free',    subtitle: 'Para começar' },
  starter: { title: 'Starter', subtitle: 'Construtora pequena' },
  silver:  { title: 'Silver',  subtitle: 'Equipe em crescimento', recommended: true },
  gold:    { title: 'Gold',    subtitle: 'Sem limites' },
};

const planAccent: Record<Plan, string> = {
  free:    'bg-plan-free',
  starter: 'bg-plan-starter',
  silver:  'bg-plan-silver',
  gold:    'bg-plan-gold',
};

function fmt(n: number | null): string {
  return n === null ? 'Ilimitado' : String(n);
}

export function PlanCard({
  data,
  selected,
  onSelect,
}: {
  data: PlanCardData;
  selected: boolean;
  onSelect: () => void;
}) {
  const meta = planLabels[data.plan];

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      data-testid={`plan-card-${data.plan}`}
      className={cn(
        'group relative text-left rounded-card border bg-surface-card p-5',
        'transition-all duration-150 shadow-card',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-light focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
        selected
          ? 'border-primary ring-2 ring-primary-light/40'
          : 'hover:border-strong',
        meta.recommended && !selected && 'border-accent',
      )}
    >
      {meta.recommended && (
        <span
          className="absolute -top-2.5 right-4 font-mono text-[10px] uppercase tracking-wider bg-accent text-ink rounded px-2 py-0.5"
          aria-label="Plano recomendado"
        >
          Recomendado
        </span>
      )}

      <div className="flex items-center gap-2 mb-1">
        <span className={cn('inline-block w-2.5 h-2.5 rounded-full', planAccent[data.plan])} aria-hidden="true" />
        <h3 className="font-display text-xl text-ink">{meta.title}</h3>
      </div>
      <p className="font-sans text-sm text-ink-muted mb-4">{meta.subtitle}</p>

      <dl className="space-y-1.5 font-sans text-sm">
        <Item label="Obras ativas" value={fmt(data.max_works)} />
        <Item label="Membros" value={fmt(data.max_members)} />
        <Item label="Usuário mestre" value="1" />
      </dl>

      <p
        className={cn(
          'mt-5 font-sans text-sm font-medium',
          selected ? 'text-primary' : 'text-ink-secondary group-hover:text-ink',
        )}
      >
        {selected ? '✓ Selecionado' : 'Selecionar'}
      </p>
    </button>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="font-mono text-ink">{value}</dd>
    </div>
  );
}
