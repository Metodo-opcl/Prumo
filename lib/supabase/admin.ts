import 'server-only';

import { createClient as createSupabaseClient } from '@supabase/supabase-js';

import { env } from '@/lib/env';
import type { Database } from '@/lib/types/database';

/**
 * Cliente Supabase com SERVICE ROLE — bypassa RLS.
 *
 * Use APENAS em fluxos server-side privilegiados:
 *  - Signup do master (criar tenant + tenant_member antes do JWT existir)
 *  - Webhook Hotmart (mudança de plano sem usuário autenticado)
 *  - Jobs administrativos
 *
 * `import 'server-only'` faz o bundler abortar se este arquivo for
 * importado por um Client Component — barreira de segurança contra
 * vazamento da chave service_role.
 */
export function createAdminClient() {
  return createSupabaseClient<Database>(
    env.public.supabaseUrl(),
    env.server.supabaseServiceRoleKey(),
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    },
  );
}
