import { createClient } from '@/lib/supabase/server';
import type { Unit } from '@/lib/types/database';

import { UnitsClient } from './UnitsClient';

export default async function UnitsPage() {
  const supabase = createClient();

  // is_system primeiro, depois custom; cada grupo ordenado por abreviação.
  const { data: units } = await supabase
    .from('units')
    .select('*')
    .order('is_system', { ascending: false })
    .order('abbreviation', { ascending: true });

  // Contagem de atividades por unidade
  const { data: activities } = await supabase
    .from('activities')
    .select('unit_id');

  const usage: Record<string, number> = {};
  for (const row of activities ?? []) {
    if (row.unit_id) {
      usage[row.unit_id] = (usage[row.unit_id] ?? 0) + 1;
    }
  }

  return (
    <section data-testid="page-unidades">
      <header className="mb-6">
        <p className="font-mono text-xs text-ink-muted mb-1">
          /configuracoes/unidades
        </p>
        <h1 className="font-display text-3xl text-ink">Unidades</h1>
        <p className="font-sans text-ink-secondary mt-1">
          Unidades de medida usadas nas atividades. As 13 padrão (m², m³, un…)
          não podem ser deletadas — você pode criar outras.
        </p>
      </header>

      <UnitsClient units={(units ?? []) as Unit[]} usage={usage} />
    </section>
  );
}
