'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

import type { InputGroupType } from '@/lib/types/database';

import { generateActivityCode } from '@/lib/activities';
import { requireTenant } from '@/lib/supabase/tenant';

export type CreateActivityResult = {
  error?: string;
  fieldErrors?: Record<string, string>;
};

export type CreateActivityInlineResult =
  | { ok: true; id: string }
  | { ok: false; error?: string; fieldErrors?: Record<string, string> };

// `code` saiu do form (gerado automaticamente das iniciais do nome).
const createSchema = z.object({
  name: z.string().trim().min(2, 'Nome obrigatório.'),
  description: z.string().trim().optional(),
  unit_id: z.string().uuid('Unidade obrigatória.'),
  category_id: z.string().uuid('Categoria obrigatória.'),
  alert_enabled: z.boolean(),
  alert_days: z.number().int().min(0).max(365),
  active: z.boolean(),
});

export async function createActivityAction(
  _prev: CreateActivityResult | null,
  formData: FormData,
): Promise<CreateActivityResult> {
  const raw = {
    name: String(formData.get('name') ?? '').trim(),
    description: String(formData.get('description') ?? '').trim() || undefined,
    unit_id: String(formData.get('unit_id') ?? ''),
    category_id: String(formData.get('category_id') ?? ''),
    alert_enabled: formData.get('alert_enabled') === 'true',
    alert_days: Number(formData.get('alert_days') ?? 2),
    active: formData.get('active') === 'true',
  };
  const phaseIds = formData.getAll('phase_ids').map(String);

  const parsed = createSchema.safeParse(raw);
  if (!parsed.success) {
    const fe = parsed.error.flatten().fieldErrors;
    const fieldErrors: Record<string, string> = {};
    for (const [k, v] of Object.entries(fe)) {
      if (v?.[0]) fieldErrors[k] = v[0];
    }
    return { fieldErrors };
  }

  const { supabase, tenantId } = await requireTenant();

  // Gera o codigo a partir das iniciais (PIN-001, CR-001, etc.)
  const { data: existing } = await supabase
    .from('activities')
    .select('code');
  const code = generateActivityCode(
    parsed.data.name,
    (existing ?? []).map((r) => r.code),
  );

  const { data: act, error } = await supabase
    .from('activities')
    .insert({
      tenant_id: tenantId,
      code,
      name: parsed.data.name,
      description: parsed.data.description ?? null,
      unit_id: parsed.data.unit_id,
      category_id: parsed.data.category_id,
      alert_enabled: parsed.data.alert_enabled,
      alert_days: parsed.data.alert_days,
      active: parsed.data.active,
    })
    .select('id')
    .single();

  if (error || !act) {
    if (error?.code === '23505') {
      return {
        error:
          'Colisão de código auto-gerado (raro). Tente salvar de novo.',
      };
    }
    return { error: error?.message ?? 'Falha ao criar atividade.' };
  }

  if (phaseIds.length > 0) {
    await supabase.from('activity_phases').insert(
      phaseIds.map((phase_id) => ({
        activity_id: act.id,
        phase_id,
      })),
    );
  }

  revalidatePath('/atividades');
  redirect(`/atividades/${act.id}`);
}

// ============================================================
// createActivityInlineAction
// ----------------------------------------------------------------
// Usado pelo modal "Nova atividade" em /atividades. Mesma lógica do
// createActivityAction, mas recebe payload tipado (não FormData) e
// retorna { ok, id } em vez de redirect — quem chama decide fechar
// o modal e/ou navegar para /atividades/[id].
// ============================================================

const inlineSchema = z.object({
  name: z.string().trim().min(2, 'Nome obrigatório.'),
  description: z.string().trim().optional(),
  unit_id: z.string().uuid('Unidade obrigatória.'),
  category_id: z.string().uuid('Categoria obrigatória.'),
  phase_ids: z.array(z.string().uuid()).default([]),
  alert_enabled: z.boolean(),
  alert_days: z.number().int().min(0).max(365),
  active: z.boolean(),
});

