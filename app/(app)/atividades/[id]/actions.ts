'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import { requireTenant } from '@/lib/supabase/tenant';
import type {
  Activity,
  ActivityInput,
  CostMode,
  InputGroupType,
  MaterialForPicker,
  ProductivityMode,
} from '@/lib/types/database';

export type ActionResult = { ok?: boolean; error?: string };

export type EditActivityData = {
  activity: Activity;
  phaseIds: string[];
  inputs: ActivityInput[];
  /** Banco de materiais enriquecido (grupo + unidade) — seletor + detecção de preço desatualizado. */
  materials: MaterialForPicker[];
};

export type GetActivityForEditResult =
  | { ok: true; data: EditActivityData }
  | { ok: false; error: string };

/**
 * Carrega atividade + fases vinculadas + insumos + materiais para o modal de edição.
 * Materiais são carregados com JOIN em material_groups e units para que o seletor
 * possa preencher group_type e unidade automaticamente (snapshot AC-10.1).
 */
export async function getActivityForEditAction(
  id: string,
): Promise<GetActivityForEditResult> {
  if (!z.string().uuid().safeParse(id).success) {
    return { ok: false, error: 'id inválido' };
  }
  const { supabase } = await requireTenant();
  const [actRes, linksRes, inputsRes, matsRes] = await Promise.all([
    supabase.from('activities').select('*').eq('id', id).maybeSingle(),
    supabase.from('activity_phases').select('phase_id').eq('activity_id', id),
    supabase
      .from('activity_inputs')
      .select('*')
      .eq('activity_id', id)
      .order('created_at'),
    // JOIN com material_groups e units — necessário para snapshot correto.
    // input_group_type do grupo determina activity_inputs.group_type.
    // unit.abbreviation determina activity_inputs.unit.
    supabase
      .from('materials')
      .select(
        'id, code, description, group_id, unit_id, unit_cost, active,' +
        'group:material_groups(name, input_group_type),' +
        'unit:units(abbreviation)',
      )
      .eq('active', true)
      .order('code', { ascending: true }),
  ]);

  if (!actRes.data) return { ok: false, error: 'Atividade não encontrada.' };

  // Normaliza o resultado do JOIN para MaterialForPicker.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const materials: MaterialForPicker[] = (matsRes.data ?? []).map((m: any) => ({
    id: m.id,
    code: m.code,
    description: m.description,
    group_id: m.group_id ?? null,
    group_name: m.group?.name ?? null,
    group_input_type: (m.group?.input_group_type ?? 'material') as InputGroupType,
    unit_id: m.unit_id ?? null,
    unit_abbreviation: m.unit?.abbreviation ?? null,
    unit_cost: m.unit_cost != null ? Number(m.unit_cost) : null,
    active: m.active,
  }));

  return {
    ok: true,
    data: {
      activity: actRes.data as Activity,
      phaseIds: (linksRes.data ?? []).map((r) => r.phase_id),
      inputs: (inputsRes.data ?? []) as ActivityInput[],
      materials,
    },
  };
}

const idSchema = z.string().uuid('id inválido');

// =====================================================================
// Aba 1 — Dados gerais
// =====================================================================

// `code` saiu do form (estavel — gerado na criacao).
const dadosSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(2, 'Nome obrigatório.'),
  description: z.string().trim().optional(),
  unit_id: z.string().uuid('Unidade obrigatória.'),
  category_id: z.string().uuid('Categoria obrigatória.'),
  alert_enabled: z.boolean(),
  alert_days: z.number().int().min(0).max(365),
  active: z.boolean(),
});

export async function updateActivityDataAction(
  formData: FormData,
): Promise<ActionResult> {
  const raw = {
    id: String(formData.get('id') ?? ''),
    name: String(formData.get('name') ?? '').trim(),
    description: String(formData.get('description') ?? '').trim() || undefined,
    unit_id: String(formData.get('unit_id') ?? ''),
    category_id: String(formData.get('category_id') ?? ''),
    alert_enabled: formData.get('alert_enabled') === 'true',
    alert_days: Number(formData.get('alert_days') ?? 2),
    active: formData.get('active') === 'true',
  };
  const parsed = dadosSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { supabase } = await requireTenant();
  const { id, ...patch } = parsed.data;
  const { error } = await supabase
    .from('activities')
    .update({
      ...patch,
      description: patch.description ?? null,
    })
    .eq('id', id);
  if (error) return { error: error.message };
  revalidatePath('/atividades');
  revalidatePath(`/atividades/${id}`);
  return { ok: true };
}

export async function updatePhaseLinksAction(
  activityId: string,
  phaseIds: string[],
): Promise<ActionResult> {
  if (!idSchema.safeParse(activityId).success) return { error: 'id inválido' };
  for (const pid of phaseIds) {
    if (!idSchema.safeParse(pid).success) return { error: 'phase id inválido' };
  }
  const { supabase } = await requireTenant();

  // Estratégia: apaga tudo e reinsere. Volume pequeno por atividade.
  const { error: delErr } = await supabase
    .from('activity_phases')
    .delete()
    .eq('activity_id', activityId);
  if (delErr) return { error: delErr.message };

  if (phaseIds.length > 0) {
    const { error: insErr } = await supabase.from('activity_phases').insert(
      phaseIds.map((pid) => ({ activity_id: activityId, phase_id: pid })),
    );
    if (insErr) return { error: insErr.message };
  }

  revalidatePath('/atividades');
  revalidatePath(`/atividades/${activityId}`);
  return { ok: true };
}

// =====================================================================
// Aba 2 — Produtividade
// =====================================================================

