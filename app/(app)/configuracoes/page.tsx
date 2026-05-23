import Link from 'next/link';

import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { createClient } from '@/lib/supabase/server';

export default async function ConfiguracoesIndexPage() {
  const supabase = createClient();

  // Contagens em paralelo, head:true devolve só o count.
  const [phases, categories, units] = await Promise.all([
    supabase.from('phases').select('*', { count: 'exact', head: true }),
    supabase
      .from('activity_categories')
      .select('*', { count: 'exact', head: true }),
    supabase.from('units').select('*', { count: 'exact', head: true }),
  ]);

  return (
    <section data-testid="page-configuracoes">
      <header className="mb-6">
        <p className="font-mono text-xs text-ink-muted mb-1">/configuracoes</p>
        <h1 className="font-display text-3xl text-ink">Configurações</h1>
        <p className="font-sans text-ink-secondary mt-1">
          A estrutura por trás do Banco de Atividades.
        </p>
      </header>

      <div className="grid sm:grid-cols-3 gap-4">
        <ConfigLink
          href="/configuracoes/fases"
          title="Fases"
          hint="Obra Bruta, Obra Fina, Piscina, Obra Externa…"
          count={phases.count ?? 0}
        />
        <ConfigLink
          href="/configuracoes/categorias"
          title="Categorias"
          hint="Pintura, Contrapiso, Estrutura…"
          count={categories.count ?? 0}
        />
        <ConfigLink
          href="/configuracoes/unidades"
          title="Unidades"
          hint="m², m³, un, kg, vb, pç, cj…"
          count={units.count ?? 0}
        />
      </div>
    </section>
  );
}

function ConfigLink({
  href,
  title,
  hint,
  count,
}: {
  href: string;
  title: string;
  hint: string;
  count: number;
}) {
  return (
    <Link
      href={href}
      className="block hover:-translate-y-px transition-transform"
      data-testid={`config-link-${title.toLowerCase()}`}
    >
      <Card className="h-full">
        <div className="flex items-start justify-between">
          <CardTitle>{title}</CardTitle>
          <span className="font-mono text-2xl text-primary">{count}</span>
        </div>
        <CardDescription>{hint}</CardDescription>
        <p className="font-mono text-xs text-ink-muted mt-3">Gerenciar →</p>
      </Card>
    </Link>
  );
}
