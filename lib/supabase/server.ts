import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

import { env } from '@/lib/env';
import type { Database } from '@/lib/types/database';

/**
 * Cliente Supabase para Server Components, Route Handlers e Server Actions.
 *
 * Usa cookies da request para herdar a sessão do usuário. RLS é aplicada
 * normalmente. Em middleware, prefira o helper específico (a criar no
 * Sub-bloco 1.2).
 */
export function createClient() {
  const cookieStore = cookies();
  return createServerClient<Database>(
    env.public.supabaseUrl(),
    env.public.supabaseAnonKey(),
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Chamado de um Server Component (não pode setar cookies).
            // O middleware é quem persiste tokens renovados.
          }
        },
      },
    },
  );
}
