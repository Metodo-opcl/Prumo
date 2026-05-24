import { createClient } from '@/lib/supabase/server';
import type {
  Activity,
  ActivityCategory,
  Phase,
  Unit,
} from '@/lib/types/database';

import { BancoTabs, type BancoTab } from './BancoTabs';

const VALID_TABS = new Set<BancoTab>([
  'atividades',
  'fases',
  'categorias',
  'unidades',
]);

export default async function AtividadesPage({
  searchParams,
}: {
  searchParams: { edit?: string; tab?: string };
}) {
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
        .order('order_index', { ascending: true }),
      supabase
        .from('phases')
        .select('*')
        .order('order_index', { ascending: true }),
      supabase
        .from('units')
        .select('*')
        .order('is_system', { ascending: false })
        .order('abbreviation', { ascending: true }),
      supabase.from('activity_phases').select('activity_id, phase_id'),
      supabase.from('activity_inputs').select('activity_id'),
    ]);

  const activities = (actsRes.data ?? []) as Activity[];
  const categories = (catsRes.data ?? []) as ActivityCategory[];
  const phases = (phasesRes.data ?? []) as Phase[];
  const units = (unitsRes.data ?? []) as Unit[];

  // Maps
  const phasesByActivity: Record<string, string[]> = {};
  const phaseUsage: Record<string, number> = {};
  for (const row of linksRes.data ?? []) {
    if (!phasesByActivity[row.activity_id]) {
      phasesByActivity[row.activity_id] = [];
    }
    phasesByActivity[row.activity_id].push(row.phase_id);
    phaseUsage[row.phase_id] = (phaseUsage[row.phase_id] ?? 0) + 1;
  }

  const inputCountByActivity: Record<string, number> = {};
  for (const row of inputsRes.data ?? []) {
    inputCountByActivity[row.activity_id] =
      (inputCountByActivity[row.activity_id] ?? 0) + 1;
  }

  const categoryUsage: Record<string, number> = {};
  const unitUsage: Record<string, number> = {};
  for (const a of activities) {
    if (a.category_id) {
      categoryUsage[a.category_id] = (categoryUsage[a.category_id] ?? 0) + 1;
    }
    if (a.unit_id) {
      unitUsage[a.unit_id] = (unitUsage[a.unit_id] ?? 0) + 1;
    }
  }

  const tabParam = searchParams.tab as BancoTab | undefined;
  const initialTab: BancoTab =
    tabParam && VALID_TABS.has(tabParam) ? tabParam : 'atividades';

  return (
    <section data-testid="page-atividades">
      <header className="mb-6">
        <p className="font-mono text-xs text-ink-muted mb-1">/atividades</p>
        <h1 className="font-display text-3xl text-ink">
          Banco de atividades
        </h1>
        <p className="font-sans text-ink-secondary mt-1">
          Fonte única de verdade para Orçamento, Cronograma e Pacote de
          Serviço.
        </p>
      </header>

      <BancoTabs
        initialTab={initialTab}
        initialEditId={searchParams.edit ?? null}
        activities={activities}
        categories={categories}
        phases={phases}
        units={units}
        phasesByActivity={phasesByActivity}
        inputCountByActivity={inputCountByActivity}
        phaseUsage={phaseUsage}
        categoryUsage={categoryUsage}
        unitUsage={unitUsage}
      />
    </section>
  );
}
