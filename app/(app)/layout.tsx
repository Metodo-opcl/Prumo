import { redirect } from 'next/navigation';

import { Sidebar } from '@/components/app/sidebar';
import { Topbar } from '@/components/app/topbar';
import { createClient } from '@/lib/supabase/server';

/**
 * Layout do shell autenticado.
 *
 * Cobre as rotas /atividades e /configuracoes (Bloco 2) e servirá para
 * todos os blocos seguintes (Obras, Cronograma, etc.). O middleware da
 * raiz já redireciona quem não tem sessão; o redirect aqui é segurança
 * em camada (caso o matcher do middleware mude).
 */
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // Busca o tenant via vínculo ativo. RLS filtra por current_tenant_id()
  // (claim no JWT injetada pelo custom_access_token_hook). O hook é o
  // que garante 1 vínculo ativo por user.
  const { data: member } = await supabase
    .from('tenant_members')
    .select('tenants ( name, plan )')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .maybeSingle();

  const tenant = (member?.tenants ?? null) as
    | { name: string; plan: string }
    | null;

  return (
    <div className="min-h-screen flex bg-surface">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar
          tenantName={tenant?.name ?? 'Conta'}
          plan={tenant?.plan ?? 'free'}
          email={user.email ?? ''}
        />
        <main className="flex-1 p-8 overflow-auto">{children}</main>
      </div>
    </div>
  );
}
