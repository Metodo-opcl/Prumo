'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import { requireTenant } from '@/lib/supabase/tenant';

export type ActionResult = { ok?: boolean; error?: string };

const createSchema = z.object({
  abbreviation: z
    .string()
    .trim()
    .min(1, 'Abreviação obrigatória.')
    .max(8, 'Máximo 8 caracteres.'),
  name: z.string().trim().min(2, 'Informe um nome com 2+ caracteres.'),
});

const updateSchema = createSchema.extend({
  id: z.string().uuid('id inválido'),
});

export async function createUnitAction(
  formData: FormData,
): Promise<ActionResult> {
  const parsed = createSchema.safeParse({
    abbreviation: formData.get('abbreviation'),
    name: formData.get('name'),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { supabase, tenantId } = await requireTenant();
  const { error } = await supabase.from('units').insert({
    tenant_id: tenantId,
    abbreviation: parsed.data.abbreviation,
    name: parsed.data.name,
    is_system: false,
  });
  if (error) {
    if (error.code === '23505') {
      return { error: 'Já existe uma unidade com essa abreviação.' };
    }
    return { error: error.message };
  }
  revalidatePath('/configuracoes/unidades');
  revalidatePath('/atividades');
  return { ok: true };
}

export async function updateUnitAction(
  formData: FormData,
): Promise<ActionResult> {
  const parsed = updateSchema.safeParse({
    id: formData.get('id'),
    abbreviation: formData.get('abbreviation'),
    name: formData.get('name'),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { supabase } = await requireTenant();
  // is_system pode ser renomeada? Spec só fala em "não deletar". Vou
  // permitir renomear (UX flexibilidade) — restrição só no delete.
  const { error } = await supabase
    .from('units')
    .update({
      abbreviation: parsed.data.abbreviation,
      name: parsed.data.name,
    })
    .eq('id', parsed.data.id);
  if (error) {
    if (error.code === '23505') {
      return { error: 'Já existe uma unidade com essa abreviação.' };
    }
    return { error: error.message };
  }
  revalidatePath('/configuracoes/unidades');
  revalidatePath('/atividades');
  return { ok: true };
}

export async function deleteUnitAction(id: string): Promise<ActionResult> {
  if (!z.string().uuid().safeParse(id).success) return { error: 'id inválido' };
  const { supabase } = await requireTenant();
  const { error } = await supabase.from('units').delete().eq('id', id);
  if (error) {
    // Trigger 'units_block_system_delete' (P0001) ou FK restrict (23503)
    if (error.code === 'P0001') {
      return { error: 'Unidades do sistema não podem ser deletadas.' };
    }
    if (error.code === '23503') {
      return {
        error:
          'Esta unidade está em uso por uma ou mais atividades. Remova ou troque elas antes.',
      };
    }
    return { error: error.message };
  }
  revalidatePath('/configuracoes/unidades');
  revalidatePath('/atividades');
  return { ok: true };
}
