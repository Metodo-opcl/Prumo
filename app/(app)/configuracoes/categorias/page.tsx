import { createClient } from '@/lib/supabase/server';
import type { ActivityCategory } from '@/lib/types/database';

import { CategoriesClient } from './CategoriesClient';

export default async function CategoriesPage() {
  const supabase = createClient();

  const { data: categories } = await supabase
    .from('activity_categories')
    .select('*')
    .order('order_index', { ascending: true });

  // Contagem de atividades por categoria
  const { data: activities } = await supabase
    .from('activities')
    .select('category_id');

  const usage: Record<string, number> = {};
  for (const row of activities ?? []) {
    if (row.category_id) {
      usage[row.category_id] = (usage[row.category_id] ?? 0) + 1;
    }
  }

  return (
    <section data-testid="page-categorias">
      <header className="mb-6">
        <p className="font-mono text-xs text-ink-muted mb-1">
          /configuracoes/categorias
        </p>
        <h1 className="font-display text-3xl text-ink">Categorias</h1>
        <p className="font-sans text-ink-secondary mt-1">
          Agrupamento detalhado das atividades (Pintura, Contrapiso, Estrutura…).
        </p>
      </header>

      <CategoriesClient
        categories={(categories ?? []) as ActivityCategory[]}
        usage={usage}
      />
    </section>
  );
}
