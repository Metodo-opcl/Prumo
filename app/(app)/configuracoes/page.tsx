import { Card, CardDescription, CardTitle } from '@/components/ui/card';

export default function ConfiguracoesIndexPage() {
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
        <PlaceholderCard
          title="Fases"
          hint="Obra Bruta, Obra Fina, Piscina, Obra Externa…"
        />
        <PlaceholderCard
          title="Categorias"
          hint="Pintura, Contrapiso, Estrutura…"
        />
        <PlaceholderCard
          title="Unidades"
          hint="m², m³, un, kg, vb, pç, cj…"
        />
      </div>
    </section>
  );
}

function PlaceholderCard({ title, hint }: { title: string; hint: string }) {
  return (
    <Card className="opacity-60">
      <CardTitle>{title}</CardTitle>
      <CardDescription>{hint}</CardDescription>
      <p className="font-mono text-xs text-ink-muted mt-3">Step 6 do Bloco 2</p>
    </Card>
  );
}