export async function createActivityInlineAction(
  payload: z.infer<typeof inlineSchema>,
): Promise<CreateActivityInlineResult> {
  const parsed = inlineSchema.safeParse(payload);
  if (!parsed.success) {
    const fe = parsed.error.flatten().fieldErrors;
    const fieldErrors: Record<string, string> = {};
    for (const [k, v] of Object.entries(fe)) {
      if (v?.[0]) fieldErrors[k] = v[0];
    }
    return { ok: false, fieldErrors };
  }

  const { supabase, tenantId } = await requireTenant();

  const { data: existing } = await supabase
    .from('activities')
    .select('code');
  const code = generateActivityCode(
    parsed.data.name,
    (existing ?? []).map((r) => r.code),
  );

  const { data: act, error } = await supabase
    .from('activities')
    .insert({
      tenant_id: tenantId,
      code,
      name: parsed.data.name,
      description: parsed.data.description ?? null,
      unit_id: parsed.data.unit_id,
      category_id: parsed.data.category_id,
      alert_enabled: parsed.data.alert_enabled,
      alert_days: parsed.data.alert_days,
      active: parsed.data.active,
    })
    .select('id')
    .single();

  if (error || !act) {
    if (error?.code === '23505') {
      return {
        ok: false,
        error: 'Colisão de código auto-gerado (raro). Tente de novo.',
      };
    }
    return { ok: false, error: error?.message ?? 'Falha ao criar.' };
  }

  if (parsed.data.phase_ids.length > 0) {
    await supabase.from('activity_phases').insert(
      parsed.data.phase_ids.map((phase_id) => ({
        activity_id: act.id,
        phase_id,
      })),
    );
  }

  revalidatePath('/atividades');
  return { ok: true, id: act.id };
}

// ============================================================
// createActivityWithInputsAction
// ----------------------------------------------------------------
// Cria a atividade + insumos em uma única chamada.
// Usado pelo modal unificado "Nova atividade" (sem passos).
// ============================================================

export type DraftInput = {
  material_id: string | null;
  code: string | null;
  description: string;
  group_type: InputGroupType;
  unit: string;
  coefficient: number;
  unit_cost: number;
};

const withInputsSchema = inlineSchema.extend({
  inputs: z
    .array(
      z.object({
        material_id: z.string().uuid().nullable().optional(),
        code: z.string().trim().optional(),
        description: z.string().trim().min(1),
        group_type: z.enum(['material', 'labor', 'equipment', 'other']),
        unit: z.string().trim().min(1),
        coefficient: z.number().min(0),
        unit_cost: z.number().min(0),
      }),
    )
    .default([]),
});

export async function createActivityWithInputsAction(
  payload: z.infer<typeof withInputsSchema>,
): Promise<CreateActivityInlineResult> {
  const parsed = withInputsSchema.safeParse(payload);
  if (!parsed.success) {
    const fe = parsed.error.flatten().fieldErrors;
    const fieldErrors: Record<string, string> = {};
    for (const [k, v] of Object.entries(fe)) {
      if (v?.[0]) fieldErrors[k] = v[0];
    }
    return { ok: false, fieldErrors };
  }

  const { supabase, tenantId } = await requireTenant();

  const { data: existing } = await supabase
    .from('activities')
    .select('code');
  const code = generateActivityCode(
    parsed.data.name,
    (existing ?? []).map((r) => r.code),
  );

  const { data: act, error } = await supabase
    .from('activities')
    .insert({
      tenant_id: tenantId,
      code,
      name: parsed.data.name,
      description: parsed.data.description ?? null,
      unit_id: parsed.data.unit_id,
      category_id: parsed.data.category_id,
      alert_enabled: parsed.data.alert_enabled,
      alert_days: parsed.data.alert_days,
      active: parsed.data.active,
    })
    .select('id')
    .single();

  if (error || !act) {
    if (error?.code === '23505') {
      return {
        ok: false,
        error: 'Colisão de código auto-gerado (raro). Tente de novo.',
      };
    }
    return { ok: false, error: error?.message ?? 'Falha ao criar.' };
  }

  if (parsed.data.phase_ids.length > 0) {
    await supabase.from('activity_phases').insert(
      parsed.data.phase_ids.map((phase_id) => ({
        activity_id: act.id,
        phase_id,
      })),
    );
  }

  if (parsed.data.inputs.length > 0) {
    await supabase.from('activity_inputs').insert(
      parsed.data.inputs.map((i) => ({
        tenant_id: tenantId,
        activity_id: act.id,
        material_id: i.material_id ?? null,
        code: i.code ?? null,
        description: i.description,
        group_type: i.group_type,
        unit: i.unit,
        coefficient: i.coefficient,
        unit_cost: i.unit_cost,
      })),
    );
  }

  revalidatePath('/atividades');
  return { ok: true, id: act.id };
}