export async function updateProductivityAction(
  id: string,
  mode: ProductivityMode,
  manual: number | null,
): Promise<ActionResult> {
  if (!idSchema.safeParse(id).success) return { error: 'id inválido' };
  const { supabase } = await requireTenant();
  const { error } = await supabase
    .from('activities')
    .update({
      productivity_mode: mode,
      productivity_manual: mode === 'manual' ? manual : null,
    })
    .eq('id', id);
  if (error) return { error: error.message };
  revalidatePath('/atividades');
  revalidatePath(`/atividades/${id}`);
  return { ok: true };
}

// =====================================================================
// Aba 3 — Insumos / Modo de custo
// =====================================================================

export async function updateCostModeAction(
  id: string,
  mode: CostMode,
  directCost: number | null,
): Promise<ActionResult> {
  if (!idSchema.safeParse(id).success) return { error: 'id inválido' };
  const { supabase } = await requireTenant();
  const { error } = await supabase
    .from('activities')
    .update({
      cost_mode: mode,
      direct_cost: mode === 'simple' ? directCost : null,
    })
    .eq('id', id);
  if (error) return { error: error.message };
  revalidatePath('/atividades');
  revalidatePath(`/atividades/${id}`);
  return { ok: true };
}

const inputBaseSchema = z.object({
  activity_id: z.string().uuid(),
  /** FK para materials(id). null = insumo manual sem vínculo. */
  material_id: z.string().uuid().nullable().optional(),
  code: z.string().trim().optional(),
  description: z.string().trim().min(1, 'Descrição obrigatória.'),
  group_type: z.enum(['material', 'labor', 'equipment', 'other']),
  unit: z.string().trim().min(1, 'Unidade obrigatória.'),
  coefficient: z.number().min(0),
  unit_cost: z.number().min(0),
});

const inputUpdateSchema = inputBaseSchema.extend({
  id: z.string().uuid(),
});

function parseInputForm(formData: FormData) {
  const mid = String(formData.get('material_id') ?? '').trim();
  return {
    activity_id: String(formData.get('activity_id') ?? ''),
    // Aceita apenas UUID válido; valor vazio ou inválido → null
    material_id:
      mid && z.string().uuid().safeParse(mid).success ? mid : null,
    code: String(formData.get('code') ?? '').trim() || undefined,
    description: String(formData.get('description') ?? '').trim(),
    group_type: String(formData.get('group_type') ?? '') as InputGroupType,
    unit: String(formData.get('unit') ?? '').trim(),
    coefficient: Number(formData.get('coefficient') ?? 0),
    unit_cost: Number(formData.get('unit_cost') ?? 0),
  };
}

export async function addInputAction(
  formData: FormData,
): Promise<ActionResult> {
  const parsed = inputBaseSchema.safeParse(parseInputForm(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { supabase, tenantId } = await requireTenant();
  const { error } = await supabase.from('activity_inputs').insert({
    tenant_id: tenantId,
    activity_id: parsed.data.activity_id,
    material_id: parsed.data.material_id ?? null,
    code: parsed.data.code ?? null,
    description: parsed.data.description,
    group_type: parsed.data.group_type,
    unit: parsed.data.unit,
    coefficient: parsed.data.coefficient,
    unit_cost: parsed.data.unit_cost,
  });
  if (error) return { error: error.message };
  revalidatePath(`/atividades/${parsed.data.activity_id}`);
  return { ok: true };
}

export async function updateInputAction(
  formData: FormData,
): Promise<ActionResult> {
  const raw = { ...parseInputForm(formData), id: String(formData.get('id') ?? '') };
  const parsed = inputUpdateSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { supabase } = await requireTenant();
  const { id, activity_id, ...patch } = parsed.data;
  const { error } = await supabase
    .from('activity_inputs')
    .update({
      material_id: patch.material_id ?? null,
      code: patch.code ?? null,
      description: patch.description,
      group_type: patch.group_type,
      unit: patch.unit,
      coefficient: patch.coefficient,
      unit_cost: patch.unit_cost,
    })
    .eq('id', id);
  if (error) return { error: error.message };
  revalidatePath(`/atividades/${activity_id}`);
  return { ok: true };
}

export async function deleteInputAction(
  id: string,
  activityId: string,
): Promise<ActionResult> {
  if (!idSchema.safeParse(id).success) return { error: 'id inválido' };
  const { supabase } = await requireTenant();
  const { error } = await supabase.from('activity_inputs').delete().eq('id', id);
  if (error) return { error: error.message };
  revalidatePath(`/atividades/${activityId}`);
  return { ok: true };
}

/**
 * Sincroniza apenas o `unit_cost` de um insumo específico com o preço atual
 * do material vinculado. Não altera outros campos nem outros insumos (AC-10.3).
 */
export async function syncInputPriceAction(
  inputId: string,
): Promise<ActionResult> {
  if (!idSchema.safeParse(inputId).success) return { error: 'id inválido' };
  const { supabase } = await requireTenant();

  const { data: ai } = await supabase
    .from('activity_inputs')
    .select('material_id, activity_id')
    .eq('id', inputId)
    .maybeSingle();

  if (!ai?.material_id) {
    return { error: 'Insumo não está vinculado a um material.' };
  }

  const { data: mat } = await supabase
    .from('materials')
    .select('unit_cost')
    .eq('id', ai.material_id)
    .maybeSingle();

  if (!mat) return { error: 'Material não encontrado.' };

  const { error } = await supabase
    .from('activity_inputs')
    .update({ unit_cost: mat.unit_cost ?? 0 })
    .eq('id', inputId);

  if (error) return { error: error.message };
  revalidatePath(`/atividades/${ai.activity_id}`);
  return { ok: true };
}
