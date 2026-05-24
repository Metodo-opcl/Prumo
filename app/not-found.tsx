import Link from 'next/link';

import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center px-6 py-12">
      <div className="text-center max-w-md">
        <p className="font-mono text-sm text-ink-muted mb-4">erro 404</p>
        <h1 className="font-display text-5xl text-primary mb-3">
          Página não encontrada
        </h1>
        <p className="font-sans text-ink-secondary mb-8">
          O endereço que você buscou não existe — ou foi movido. Você pode
          voltar e tentar de novo.
        </p>
        <Link href="/atividades">
          <Button size="lg">Ir para o Banco de atividades</Button>
        </Link>
      </div>
    </main>
  );
}
