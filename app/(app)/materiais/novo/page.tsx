import { createClient } from '@/lib/supabase/server';
import type { MaterialGroup, Unit } from '@/lib/types/database';

import { MaterialForm } from '../MaterialForm';
import { createMaterialAction } from './actions';

export const dynamic = 'force-dynamic';

export default async function NewMaterialPage() {
  const supabase = createClient();

  const [groupsRes, unitsRes] = await Promise.all([
    supabase
      .from('material_groups')
      .select('*')
      .order('order_index', { ascending: true }),
    supabase
      .from('units')
      .select('*')
      .order('is_system', { ascending: false })
      .order('abbreviation', { ascending: true }),
  ]);

  const groups = (groupsRes.data ?? []) as MaterialGroup[];
  const units = (unitsRes.data ?? []) as Unit[];

  return (
    <section data-testid="page-materiais-novo">
      <header className="mb-6">
        <p className="font-mono text-xs text-ink-muted mb-1">
          /materiais/novo
        </p>
        <h1 className="font-display text-3xl text-ink">Novo material</h1>
      </header>

      <MaterialForm
        mode="create"
        groups={groups}
        units={units}
        submit={createMaterialAction}
      />
    </section>
  );
}
