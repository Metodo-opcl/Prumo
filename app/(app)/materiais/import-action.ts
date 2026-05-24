'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import { requireTenant } from '@/lib/supabase/tenant';

const createRowSchema = z.object({
  code: z.string().trim().min(1),
  description: z.string().trim().min(2),
  detailed_description: z.string().nullable(),
  group_name: z.string().trim().min(1),
  unit_id: z.string().uuid(),
  unit_cost: z.number().min(0).nullable(),
  active: z.boolean(),
});

const updateRowSchema = createRowSchema.extend({
  existing_id: z.string().uuid(),
});

export type ImportCreateRow = z.infer<typeof createRowSchema>;
export type ImportUpdateRow = z.infer<typeof updateRowSchema>;

export type ImportResult = {
  created: number;
  updated: number;
  error?: string;
};

export async function importMaterialsAction(
  toCreate: ImportCreateRow[],
  toUpdate: ImportUpdateRow[],
): Promise<ImportResult> {
  const createParsed = z.array(createRowSchema).safeParse(toCreate);
  const updateParsed = z.array(updateRowSchema).safeParse(toUpdate);
  if (!createParsed.success || !updateParsed.success) {
    return { created: 0, updated: 0, error: 'Payload inválido.' };
  }

  const { supabase, tenantId } = await requireTenant();

  // Resolve group IDs, creating missing groups automatically.
  const allGroupNames = [
    ...new Set([
      ...createParsed.data.map((r) => r.group_name.trim()),
      ...updateParsed.data.map((r) => r.group_name.trim()),
    ]),
  ];

  const { data: existingGroups } = await supabase
    .from('material_groups')
    .select('id, name')
    .eq('tenant_id', tenantId);

  const groupIdByName: Record<string, string> = {};
  for (const g of existingGroups ?? []) {
    groupIdByName[g.name.trim().toLowerCase()] = g.id;
  }

  const missingGroupNames = allGroupNames.filter(
    (n) => !groupIdByName[n.toLowerCase()],
  );

  if (missingGroupNames.length > 0) {
    const { data: topOrder } = await supabase
      .from('material_groups')
      .select('order_index')
      .eq('tenant_id', tenantId)
      .order('order_index', { ascending: false })
      .limit(1)
      .maybeSingle();

    let nextOrder = (topOrder?.order_index ?? 0) + 1;

    const { data: newGroups, error: groupErr } = await supabase
      .from('material_groups')
      .insert(
        missingGroupNames.map((name) => ({
          tenant_id: tenantId,
          name,
          order_index: nextOrder++,
          active: true,
        })),
      )
      .select('id, name');

    if (groupErr) return { created: 0, updated: 0, error: groupErr.message };

    for (const g of newGroups ?? []) {
      groupIdByName[g.name.trim().toLowerCase()] = g.id;
    }
  }

  // Batch insert creates.
  let created = 0;
  if (createParsed.data.length > 0) {
    const { error: insErr } = await supabase.from('materials').insert(
      createParsed.data.map((r) => ({
        tenant_id: tenantId,
        code: r.code,
        description: r.description,
        detailed_description: r.detailed_description,
        group_id: groupIdByName[r.group_name.trim().toLowerCase()],
        unit_id: r.unit_id,
        unit_cost: r.unit_cost,
        active: r.active,
      })),
    );
    if (insErr) return { created: 0, updated: 0, error: insErr.message };
    created = createParsed.data.length;
  }

  // Individual updates by existing_id (best-effort — skip failed rows).
  let updated = 0;
  for (const r of updateParsed.data) {
    const { error: updErr } = await supabase
      .from('materials')
      .update({
        description: r.description,
        detailed_description: r.detailed_description,
        group_id: groupIdByName[r.group_name.trim().toLowerCase()],
        unit_id: r.unit_id,
        unit_cost: r.unit_cost,
        active: r.active,
      })
      .eq('id', r.existing_id);
    if (!updErr) updated++;
  }

  revalidatePath('/materiais');
  return { created, updated };
}
