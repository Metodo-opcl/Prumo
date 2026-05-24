'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import {
  suggestDuplicateCode,
  suggestDuplicateName,
} from '@/lib/activities';
import { requireTenant } from '@/lib/supabase/tenant';
import type { InputGroupType, MaterialForPicker } from '@/lib/types/database';

export type ActionResult = {
  ok?: boolean;
  error?: string;
  id?: string;
};

/**
 * Carrega todos os materiais ativos do tenant com grupo e unidade.
 * Usado pelo modal "Nova atividade" para o seletor de insumos inline.
 */
export async function getMaterialsForPickerAction(): Promise<MaterialForPicker[]> {
  const { supabase } = await requireTenant();
  const { data } = await supabase
    .from('materials')
    .select(
      'id, code, description, group_id, unit_id, unit_cost, active,' +
        'group:material_groups(name, input_group_type),' +
        'unit:units(abbreviation)',
    )
    .eq('active', true)
    .order('code', { ascending: true });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data ?? []).map((m: any) => ({
    id: m.id,
    code: m.code,
    description: m.description,
    group_id: m.group_id ?? null,
    group_name: m.group?.name ?? null,
    group_input_type: (m.group?.input_group_type ?? 'material') as InputGroupType,
    unit_id: m.unit_id ?? null,
    unit_abbreviation: m.unit?.abbreviation ?? null,
    unit_cost: m.unit_cost != null ? Number(m.unit_cost) : null,
    active: m.active,
  }));
}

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
