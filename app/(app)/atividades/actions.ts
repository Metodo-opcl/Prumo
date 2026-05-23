'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import {
  suggestDuplicateCode,
  suggestDuplicateName,
} from '@/lib/activities';
import { requireTenant } from '@/lib/supabase/tenant';

export type ActionResult = {
  ok?: boolean;
  error?: string;
  id?: string;
};

const idSchema = z.string().uuid('id inválido');

export async function toggleActivityActiveAction(
  id: string,
  active: boolean,
): Promise<ActionResult> {
  if (!idSchema.safeParse(id).success) return { error: 'id inválido' };
  const { supabase } = await requireTenant();
  const { error } = await supabase
    .from('activities')
    .update({ active })
    .eq('id', id);
  if (error) return { error: error.message };
  revalidatePath('/atividades');
  return { ok: true };
}

export async function deleteActivityAction(
  id: string,
): Promise<ActionResult> {
  if (!idSchema.safeParse(id).success) return { error: 'id inválido' };
  const { supabase } = await requireTenant();
  const { error } = await supabase.from('activities').delete().eq('id', id);
  if (error) return { error: error.message };
  revalidatePath('/atividades');
  return { ok: true };
}

export async function duplicateActivityAction(
  id: string,
): Promise<ActionResult> {
  if (!idSchema.safeParse(id).success) return { error: 'id inválido' };
  const { supabase, tenantId } = await requireTenant();

  const { data: src, error: srcErr } = await supabase
    .from('activities')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (srcErr || !src) {
    return { error: srcErr?.message ?? 'Atividade não encontrada.' };
  }

  const { data: codes } = await supabase.from('activities').select('code');
  const existingCodes = (codes ?? []).map((r) => r.code);
  const newCode = suggestDuplicateCode(existingCodes, src.code);
  const newName = suggestDuplicateName(src.name);

  const { data: dup, error: dupErr } = await supabase
    .from('activities')
    .insert({
      tenant_id: tenantId,
      code: newCode,
      name: newName,
      description: src.description,
      unit_id: src.unit_id,
      category_id: src.category_id,
      alert_enabled: src.alert_enabled,
      alert_days: src.alert_days,
      productivity_mode: src.productivity_mode,
      productivity_manual: src.productivity_manual,
      // productivity_calculated e sample_count NAO copiados — comecam do zero
      cost_mode: src.cost_mode,
      direct_cost: src.direct_cost,
      active: src.active,
    })
    .select('id')
    .single();
  if (dupErr || !dup) {
    return { error: dupErr?.message ?? 'Falha ao duplicar.' };
  }

  // Copia activity_phases
  const { data: phaseLinks } = await supabase
    .from('activity_phases')
    .select('phase_id')
    .eq('activity_id', id);
  if (phaseLinks && phaseLinks.length > 0) {
    await supabase.from('activity_phases').insert(
      phaseLinks.map((p) => ({
        activity_id: dup.id,
        phase_id: p.phase_id,
      })),
    );
  }

  // Copia activity_inputs
  const { data: inputs } = await supabase
    .from('activity_inputs')
    .select(
      'material_id, code, description, group_type, unit, coefficient, unit_cost',
    )
    .eq('activity_id', id);
  if (inputs && inputs.length > 0) {
    await supabase.from('activity_inputs').insert(
      inputs.map((i) => ({
        tenant_id: tenantId,
        activity_id: dup.id,
        material_id: i.material_id,
        code: i.code,
        description: i.description,
        group_type: i.group_type,
        unit: i.unit,
        coefficient: i.coefficient,
        unit_cost: i.unit_cost,
      })),
    );
  }

  revalidatePath('/atividades');
  return { ok: true, id: dup.id };
}
