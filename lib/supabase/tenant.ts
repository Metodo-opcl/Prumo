import 'server-only';

import { createClient } from './server';

/**
 * Retorna o cliente Supabase server-side + dados do tenant atual.
 *
 * Lança se o usuário não está autenticado ou não tem vínculo ativo.
 * Use em server actions/components do shell autenticado (já protegido
 * pelo middleware + app/(app)/layout.tsx — então erro aqui é defesa).
 */
export async function requireTenant() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('UNAUTHENTICATED');

  const { data: member } = await supabase
    .from('tenant_members')
    .select('tenant_id, role')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .maybeSingle();

  if (!member?.tenant_id) throw new Error('NO_ACTIVE_TENANT');

  return {
    supabase,
    user,
    tenantId: member.tenant_id,
    role: member.role,
  };
}
