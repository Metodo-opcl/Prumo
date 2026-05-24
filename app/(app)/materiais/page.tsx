import { createClient } from '@/lib/supabase/server';
import type { Material, MaterialGroup, Unit } from '@/lib/types/database';

import type { ActivitySummary } from './MaterialsClient';
import { MateriaisTabs, type MateriaisTab } from './MateriaisTabs';

const VALID_TABS = new Set<MateriaisTab>(['materiais', 'grupos']);

export const dynamic = 'force-dynamic';

export default async function MateriaisPage({
  searchParams,
}: {
  searchParams: { tab?: string };
}) {
  const supabase = createClient();

  const [matsRes, groupsRes, unitsRes, inputsRes, activitiesRes, phasesRes, activityPhasesRes] =
    await Promise.all([
      supabase.from('materials').select('*').order('code', { ascending: true }),
      supabase
        .from('material_groups')
        .select('*')
        .order('order_index', { ascending: true }),
      supabase
        .from('units')
        .select('*')
        .order('is_system', { ascending: false })
        .order('abbreviation', { ascending: true }),
      // Pendencia (d) confirmada: subquery por enquanto. Para "Usado em",
      // contamos atividades distintas que usam cada material — dedup por
      // material_id + activity_id no app. Se virar gargalo (E1: 5000+
      // materiais), migrar para view materializada.
      supabase
        .from('activity_inputs')
        .select('material_id, activity_id')
        .not('material_id', 'is', null),
      supabase.from('activities').select('id, code, name'),
      supabase.from('phases').select('id, name, color'),
      supabase.from('activity_phases').select('activity_id, phase_id'),
    ]);

  const materials = (matsRes.data ?? []) as Material[];
  const groups = (groupsRes.data ?? []) as MaterialGroup[];
  const units = (unitsRes.data ?? []) as Unit[];

  // Contagem de atividades distintas por material (coluna "Usado em" +
  // gate do delete). Tambem usado pelo painel lateral em 3.7.
  const activityIdsByMaterial: Record<string, Set<string>> = {};
  for (const row of inputsRes.data ?? []) {
    if (!row.material_id) continue;
    if (!activityIdsByMaterial[row.material_id]) {
      activityIdsByMaterial[row.material_id] = new Set();
    }
    activityIdsByMaterial[row.material_id].add(row.activity_id);
  }
  const usageByMaterial: Record<string, number> = {};
  for (const [matId, acts] of Object.entries(activityIdsByMaterial)) {
    usageByMaterial[matId] = acts.size;
  }

  // Contagem de materiais por grupo (para coluna "Materiais" na tab Grupos
  // e para bloquear o delete de grupo em uso).
  const usageByGroup: Record<string, number> = {};
  for (const m of materials) {
    if (!m.group_id) continue;
    usageByGroup[m.group_id] = (usageByGroup[m.group_id] ?? 0) + 1;
  }

  // Lookup de fases por atividade — para o painel lateral "Usado em" (3.7).
  const phaseById: Record<string, { name: string; color: string | null }> = {};
  for (const p of phasesRes.data ?? []) {
    phaseById[p.id] = { name: p.name, color: p.color };
  }
  const phasesByActivity: Record<string, { name: string; color: string | null }[]> = {};
  for (const ap of activityPhasesRes.data ?? []) {
    if (!phasesByActivity[ap.activity_id]) phasesByActivity[ap.activity_id] = [];
    const phase = phaseById[ap.phase_id];
    if (phase) phasesByActivity[ap.activity_id].push(phase);
  }

  const activityById: Record<string, { id: string; code: string; name: string }> = {};
  for (const a of activitiesRes.data ?? []) {
    activityById[a.id] = a;
  }

  const activitiesByMaterial: Record<string, ActivitySummary[]> = {};
  for (const [matId, actIds] of Object.entries(activityIdsByMaterial)) {
    const list: ActivitySummary[] = [];
    for (const actId of actIds) {
      const a = activityById[actId];
      if (!a) continue;
      list.push({ id: a.id, code: a.code, name: a.name, phases: phasesByActivity[a.id] ?? [] });
    }
    list.sort((a, b) => a.code.localeCompare(b.code));
    activitiesByMaterial[matId] = list;
  }

  const tabParam = searchParams.tab as MateriaisTab | undefined;
  const initialTab: MateriaisTab =
    tabParam && VALID_TABS.has(tabParam) ? tabParam : 'materiais';

  return (
    <section data-testid="page-materiais">
      <header className="mb-6">
        <p className="font-mono text-xs text-ink-muted mb-1">/materiais</p>
        <h1 className="font-display text-3xl text-ink">
          Banco de materiais
        </h1>
        <p className="font-sans text-ink-secondary mt-1">
          Biblioteca de insumos do tenant. Cada material pode ser vinculado
          como insumo em uma atividade (preço congela no snapshot).
        </p>
      </header>

      <MateriaisTabs
        initialTab={initialTab}
        materials={materials}
        groups={groups}
        units={units}
        usageByMaterial={usageByMaterial}
        usageByGroup={usageByGroup}
        activitiesByMaterial={activitiesByMaterial}
      />
    </section>
  );
}
