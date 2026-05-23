export default function HomePage() {
  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <section className="text-center max-w-xl">
        <h1
          data-testid="hero-title"
          className="font-display text-primary text-6xl mb-6"
        >
          Prumo
        </h1>
        <p
          data-testid="hero-subtitle"
          className="font-sans text-ink-secondary text-lg"
        >
          Gestão de obras de alto padrão. Orçamento, cronograma e pacote de
          serviço, em um único ritmo.
        </p>
        <p
          data-testid="version-tag"
          className="font-mono text-ink-muted text-sm mt-10"
        >
          v0.1.0 · fundação
        </p>
      </section>
    </main>
  );
}
