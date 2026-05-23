'use client';

import { useTransition } from 'react';

import { signOutAction } from '@/app/(app)/actions';

export function SignOutButton() {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => startTransition(() => signOutAction())}
      className="block w-full px-3 py-2 rounded text-left font-sans text-sm text-ink-on-dark/80 hover:text-ink-on-dark hover:bg-primary-hover transition-colors disabled:opacity-50"
      data-testid="sign-out"
    >
      {pending ? 'Saindo…' : 'Sair'}
    </button>
  );
}
