'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useRef } from 'react';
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

import { loginAction, type LoginActionResult } from './actions';

// Credenciais do usuário de teste (dev/QA). Sincronizadas com
// scripts/dev/seed-test-user.mjs. NÃO usar em produção.
const TEST_USER = {
  email: 'teste@prumo.dev',
  password: 'Prumo2026!',
};

export function LoginForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get('next') ?? '';

  const [state, formAction] = useFormState<LoginActionResult | null, FormData>(
    loginAction,
    null,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const isDev = process.env.NODE_ENV === 'development';
  const fieldErr = state?.fieldErrors ?? {};

  function fillAndSubmitTestUser() {
    const form = formRef.current;
    if (!form) return;
    const email = form.elements.namedItem('email') as HTMLInputElement | null;
    const password = form.elements.namedItem(
      'password',
    ) as HTMLInputElement | null;
    if (!email || !password) return;
    email.value = TEST_USER.email;
    password.value = TEST_USER.password;
    form.requestSubmit();
  }

  return (
    <form ref={formRef} action={formAction}>
      <input type="hidden" name="next" value={next} />
      <Card>
        <CardHeader>
          <CardTitle>Entrar</CardTitle>
          <CardDescription>Acesse com seu e-mail e senha.</CardDescription>
        </CardHeader>

        <div className="space-y-4">
          <div>
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              name="email"
              type="email"
              required
              error={!!fieldErr.email}
              aria-describedby={fieldErr.email ? 'email-err' : undefined}
              autoComplete="email"
              data-testid="login-email"
            />
            <FormError id="email-err">{fieldErr.email}</FormError>
          </div>

          <div>
            <Label htmlFor="password">Senha</Label>
            <Input
              id="password"
              name="password"
              type="password"
              required
              error={!!fieldErr.password}
              aria-describedby={fieldErr.password ? 'password-err' : undefined}
              autoComplete="current-password"
              data-testid="login-password"
            />
            <FormError id="password-err">{fieldErr.password}</FormError>
          </div>

          {state?.error && (
            <FormError className="text-center">{state.error}</FormError>
          )}

          <SubmitButton />

          {isDev && (
            <button
              type="button"
              onClick={fillAndSubmitTestUser}
              className="block w-full text-center font-mono text-xs text-ink-muted hover:text-primary border border-dashed border-strong rounded py-2 transition-colors"
              data-testid="login-test-user"
            >
              [dev] Entrar como usuário de teste
            </button>
          )}

          <p className="font-sans text-xs text-ink-muted text-center pt-2">
            Não tem conta?{' '}
            <Link
              href="/signup"
              className="text-primary underline underline-offset-2"
            >
              Criar conta
            </Link>
          </p>
        </div>
      </Card>
    </form>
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
      data-testid="login-submit"
    >
      {pending ? 'Entrando…' : 'Entrar'}
    </Button>
  );
}
