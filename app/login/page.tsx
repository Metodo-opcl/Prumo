import { Suspense } from 'react';

import { LoginForm } from './LoginForm';

export default function LoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md">
        <header className="text-center mb-8">
          <h1 className="font-display text-primary text-4xl mb-2">Prumo</h1>
          <p className="font-sans text-ink-secondary text-sm">
            Gestão de obras de alto padrão.
          </p>
        </header>
        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
