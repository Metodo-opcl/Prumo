import Link from 'next/link';

import { SignupForm } from './SignupForm';

export const metadata = {
  title: 'Criar conta — Prumo',
};

export default function SignupPage() {
  return (
    <main className="min-h-screen px-6 py-16">
      <header className="max-w-md mx-auto mb-8 text-center">
        <p className="font-mono text-xs text-ink-muted mb-3">
          <Link href="/" className="hover:text-ink-secondary transition-colors">
            Prumo
          </Link>
          {' · '}
          criar conta
        </p>
        <h1 className="font-display text-3xl text-primary mb-2">
          Crie a conta da sua construtora
        </h1>
        <p className="font-sans text-sm text-ink-secondary">
          Comece grátis em menos de um minuto. Você pode evoluir o plano
          quando precisar — sem perder nada.
        </p>
      </header>

      <SignupForm />
    </main>
  );
}
