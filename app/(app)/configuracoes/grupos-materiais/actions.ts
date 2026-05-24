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

export async function createMaterialGroupAction(
  formData: FormData,
): Promise<ActionResult> {
  const parsed = createSchema.safeParse({ name: formData.get('name') });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { supabase, tenantId } = await requireTenant();
  const { data: maxRow } = await supabase
    .from('material_groups')
    .select('order_index')
    .order('order_index', { ascending: false })
    .limit(1)
    .maybeSingle();
  const nextOrder = (maxRow?.order_index ?? 0) + 1;

  const { error } = await supabase.from('material_groups').insert({
    tenant_id: tenantId,
    name: parsed.data.name,
    order_index: nextOrder,
  });
  if (error) {
    // unique violation no indice case-insensitive (lower(name)).
    if (error.code === '23505') {
      return { error: 'Já existe um grupo com este nome.' };
    }
    return { error: error.message };
  }

  revalidatePath('/configuracoes/grupos-materiais');
  revalidatePath('/materiais');
  return { ok: true };
}

export async function updateMaterialGroupAction(
  formData: FormData,
): Promise<ActionResult> {
  const parsed = updateSchema.safeParse({
    id: formData.get('id'),
    name: formData.get('name'),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { supabase } = await requireTenant();
  const { error } = await supabase
    .from('material_groups')
    .update({ name: parsed.data.name })
    .eq('id', parsed.data.id);
  if (error) {
    if (error.code === '23505') {
      return { error: 'Já existe um grupo com este nome.' };
    }
    return { error: error.message };
  }

  revalidatePath('/configuracoes/grupos-materiais');
  revalidatePath('/materiais');
  return { ok: true };
}

export async function toggleMaterialGroupActiveAction(
  id: string,
  active: boolean,
): Promise<ActionResult> {
  const { supabase } = await requireTenant();
  const { error } = await supabase
    .from('material_groups')
    .update({ active })
    .eq('id', id);
  if (error) return { error: error.message };
  revalidatePath('/configuracoes/grupos-materiais');
  revalidatePath('/materiais');
  return { ok: true };
}

export async function deleteMaterialGroupAction(
  id: string,
): Promise<ActionResult> {
  if (!z.string().uuid().safeParse(id).success) return { error: 'id inválido' };
  const { supabase } = await requireTenant();
  const { error } = await supabase
    .from('material_groups')
    .delete()
    .eq('id', id);
  if (error) {
    // Defesa em profundidade: a UI ja pre-checa o uso e bloqueia o botao,
    // mas se o estado mudou entre o load e o submit (outro usuario criou
    // material apontando para este grupo), o ON DELETE RESTRICT entra.
    if (error.code === '23503') {
      return {
        error:
          'Este grupo está em uso por um ou mais materiais. Desative-o em vez de excluir.',
      };
    }
    return { error: error.message };
  }
  revalidatePath('/configuracoes/grupos-materiais');
  revalidatePath('/materiais');
  return { ok: true };
}

export async function moveMaterialGroupAction(
  id: string,
  direction: 'up' | 'down',
): Promise<ActionResult> {
  const { supabase } = await requireTenant();

  const { data: current } = await supabase
    .from('material_groups')
    .select('id, order_index')
    .eq('id', id)
    .maybeSingle();
  if (!current) return { error: 'Grupo não encontrado.' };

  const neighbor =
    direction === 'up'
      ? await supabase
          .from('material_groups')
          .select('id, order_index')
          .lt('order_index', current.order_index)
          .order('order_index', { ascending: false })
          .limit(1)
          .maybeSingle()
      : await supabase
          .from('material_groups')
          .select('id, order_index')
          .gt('order_index', current.order_index)
          .order('order_index', { ascending: true })
          .limit(1)
          .maybeSingle();

  if (!neighbor.data) return { ok: true }; // já está no extremo

  await supabase
    .from('material_groups')
    .update({ order_index: neighbor.data.order_index })
    .eq('id', current.id);
  await supabase
    .from('material_groups')
    .update({ order_index: current.order_index })
    .eq('id', neighbor.data.id);

  revalidatePath('/configuracoes/grupos-materiais');
  revalidatePath('/materiais');
  return { ok: true };
}
