import { NextResponse, type NextRequest } from 'next/server';

import { updateSession } from '@/lib/supabase/middleware';

const PROTECTED_PREFIXES = ['/atividades', '/configuracoes'];
const AUTH_PREFIXES = ['/login', '/signup'];

function startsWithPrefix(pathname: string, prefixes: string[]) {
  return prefixes.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
}

export async function middleware(request: NextRequest) {
  const { response, user } = await updateSession(request);
  const { pathname } = request.nextUrl;

  // Rota protegida sem sessão → /login?next=...
  if (!user && startsWithPrefix(pathname, PROTECTED_PREFIXES)) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.search = '';
    url.searchParams.set('next', pathname);
    return NextResponse.redirect(url);
  }

  // Autenticado tentando ver /login ou /signup → /atividades
  if (user && startsWithPrefix(pathname, AUTH_PREFIXES)) {
    const url = request.nextUrl.clone();
    url.pathname = '/atividades';
    url.search = '';
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  // Roda somente nas rotas que dependem de sessão (proteger /atividades e
  // /configuracoes; redirecionar autenticados em /login e /signup). Rotas
  // públicas (/, /styleguide, /auth/check-email) ficam fora — assim a app
  // renderiza mesmo sem .env.local em fluxos de demo do design system.
  matcher: [
    '/atividades',
    '/atividades/:path*',
    '/configuracoes',
    '/configuracoes/:path*',
    '/login',
    '/signup',
    '/signup/:path*',
  ],
};
