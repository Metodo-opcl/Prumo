'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import { requireTenant } from '@/lib/supabase/tenant';

export type ActionResult = { ok?: boolean; error?: string };

const createSchema = z.object({
  name: z.string().trim().min(2, 'Informe um nome com 2+ caracteres.'),
});

const updateSchema = createSchema.extend({
  id: z.string().uuid('id inválido'),
});

export async function createCategoryAction(
  formData: FormData,
): Promise<ActionResult> {
  const parsed = createSchema.safeParse({ name: formData.get('name') });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { supabase, tenantId } = await requireTenant();
  const { data: maxRow } = await supabase
    .from('activity_categories')
    .select('order_index')
    .order('order_index', { ascending: false })
    .limit(1)
    .maybeSingle();
  const nextOrder = (maxRow?.order_index ?? 0) + 1;

  const { error } = await supabase.from('activity_categories').insert({
    tenant_id: tenantId,
    name: parsed.data.name,
    order_index: nextOrder,
  });
  if (error) return { error: error.message };

  revalidatePath('/configuracoes/categorias');
  revalidatePath('/atividades');
  return { ok: true };
}

export async function updateCategoryAction(
  formData: FormData,
): Promise<ActionResult> {
  const parsed = updateSchema.safeParse({
    id: formData.get('id'),
    name: formData.get('name'),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { supabase } = await requireTenant();
  const { error } = await supabase
    .from('activity_categories')
    .update({ name: parsed.data.name })
    .eq('id', parsed.data.id);
  if (error) return { error: error.message };

  revalidatePath('/configuracoes/categorias');
  revalidatePath('/atividades');
  return { ok: true };
}

export async function toggleCategoryActiveAction(
  id: string,
  active: boolean,
): Promise<ActionResult> {
  const { supabase } = await requireTenant();
  const { error } = await supabase
    .from('activity_categories')
    .update({ active })
    .eq('id', id);
  if (error) return { error: error.message };
  revalidatePath('/configuracoes/categorias');
  revalidatePath('/atividades');
  return { ok: true };
}

export async function deleteCategoryAction(id: string): Promise<ActionResult> {
  if (!z.string().uuid().safeParse(id).success) return { error: 'id inválido' };
  const { supabase } = await requireTenant();
  const { error } = await supabase
    .from('activity_categories')
    .delete()
    .eq('id', id);
  if (error) {
    // FK on delete restrict — atividade em uso. Mensagem amigável.
    if (error.code === '23503') {
      return {
        error:
          'Esta categoria está em uso por uma ou mais atividades. Remova ou troque elas antes.',
      };
    }
    return { error: error.message };
  }
  revalidatePath('/configuracoes/categorias');
  revalidatePath('/atividades');
  return { ok: true };
}

export async function moveCategoryAction(
  id: string,
  direction: 'up' | 'down',
): Promise<ActionResult> {
  const { supabase } = await requireTenant();

  const { data: current } = await supabase
    .from('activity_categories')
    .select('id, order_index')
    .eq('id', id)
    .maybeSingle();
  if (!current) return { error: 'Categoria não encontrada.' };

  const neighbor =
    direction === 'up'
      ? await supabase
          .from('activity_categories')
          .select('id, order_index')
          .lt('order_index', current.order_index)
          .order('order_index', { ascending: false })
          .limit(1)
          .maybeSingle()
      : await supabase
          .from('activity_categories')
          .select('id, order_index')
          .gt('order_index', current.order_index)
          .order('order_index', { ascending: true })
          .limit(1)
          .maybeSingle();

  if (!neighbor.data) return { ok: true };

  await supabase
    .from('activity_categories')
    .update({ order_index: neighbor.data.order_index })
    .eq('id', current.id);
  await supabase
    .from('activity_categories')
    .update({ order_index: current.order_index })
    .eq('id', neighbor.data.id);

  revalidatePath('/configuracoes/categorias');
  revalidatePath('/atividades');
  return { ok: true };
}
