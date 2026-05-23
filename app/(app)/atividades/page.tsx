import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { createClient } from '@/lib/supabase/server';
import type {
  Activity,
  ActivityCategory,
  Phase,
  Unit,
} from '@/lib/types/database';

import { ActivitiesClient } from './ActivitiesClient';
import { ImportButton } from './import/ImportButton';

export default async function AtividadesPage() {
  const supabase = createClient();

  const [actsRes, catsRes, phasesRes, unitsRes, linksRes, inputsRes] =
    await Promise.all([
      supabase
        .from('activities')
        .select('*')
        .order('code', { ascending: true }),
      supabase
        .from('activity_categories')
        .select('*')
        .order('name', { ascending: true }),
      supabase
        .from('phases')
        .select('*')
        .order('order_index', { ascending: true }),
      supabase
        .from('units')
        .select('*')
        .order('abbreviation', { ascending: true }),
      supabase.from('activity_phases').select('activity_id, phase_id'),
      supabase.from('activity_inputs').select('activity_id'),
    ]);

  const activities = (actsRes.data ?? []) as Activity[];
  const categories = (catsRes.data ?? []) as ActivityCategory[];
  const phases = (phasesRes.data ?? []) as Phase[];
  const units = (unitsRes.data ?? []) as Unit[];

  const phasesByActivity: Record<string, string[]> = {};
  for (const row of linksRes.data ?? []) {
    if (!phasesByActivity[row.activity_id]) {
      phasesByActivity[row.activity_id] = [];
    }
    phasesByActivity[row.activity_id].push(row.phase_id);
  }

  const inputCountByActivity: Record<string, number> = {};
  for (const row of inputsRes.data ?? []) {
    inputCountByActivity[row.activity_id] =
      (inputCountByActivity[row.activity_id] ?? 0) + 1;
  }

  return (
    <section data-testid="page-atividades">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-xs text-ink-muted mb-1">/atividades</p>
          <h1 className="font-display text-3xl text-ink">
            Banco de atividades
          </h1>
          <p className="font-sans text-ink-secondary mt-1">
            Fonte única de verdade para Orçamento, Cronograma e Pacote de
            Serviço.
          </p>
        </div>
        <div className="flex gap-2">
          <ImportButton
            units={units}
            categories={categories}
            phases={phases}
            existingActivities={activities.map((a) => ({
              id: a.id,
              code: a.code,
            }))}
          />
          <Link href="/atividades/nova" data-testid="new-activity-link">
            <Button>+ Nova atividade</Button>
          </Link>
        </div>
      </header>

      <ActivitiesClient
        activities={activities}
        categories={categories}
        phases={phases}
        units={units}
        phasesByActivity={phasesByActivity}
        inputCountByActivity={inputCountByActivity}
      />
    </section>
  );
}
