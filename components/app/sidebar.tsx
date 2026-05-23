import Link from 'next/link';

import { SignOutButton } from './sign-out-button';

const navItems = [
  { href: '/atividades', label: 'Atividades' },
  { href: '/configuracoes', label: 'Configurações' },
];

export function Sidebar() {
  return (
    <aside className="w-60 shrink-0 bg-surface-sidebar text-ink-on-dark flex flex-col">
      <div className="px-6 py-6">
        <Link
          href="/atividades"
          className="font-display text-2xl block leading-none"
        >
          Prumo
        </Link>
        <p className="font-mono text-[10px] text-ink-on-dark/60 mt-1 uppercase tracking-wider">
          gestão de obras
        </p>
      </div>

      <nav className="flex-1 px-3 space-y-1">
        {navItems.map((it) => (
          <Link
            key={it.href}
            href={it.href}
            data-testid={`nav-${it.href.replace('/', '')}`}
            className="block px-3 py-2 rounded font-sans text-sm hover:bg-primary-hover transition-colors"
          >
            {it.label}
          </Link>
        ))}
      </nav>

      <div className="px-3 py-4 border-t border-primary-hover">
        <SignOutButton />
      </div>
    </aside>
  );
}
