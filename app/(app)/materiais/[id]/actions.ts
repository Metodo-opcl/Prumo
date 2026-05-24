'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import { requireTenant } from '@/lib/supabase/tenant';

import type {
  MaterialFormPayload,
  MaterialFormResult,
} from '../MaterialForm';

const payloadSchema = z.object({
  code: z.string().trim().min(1, 'Código obrigatório.'),
  description: z.string().trim().min(2, 'Descrição obrigatória (2+ chars).'),
  detailed_description: z.string().trim().nullable(),
  group_id: z.string().uuid('Grupo obrigatório.'),
  unit_id: z.string().uuid('Unidade obrigatória.'),
  unit_cost: z.number().min(0, 'Preço não pode ser negativo.').nullable(),
  active: z.boolean(),
});

const idSchema = z.string().uuid('id inválido');

export async function updateMaterialAction(
  id: string,
  payload: MaterialFormPayload,
): Promise<MaterialFormResult> {
  if (!idSchema.safeParse(id).success) {
    return { error: 'id inválido' };
  }

  const parsed = payloadSchema.safeParse(payload);
  if (!parsed.success) {
    const fe = parsed.error.flatten().fieldErrors;
    const fieldErrors: MaterialFormResult['fieldErrors'] = {};
    for (const [k, v] of Object.entries(fe)) {
      if (v?.[0]) {
        fieldErrors[k as keyof MaterialFormPayload] = v[0];
      }
    }
    return { fieldErrors };
  }

  const { supabase } = await requireTenant();
  const { error } = await supabase
    .from('materials')
    .update({
      code: parsed.data.code,
      description: parsed.data.description,
      detailed_description: parsed.data.detailed_description,
      group_id: parsed.data.group_id,
      unit_id: parsed.data.unit_id,
      unit_cost: parsed.data.unit_cost,
      active: parsed.data.active,
    })
    .eq('id', id);

  if (error) {
    if (error.code === '23505') {
      return { fieldErrors: { code: 'Já existe um material com este código.' } };
    }
    return { error: error.message };
  }

  revalidatePath('/materiais');
  revalidatePath(`/materiais/${id}`);
  return {};
}
