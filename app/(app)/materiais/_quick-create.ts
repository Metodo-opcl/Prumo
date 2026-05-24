'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import { requireTenant } from '@/lib/supabase/tenant';

export type QuickCreateResult<T = { id: string; name: string }> =
  | { ok: true; data: T }
  | { ok: false; error: string };

const nameSchema = z.string().trim().min(2, 'Nome muito curto.');

export async function quickCreateMaterialGroupAction(payload: {
  name: string;
}): Promise<QuickCreateResult> {
  const pn = nameSchema.safeParse(payload.name);
  if (!pn.success) return { ok: false, error: pn.error.issues[0].message };

  const { supabase, tenantId } = await requireTenant();
  const { data: maxRow } = await supabase
    .from('material_groups')
    .select('order_index')
    .order('order_index', { ascending: false })
    .limit(1)
    .maybeSingle();
  const nextOrder = (maxRow?.order_index ?? 0) + 1;

  const { data, error } = await supabase
    .from('material_groups')
    .insert({
      tenant_id: tenantId,
      name: pn.data,
      order_index: nextOrder,
    })
    .select('id, name')
    .single();
  if (error || !data) {
    if (error?.code === '23505') {
      return { ok: false, error: 'Já existe um grupo com este nome.' };
    }
    return { ok: false, error: error?.message ?? 'Falha ao criar grupo.' };
  }

  revalidatePath('/materiais');
  revalidatePath('/configuracoes/grupos-materiais');
  return { ok: true, data };
}
