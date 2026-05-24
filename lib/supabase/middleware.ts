import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

import { env } from '@/lib/env';
import type { Database } from '@/lib/types/database';

/**
 * Refresh de sessão Supabase via cookies, no edge runtime do Next.js.
 *
 * Retorna a resposta com os cookies de sessão atualizados E o user atual
 * (ou null). O middleware da raiz usa o user para decidir redirects.
 *
 * Importante: o objeto `request` é mutado quando a sessão é renovada,
 * e a `response` é recriada a cada conjunto de cookies — esse é o
 * pattern oficial documentado por @supabase/ssr.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    env.public.supabaseUrl(),
    env.public.supabaseAnonKey(),
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options as CookieOptions),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { response, user };
}
