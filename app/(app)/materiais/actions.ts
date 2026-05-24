'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import { suggestDuplicateCode, suggestDuplicateName } from '@/lib/activities';
import { requireTenant } from '@/lib/supabase/tenant';

export type ActionResult = {
  ok?: boolean;
  error?: string;
  id?: string;
};

const idSchema = z.string().uuid('id inválido');

export async function toggleMaterialActiveAction(
  id: string,
  active: boolean,
): Promise<ActionResult> {
  if (!idSchema.safeParse(id).success) return { error: 'id inválido' };
  const { supabase } = await requireTenant();
  const { error } = await supabase
    .from('materials')
    .update({ active })
    .eq('id', id);
  if (error) return { error: error.message };
  revalidatePath('/materiais');
  return { ok: true };
}

export async function deleteMaterialAction(
  id: string,
): Promise<ActionResult> {
  if (!idSchema.safeParse(id).success) return { error: 'id inválido' };
  const { supabase } = await requireTenant();
  const { error } = await supabase.from('materials').delete().eq('id', id);
  if (error) {
    // Defesa em profundidade: a UI ja pre-checa o uso e desabilita o botao,
    // mas se o estado mudou entre o load e o submit (outro usuario vinculou
    // o material a uma atividade), o ON DELETE RESTRICT entra. Traduz para
    // mensagem amigavel.
    if (error.code === '23503') {
      return {
        error:
          'Este material está em uso em uma ou mais atividades. Desative-o em vez de excluir.',
      };
    }
    return { error: error.message };
  }
  revalidatePath('/materiais');
  return { ok: true };
}

export async function duplicateMaterialAction(
  id: string,
): Promise<ActionResult> {
  if (!idSchema.safeParse(id).success) return { error: 'id inválido' };
  const { supabase, tenantId } = await requireTenant();

  const { data: src, error: srcErr } = await supabase
    .from('materials')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (srcErr || !src) {
    return { error: srcErr?.message ?? 'Material não encontrado.' };
  }

  const { data: codes } = await supabase.from('materials').select('code');
  const existingCodes = (codes ?? []).map((r) => r.code);
  const newCode = suggestDuplicateCode(existingCodes, src.code);
  const newDescription = suggestDuplicateName(src.description);

  const { data: dup, error: dupErr } = await supabase
    .from('materials')
    .insert({
      tenant_id: tenantId,
      code: newCode,
      description: newDescription,
      detailed_description: src.detailed_description,
      group_id: src.group_id,
      unit_id: src.unit_id,
      unit_cost: src.unit_cost,
      active: src.active,
      // Reservados ao modulo de compras: copiar tambem (preserva refs).
      supplier_id: src.supplier_id,
      brand: src.brand,
      manufacturer_code: src.manufacturer_code,
    })
    .select('id')
    .single();
  if (dupErr || !dup) {
    return { error: dupErr?.message ?? 'Falha ao duplicar.' };
  }

  revalidatePath('/materiais');
  return { ok: true, id: dup.id };
}
