'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useFormState, useFormStatus } from 'react-dom';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { FormError } from '@/components/ui/form-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Plan } from '@/lib/types/database';

import { signupMasterAction, type SignupActionResult } from './actions';
import { PlanCard, type PlanCardData } from './PlanCard';

export function SignupForm({ plans }: { plans: PlanCardData[] }) {
  const [selectedPlan, setSelectedPlan] = useState<Plan>(
    plans.find((p) => p.plan === 'silver') ? 'silver' : 'free',
  );

  const [state, formAction] = useFormState<SignupActionResult | null, FormData>(
    signupMasterAction,
    null,
  );

  const fieldErr = state?.fieldErrors ?? {};

  return (
    <div className="max-w-5xl mx-auto">
      {/* Tabela de planos */}
      <section className="mb-12">
        <h2 className="font-display text-2xl text-ink mb-2 text-center">
          Escolha o plano
        </h2>
        <p className="font-sans text-sm text-ink-muted text-center mb-6">
          Você pode mudar de plano a qualquer momento depois.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {plans.map((p) => (
            <PlanCard
              key={p.plan}
              data={p}
              selected={selectedPlan === p.plan}
              onSelect={() => setSelectedPlan(p.plan)}
            />
          ))}
        </div>
      </section>

      {/* Form do master */}
      <form action={formAction}>
        <input type="hidden" name="plan" value={selectedPlan} />

        <Card className="max-w-md mx-auto">
          <CardHeader>
            <CardTitle>Seus dados</CardTitle>
            <CardDescription>
              Você será o administrador da conta da sua construtora.
            </CardDescription>
          </CardHeader>

          <div className="space-y-4">
            <FieldText
              id="fullName"
              label="Nome completo"
              hint="Como aparece no seu RG/CNH."
              error={fieldErr.fullName}
              autoComplete="name"
            />

            <FieldText
              id="companyName"
              label="Nome da construtora"
              hint="Como aparece no seu CNPJ."
              error={fieldErr.companyName}
              autoComplete="organization"
            />

            <FieldText
              id="email"
              label="E-mail"
              type="email"
              placeholder="voce@empresa.com.br"
              hint="Você vai usar para entrar e receber convites."
              error={fieldErr.email}
              autoComplete="email"
            />

            <FieldText
              id="password"
              label="Senha"
              type="password"
              hint="Mínimo 8 caracteres. Use algo que você lembre."
              error={fieldErr.password}
              autoComplete="new-password"
              minLength={8}
            />

            {state?.error && (
              <FormError className="text-center">{state.error}</FormError>
            )}

            <SubmitButton />

            <p className="font-sans text-xs text-ink-muted text-center mt-4">
              Já tem conta?{' '}
              <Link href="/login" className="text-primary underline underline-offset-2">
                Entrar
              </Link>
            </p>
          </div>
        </Card>
      </form>
    </div>
  );
}

function FieldText({
  id,
  label,
  hint,
  error,
  type = 'text',
  ...rest
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  minLength?: number;
}) {
  const hintId = `${id}-hint`;
  const errId = `${id}-err`;
  const describedBy = error ? errId : hint ? hintId : undefined;

  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        name={id}
        type={type}
        required
        error={!!error}
        aria-describedby={describedBy}
        data-testid={`signup-${id}`}
        {...rest}
      />
      {hint && !error && (
        <p id={hintId} className="font-sans text-xs text-ink-muted mt-1.5">
          {hint}
        </p>
      )}
      <FormError id={errId}>{error}</FormError>
    </div>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      size="lg"
      className="w-full"
      loading={pending}
      data-testid="signup-submit"
    >
      {pending ? 'Criando conta…' : 'Criar conta'}
    </Button>
  );
}
