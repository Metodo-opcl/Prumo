'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import { requireTenant } from '@/lib/supabase/tenant';

const rowSchema = z.object({
  material_id: z.string().uuid(),
  unit_cost: z.number().min(0).nullable(),
});

export type PriceUpdateRow = z.infer<typeof rowSchema>;

export type PriceUpdateResult = {
  updated: number;
  error?: string;
};

/**
 * Atualiza apenas `unit_cost` dos materiais indicados.
 * Não altera `activity_inputs` existentes (AC-9.4: snapshot fica intacto).
 */
export async function updatePricesBatchAction(
  rows: PriceUpdateRow[],
): Promise<PriceUpdateResult> {
  const parsed = z.array(rowSchema).safeParse(rows);
  if (!parsed.success) return { updated: 0, error: 'Payload inválido.' };

  const { supabase } = await requireTenant();

  let updated = 0;
  for (const r of parsed.data) {
    const { error } = await supabase
      .from('materials')
      .update({ unit_cost: r.unit_cost })
      .eq('id', r.material_id);
    if (!error) updated++;
  }

  revalidatePath('/materiais');
  return { updated };
}
