import Link from 'next/link';

import { createAdminClient } from '@/lib/supabase/admin';
import type { Plan } from '@/lib/types/database';

import { SignupForm } from './SignupForm';
import type { PlanCardData } from './PlanCard';

export const metadata = {
  title: 'Criar conta — Prumo',
};

const planOrder: Plan[] = ['free', 'starter', 'silver', 'gold'];

async function loadPlans(): Promise<PlanCardData[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from('plan_features')
    .select('plan, max_members, max_works')
    .eq('feature_key', 'base');

  if (error || !data) {
    throw new Error(
      'Não foi possível carregar os planos. Verifique se a tabela plan_features está semeada (supabase/seeds/plan_features.sql).',
    );
  }

  // Ordena na sequência de exibição.
  return [...data].sort(
    (a, b) => planOrder.indexOf(a.plan as Plan) - planOrder.indexOf(b.plan as Plan),
  ) as PlanCardData[];
}

export default async function SignupPage() {
  const plans = await loadPlans();

  return (
    <main className="min-h-screen px-6 py-12">
      <header className="max-w-3xl mx-auto mb-12 text-center">
        <p className="font-mono text-xs text-ink-muted mb-3">
          <Link href="/" className="hover:text-ink-secondary transition-colors">
            Prumo
          </Link>
          {' · '}
          criar conta
        </p>
        <h1 className="font-display text-4xl text-primary mb-3">
          Crie a conta da sua construtora
        </h1>
        <p className="font-sans text-ink-secondary">
          Escolha um plano e preencha os dados. Você pode começar grátis e
          fazer upgrade depois sem perder nada.
        </p>
      </header>

      <SignupForm plans={plans} />
    </main>
  );
}
