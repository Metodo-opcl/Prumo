import { createBrowserClient } from '@supabase/ssr';

import { env } from '@/lib/env';
import type { Database } from '@/lib/types/database';

/**
 * Cliente Supabase para uso em Client Components / browser.
 *
 * Usa anon key + cookies. Sessão é gerenciada automaticamente; o JWT
 * vem com `tenant_id` injetado pelo custom_access_token_hook.
 *
 * Em Server Components / Route Handlers, prefira `lib/supabase/server.ts`.
 */
export function createClient() {
  return createBrowserClient<Database>(
    env.public.supabaseUrl(),
    env.public.supabaseAnonKey(),
  );
}
