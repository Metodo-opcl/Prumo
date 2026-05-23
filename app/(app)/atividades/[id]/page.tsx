import Link from 'next/link';
import { notFound } from 'next/navigation';

import { createClient } from '@/lib/supabase/server';
import type {
  Activity,
  ActivityCategory,
  ActivityInput,
  Phase,
  Unit,
} from '@/lib/types/database';

import { EditActivityForm } from './EditActivityForm';

export default async function EditActivityPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createClient();

  const [actRes, catsRes, phasesRes, unitsRes, linksRes, inputsRes] =
    await Promise.all([
      supabase
        .from('activities')
        .select('*')
        .eq('id', params.id)
        .maybeSingle(),
      supabase.from('activity_categories').select('*').order('name'),
      supabase.from('phases').select('*').order('order_index'),
      supabase
        .from('units')
        .select('*')
        .order('is_system', { ascending: false })
        .order('abbreviation'),
      supabase
        .from('activity_phases')
        .select('phase_id')
        .eq('activity_id', params.id),
      supabase
        .from('activity_inputs')
        .select('*')
        .eq('activity_id', params.id)
        .order('created_at'),
    ]);

  if (!actRes.data) notFound();

  const activity = actRes.data as Activity;
  const categories = (catsRes.data ?? []) as ActivityCategory[];
  const phases = (phasesRes.data ?? []) as Phase[];
  const units = (unitsRes.data ?? []) as Unit[];
  const phaseIds = (linksRes.data ?? []).map((r) => r.phase_id);
  const inputs = (inputsRes.data ?? []) as ActivityInput[];

  return (
    <section data-testid="page-edit-activity">
      <header className="mb-6">
        <p className="font-mono text-xs text-ink-muted mb-1">
          <Link
            href="/atividades"
            className="hover:text-primary underline-offset-2 hover:underline"
          >
            /atividades
          </Link>{' '}
          / {activity.code}
        </p>
        <h1 className="font-display text-3xl text-ink">{activity.name}</h1>
      </header>

      <EditActivityForm
        activity={activity}
        categories={categories}
        phases={phases}
        units={units}
        phaseIds={phaseIds}
        inputs={inputs}
      />
    </section>
  );
}
