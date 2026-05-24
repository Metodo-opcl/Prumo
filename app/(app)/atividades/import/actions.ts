'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import { requireTenant } from '@/lib/supabase/tenant';

export type ImportRow = {
  code: string;
  name: string;
  description?: string;
  unit_id: string;
  category_name: string;
  phase_names: string[];
  productivity_manual: number | null;
  alert_days: number;
};

export type ImportPayload = {
  creates: ImportRow[];
  updates: Array<ImportRow & { id: string }>;
};

export type ImportResult = {
  ok?: boolean;
  error?: string;
  created?: number;
  updated?: number;
  failed?: number;
  errors?: Array<{ code: string; message: string }>;
};

const rowSchema = z.object({
  code: z.string().trim().min(1),
  name: z.string().trim().min(2),
  description: z.string().optional(),
  unit_id: z.string().uuid(),
  category_name: z.string().trim().min(1),
  phase_names: z.array(z.string().trim().min(1)),
  productivity_manual: z.number().nullable(),
  alert_days: z.number().int().min(0),
});

const payloadSchema = z.object({
  creates: z.array(rowSchema),
  updates: z.array(rowSchema.extend({ id: z.string().uuid() })),
});

export async function importActivitiesAction(
  payload: ImportPayload,
): Promise<ImportResult> {
  const parsed = payloadSchema.safeParse(payload);
  if (!parsed.success) return { error: 'Payload inválido.' };

  const { supabase, tenantId } = await requireTenant();

  // ============================================================
  // 1. Resolver / criar categorias necessárias
  // ============================================================
  const allCategoryNames = new Set<string>();
  for (const r of [...parsed.data.creates, ...parsed.data.updates]) {
    allCategoryNames.add(r.category_name);
  }

  const { data: existingCats } = await supabase
    .from('activity_categories')
    .select('id, name');
  const catByName: Record<string, string> = {};
  for (const c of existingCats ?? []) {
    catByName[c.name.toLowerCase()] = c.id;
  }

  const newCatNames = [...allCategoryNames].filter(
    (n) => !catByName[n.toLowerCase()],
  );
  if (newCatNames.length > 0) {
    const { data: maxCat } = await supabase
      .from('activity_categories')
      .select('order_index')
      .order('order_index', { ascending: false })
      .limit(1)
      .maybeSingle();
    let next = (maxCat?.order_index ?? 0) + 1;
    const toInsert = newCatNames.map((name) => ({
      tenant_id: tenantId,
      name,
      order_index: next++,
    }));
    const { data: inserted } = await supabase
      .from('activity_categories')
      .insert(toInsert)
      .select('id, name');
    for (const c of inserted ?? []) {
      catByName[c.name.toLowerCase()] = c.id;
    }
  }

  // ============================================================
  // 2. Resolver / criar fases necessárias
  // ============================================================
  const allPhaseNames = new Set<string>();
  for (const r of [...parsed.data.creates, ...parsed.data.updates]) {
    for (const p of r.phase_names) allPhaseNames.add(p);
  }

  const { data: existingPhases } = await supabase
    .from('phases')
    .select('id, name');
  const phaseByName: Record<string, string> = {};
  for (const p of existingPhases ?? []) {
    phaseByName[p.name.toLowerCase()] = p.id;
  }

  const newPhaseNames = [...allPhaseNames].filter(
    (n) => !phaseByName[n.toLowerCase()],
  );
  if (newPhaseNames.length > 0) {
    const { data: maxPhase } = await supabase
      .from('phases')
      .select('order_index')
      .order('order_index', { ascending: false })
      .limit(1)
      .maybeSingle();
    let next = (maxPhase?.order_index ?? 0) + 1;
    const toInsert = newPhaseNames.map((name) => ({
      tenant_id: tenantId,
      name,
      order_index: next++,
    }));
    const { data: inserted } = await supabase
      .from('phases')
      .insert(toInsert)
      .select('id, name');
    for (const p of inserted ?? []) {
      phaseByName[p.name.toLowerCase()] = p.id;
    }
  }

  // ============================================================
  // 3. Processar creates
  // ============================================================
  const errors: Array<{ code: string; message: string }> = [];
  let created = 0;
  let updated = 0;

  for (const row of parsed.data.creates) {
    const categoryId = catByName[row.category_name.toLowerCase()];
    const phaseIds = row.phase_names
      .map((n) => phaseByName[n.toLowerCase()])
      .filter(Boolean);

    const { data: act, error: insErr } = await supabase
      .from('activities')
      .insert({
        tenant_id: tenantId,
        code: row.code,
        name: row.name,
        description: row.description ?? null,
        unit_id: row.unit_id,
        category_id: categoryId,
        alert_enabled: true,
        alert_days: row.alert_days,
        productivity_mode:
          row.productivity_manual != null ? 'manual' : 'auto',
        productivity_manual: row.productivity_manual,
      })
      .select('id')
      .single();

    if (insErr || !act) {
      errors.push({
        code: row.code,
        message: insErr?.message ?? 'falha ao inserir',
      });
      continue;
    }
    if (phaseIds.length > 0) {
      await supabase
        .from('activity_phases')
        .insert(
          phaseIds.map((pid) => ({ activity_id: act.id, phase_id: pid })),
        );
    }
    created++;
  }

  // ============================================================
  // 4. Processar updates
  // ============================================================
  for (const row of parsed.data.updates) {
    const categoryId = catByName[row.category_name.toLowerCase()];
    const phaseIds = row.phase_names
      .map((n) => phaseByName[n.toLowerCase()])
      .filter(Boolean);

    const { error: updErr } = await supabase
      .from('activities')
      .update({
        name: row.name,
        description: row.description ?? null,
        unit_id: row.unit_id,
        category_id: categoryId,
        alert_days: row.alert_days,
        productivity_mode:
          row.productivity_manual != null ? 'manual' : 'auto',
        productivity_manual: row.productivity_manual,
      })
      .eq('id', row.id);
    if (updErr) {
      errors.push({ code: row.code, message: updErr.message });
      continue;
    }

    await supabase
      .from('activity_phases')
      .delete()
      .eq('activity_id', row.id);
    if (phaseIds.length > 0) {
      await supabase
        .from('activity_phases')
        .insert(
          phaseIds.map((pid) => ({
            activity_id: row.id,
            phase_id: pid,
          })),
        );
    }
    updated++;
  }

  revalidatePath('/atividades');
  return {
    ok: true,
    created,
    updated,
    failed: errors.length,
    errors,
  };
}
