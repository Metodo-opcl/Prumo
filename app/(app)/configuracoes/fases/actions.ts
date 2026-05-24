'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import { requireTenant } from '@/lib/supabase/tenant';

export type ActionResult = { ok?: boolean; error?: string };

const hexColor = z
  .union([
    z.string().regex(/^#[0-9a-f]{6}$/i, 'Cor inválida (use #RRGGBB).'),
    z.literal(''),
  ])
  .optional();

const createSchema = z.object({
  name: z.string().trim().min(2, 'Informe um nome com 2+ caracteres.'),
  color: hexColor,
});

const updateSchema = createSchema.extend({
  id: z.string().uuid('id inválido'),
});

export async function createPhaseAction(
  formData: FormData,
): Promise<ActionResult> {
  const parsed = createSchema.safeParse({
    name: formData.get('name'),
    color: formData.get('color'),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { supabase, tenantId } = await requireTenant();
  const { data: maxRow } = await supabase
    .from('phases')
    .select('order_index')
    .order('order_index', { ascending: false })
    .limit(1)
    .maybeSingle();
  const nextOrder = (maxRow?.order_index ?? 0) + 1;

  const { error } = await supabase.from('phases').insert({
    tenant_id: tenantId,
    name: parsed.data.name,
    color: parsed.data.color || null,
    order_index: nextOrder,
  });
  if (error) return { error: error.message };

  revalidatePath('/configuracoes/fases');
  revalidatePath('/atividades');
  return { ok: true };
}

export async function updatePhaseAction(
  formData: FormData,
): Promise<ActionResult> {
  const parsed = updateSchema.safeParse({
    id: formData.get('id'),
    name: formData.get('name'),
    color: formData.get('color'),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { supabase } = await requireTenant();
  const { error } = await supabase
    .from('phases')
    .update({
      name: parsed.data.name,
      color: parsed.data.color || null,
    })
    .eq('id', parsed.data.id);
  if (error) return { error: error.message };

  revalidatePath('/configuracoes/fases');
  revalidatePath('/atividades');
  return { ok: true };
}

export async function togglePhaseActiveAction(
  id: string,
  active: boolean,
): Promise<ActionResult> {
  const { supabase } = await requireTenant();
  const { error } = await supabase
    .from('phases')
    .update({ active })
    .eq('id', id);
  if (error) return { error: error.message };
  revalidatePath('/configuracoes/fases');
  revalidatePath('/atividades');
  return { ok: true };
}

export async function deletePhaseAction(id: string): Promise<ActionResult> {
  if (!z.string().uuid().safeParse(id).success) return { error: 'id inválido' };
  const { supabase } = await requireTenant();
  const { error } = await supabase.from('phases').delete().eq('id', id);
  if (error) return { error: error.message };
  revalidatePath('/configuracoes/fases');
  revalidatePath('/atividades');
  return { ok: true };
}

export async function movePhaseAction(
  id: string,
  direction: 'up' | 'down',
): Promise<ActionResult> {
  const { supabase } = await requireTenant();

  const { data: current } = await supabase
    .from('phases')
    .select('id, order_index')
    .eq('id', id)
    .maybeSingle();
  if (!current) return { error: 'Fase não encontrada.' };

  const neighbor =
    direction === 'up'
      ? await supabase
          .from('phases')
          .select('id, order_index')
          .lt('order_index', current.order_index)
          .order('order_index', { ascending: false })
          .limit(1)
          .maybeSingle()
      : await supabase
          .from('phases')
          .select('id, order_index')
          .gt('order_index', current.order_index)
          .order('order_index', { ascending: true })
          .limit(1)
          .maybeSingle();

  if (!neighbor.data) return { ok: true }; // já está no extremo

  await supabase
    .from('phases')
    .update({ order_index: neighbor.data.order_index })
    .eq('id', current.id);
  await supabase
    .from('phases')
    .update({ order_index: current.order_index })
    .eq('id', neighbor.data.id);

  revalidatePath('/configuracoes/fases');
  revalidatePath('/atividades');
  return { ok: true };
}
