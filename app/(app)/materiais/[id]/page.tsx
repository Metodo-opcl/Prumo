import Link from 'next/link';
import { notFound } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { createClient } from '@/lib/supabase/server';
import type { Material, MaterialGroup, Unit } from '@/lib/types/database';

import { MaterialForm, type MaterialFormPayload } from '../MaterialForm';
import { updateMaterialAction } from './actions';

export const dynamic = 'force-dynamic';

export default async function EditMaterialPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createClient();

  const [matRes, groupsRes, unitsRes] = await Promise.all([
    supabase.from('materials').select('*').eq('id', params.id).maybeSingle(),
    supabase
      .from('material_groups')
      .select('*')
      .order('order_index', { ascending: true }),
    supabase
      .from('units')
      .select('*')
      .order('is_system', { ascending: false })
      .order('abbreviation', { ascending: true }),
  ]);

  if (!matRes.data) notFound();
  const material = matRes.data as Material;
  const groups = (groupsRes.data ?? []) as MaterialGroup[];
  const units = (unitsRes.data ?? []) as Unit[];

  // Bind do id na action — mantem updateMaterialAction generico e
  // serializavel (o Server Component fecha sobre o id e gera uma
  // funcao server-action que o Client invoca sem precisar do id).
  async function submitEdit(payload: MaterialFormPayload) {
    'use server';
    return updateMaterialAction(params.id, payload);
  }

  return (
    <section data-testid="page-materiais-edit">
      <header className="mb-6 flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-xs text-ink-muted mb-1">
            /materiais/{material.code}
          </p>
          <h1 className="font-display text-3xl text-ink">
            {material.description}
          </h1>
        </div>
        <Link href="/materiais">
          <Button variant="ghost">← Voltar</Button>
        </Link>
      </header>

      <MaterialForm
        mode="edit"
        material={material}
        groups={groups}
        units={units}
        submit={submitEdit}
      />
    </section>
  );
}
