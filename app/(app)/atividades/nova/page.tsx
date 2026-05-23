import { createClient } from '@/lib/supabase/server';
import type { ActivityCategory, Phase, Unit } from '@/lib/types/database';

import { NewActivityForm } from './NewActivityForm';

export default async function NewActivityPage() {
  const supabase = createClient();
  const [cats, phases, units] = await Promise.all([
    supabase.from('activity_categories').select('*').order('name'),
    supabase.from('phases').select('*').order('order_index'),
    supabase
      .from('units')
      .select('*')
      .order('is_system', { ascending: false })
      .order('abbreviation'),
  ]);

  return (
    <section data-testid="page-new-activity">
      <header className="mb-6">
        <p className="font-mono text-xs text-ink-muted mb-1">
          /atividades/nova
        </p>
        <h1 className="font-display text-3xl text-ink">Nova atividade</h1>
        <p className="font-sans text-ink-secondary mt-1">
          Comece pelos dados gerais. Produtividade e insumos ficam disponíveis
          após salvar.
        </p>
      </header>

      <NewActivityForm
        categories={(cats.data ?? []) as ActivityCategory[]}
        phases={(phases.data ?? []) as Phase[]}
        units={(units.data ?? []) as Unit[]}
      />
    </section>
  );
}
