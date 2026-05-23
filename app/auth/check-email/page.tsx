import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export const metadata = {
  title: 'Confirme seu e-mail — Prumo',
};

export default function CheckEmailPage({
  searchParams,
}: {
  searchParams: { email?: string; plan?: string };
}) {
  const email = searchParams.email ?? '';
  const plan = (searchParams.plan ?? 'free') as 'free' | 'starter' | 'silver' | 'gold';
  const isPaid = plan !== 'free';

  return (
    <main className="min-h-screen px-6 py-16 flex items-start">
      <Card className="max-w-md mx-auto w-full">
        <CardHeader>
          <CardTitle>Confirme seu e-mail</CardTitle>
          <CardDescription>
            Enviamos um link de confirmação para{' '}
            <span className="font-mono text-ink">{email || 'seu e-mail'}</span>.
            Abra o e-mail e clique no link para ativar sua conta.
          </CardDescription>
        </CardHeader>

        <div className="space-y-4 font-sans text-sm text-ink-secondary">
          <p>
            Se não recebeu em alguns minutos, confira a caixa de spam.
            O link expira em 24 horas.
          </p>

          {isPaid && (
            <div className="rounded border border-strong bg-surface p-4">
              <p className="font-sans text-sm text-ink">
                <span className="font-mono text-xs uppercase tracking-wider text-accent">
                  Plano {plan}
                </span>
                <br />
                Após confirmar o e-mail e fazer login, você será orientado
                a finalizar o pagamento. Até lá, sua conta fica em modo
                <span className="font-medium"> aguardando ativação</span>.
              </p>
            </div>
          )}

          <form
            action="/auth/check-email/resend"
            method="POST"
            className="flex flex-col gap-3 pt-2"
          >
            <input type="hidden" name="email" value={email} />
            <Button
              type="submit"
              variant="secondary"
              size="md"
              className="w-full"
              data-testid="resend-confirmation"
            >
              Reenviar e-mail de confirmação
            </Button>
          </form>

          <p className="text-center text-xs text-ink-muted pt-2">
            <Link href="/login" className="text-primary underline underline-offset-2">
              Já confirmei — fazer login
            </Link>
          </p>
        </div>
      </Card>
    </main>
  );
}
