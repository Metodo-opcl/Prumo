import { createClient } from '@/lib/supabase/server';
import type { Phase } from '@/lib/types/database';

import { PhasesClient } from './PhasesClient';

export default async function PhasesPage() {
  const supabase = createClient();

  const { data: phases } = await supabase
    .from('phases')
    .select('*')
    .order('order_index', { ascending: true });

  // Contagem de atividades vinculadas por fase
  const { data: links } = await supabase
    .from('activity_phases')
    .select('phase_id');

  const usage: Record<string, number> = {};
  for (const row of links ?? []) {
    usage[row.phase_id] = (usage[row.phase_id] ?? 0) + 1;
  }

  return (
    <section data-testid="page-fases">
      <header className="mb-6">
        <p className="font-mono text-xs text-ink-muted mb-1">
          /configuracoes/fases
        </p>
        <h1 className="font-display text-3xl text-ink">Fases</h1>
        <p className="font-sans text-ink-secondary mt-1">
          Etapas amplas das obras (Obra Bruta, Piscina…). Uma atividade pode
          pertencer a várias fases simultaneamente.
        </p>
      </header>

      <PhasesClient phases={(phases ?? []) as Phase[]} usage={usage} />
    </section>
  );
}
