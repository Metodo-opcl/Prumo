export default function AtividadesPlaceholderPage() {
  return (
    <section data-testid="page-atividades">
      <header className="mb-6">
        <p className="font-mono text-xs text-ink-muted mb-1">/atividades</p>
        <h1 className="font-display text-3xl text-ink">Banco de atividades</h1>
        <p className="font-sans text-ink-secondary mt-1">
          Tela principal em construção (Step 7 do Bloco 2).
        </p>
      </header>

      <div className="rounded-card border-dashed border-2 border-strong p-8 bg-surface-card">
        <p className="font-sans text-ink-secondary">
          Este placeholder confirma que o shell autenticado, o middleware e o
          JWT com{' '}
          <code className="font-mono text-xs bg-surface px-1 py-0.5 rounded">
            tenant_id
          </code>{' '}
          estão funcionando. O CRUD de atividades é construído nos próximos
          steps.
        </p>
      </div>
    </section>
  );
}
