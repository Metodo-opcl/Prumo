'use client';

import Link from 'next/link';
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

import { signupMasterAction, type SignupActionResult } from './actions';

export function SignupForm() {
  const [state, formAction] = useFormState<SignupActionResult | null, FormData>(
    signupMasterAction,
    null,
  );

  const fieldErr = state?.fieldErrors ?? {};

  return (
    <form action={formAction}>
      <Card className="max-w-md mx-auto">
        <CardHeader>
          <CardTitle>Seus dados</CardTitle>
          <CardDescription>
            Você será o administrador da conta. Pode convidar sua equipe
            depois.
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
            hint="Mínimo 8 caracteres."
            error={fieldErr.password}
            autoComplete="new-password"
            minLength={8}
          />

          {state?.error && (
            <FormError className="text-center">{state.error}</FormError>
          )}

          <SubmitButton />

          <p className="font-sans text-xs text-ink-muted text-center pt-2">
            Já tem conta?{' '}
            <Link
              href="/login"
              className="text-primary underline underline-offset-2"
            >
              Entrar
            </Link>
          </p>

          <p className="font-sans text-[11px] text-ink-muted text-center leading-relaxed">
            Sua conta começa no plano <span className="font-medium">Free</span>.
            Você só vê opções de upgrade quando precisar de mais obras ou
            membros — sem cobrança automática.
          </p>
        </div>
      </Card>
    </form>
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
