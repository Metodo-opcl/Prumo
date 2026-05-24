'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import { requireTenant } from '@/lib/supabase/tenant';

export type QuickCreateResult<T = { id: string; name: string }> =
  | { ok: true; data: T }
  | { ok: false; error: string };

const nameSchema = z.string().trim().min(2, 'Nome muito curto.');
const hexColor = z
  .union([
    z.string().regex(/^#[0-9a-f]{6}$/i, 'Cor inválida.'),
    z.literal(''),
  ])
  .optional();

export async function quickCreatePhaseAction(payload: {
  name: string;
  color?: string;
}): Promise<QuickCreateResult> {
  const pn = nameSchema.safeParse(payload.name);
  if (!pn.success) return { ok: false, error: pn.error.issues[0].message };
  const pc = hexColor.safeParse(payload.color);
  if (!pc.success) return { ok: false, error: pc.error.issues[0].message };

  const { supabase, tenantId } = await requireTenant();
  const { data: maxRow } = await supabase
    .from('phases')
    .select('order_index')
    .order('order_index', { ascending: false })
    .limit(1)
    .maybeSingle();
  const nextOrder = (maxRow?.order_index ?? 0) + 1;

  const { data, error } = await supabase
    .from('phases')
    .insert({
      tenant_id: tenantId,
      name: pn.data,
      color: pc.data || null,
      order_index: nextOrder,
    })
    .select('id, name')
    .single();
  if (error || !data) {
    return { ok: false, error: error?.message ?? 'Falha ao criar fase.' };
  }

  revalidatePath('/atividades');
  revalidatePath('/configuracoes/fases');
  return { ok: true, data };
}

export async function quickCreateCategoryAction(payload: {
  name: string;
}): Promise<QuickCreateResult> {
  const pn = nameSchema.safeParse(payload.name);
  if (!pn.success) return { ok: false, error: pn.error.issues[0].message };

  const { supabase, tenantId } = await requireTenant();
  const { data: maxRow } = await supabase
    .from('activity_categories')
    .select('order_index')
    .order('order_index', { ascending: false })
    .limit(1)
    .maybeSingle();
  const nextOrder = (maxRow?.order_index ?? 0) + 1;

  const { data, error } = await supabase
    .from('activity_categories')
    .insert({
      tenant_id: tenantId,
      name: pn.data,
      order_index: nextOrder,
    })
    .select('id, name')
    .single();
  if (error || !data) {
    return {
      ok: false,
      error: error?.message ?? 'Falha ao criar categoria.',
    };
  }

  revalidatePath('/atividades');
  revalidatePath('/configuracoes/categorias');
  return { ok: true, data };
}

const abbrSchema = z
  .string()
  .trim()
  .min(1, 'Abreviação obrigatória.')
  .max(8, 'Máximo 8 caracteres.');

export async function quickCreateUnitAction(payload: {
  abbreviation: string;
  name: string;
}): Promise<
  QuickCreateResult<{ id: string; name: string; abbreviation: string }>
> {
  const pa = abbrSchema.safeParse(payload.abbreviation);
  if (!pa.success) return { ok: false, error: pa.error.issues[0].message };
  const pn = nameSchema.safeParse(payload.name);
  if (!pn.success) return { ok: false, error: pn.error.issues[0].message };

  const { supabase, tenantId } = await requireTenant();
  const { data, error } = await supabase
    .from('units')
    .insert({
      tenant_id: tenantId,
      abbreviation: pa.data,
      name: pn.data,
      is_system: false,
    })
    .select('id, name, abbreviation')
    .single();
  if (error || !data) {
    if (error?.code === '23505') {
      return {
        ok: false,
        error: 'Já existe uma unidade com essa abreviação.',
      };
    }
    return { ok: false, error: error?.message ?? 'Falha ao criar unidade.' };
  }

  revalidatePath('/atividades');
  revalidatePath('/configuracoes/unidades');
  return { ok: true, data };
}
