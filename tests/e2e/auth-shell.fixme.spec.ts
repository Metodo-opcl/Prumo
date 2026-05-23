import { test } from './fixtures/test.fixture';

/**
 * Bloco 2 — auth + shell autenticado.
 *
 * Pré-requisitos para converter os fixmes em testes reais:
 *   1. .env.local com NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY
 *      / SUPABASE_SERVICE_ROLE_KEY preenchidos.
 *   2. Migrations 0001..0007 aplicadas + Custom Access Token Hook habilitado
 *      no dashboard (ver supabase/README.md §4).
 *   3. `npm run dev:seed-test-user` (cria teste@prumo.dev / Prumo2026!).
 *   4. NODE_ENV=development para o botão "[dev] Entrar como usuário de teste"
 *      aparecer.
 *
 * Cobertura: AC-0.1 .. AC-0.7 do bloco-2-feature-test-plan.md.
 *
 * Como converter um fixme em teste real:
 *   1. Trocar `test.fixme(` por `test(`.
 *   2. Implementar passos no corpo (page.goto, page.getByTestId, expect…).
 *   3. Rodar `npm run test:e2e` e colar o resumo no PR.
 */

test.describe('auth + shell', () => {
  test.fixme(
    'AC-0.1: rota protegida sem sessão redireciona para /login?next=/atividades',
    async () => {},
  );
  test.fixme(
    'AC-0.2: usuário autenticado tentando ver /login é mandado para /atividades',
    async () => {},
  );
  test.fixme(
    'AC-0.3: login com credenciais válidas redireciona para `next` (interno) ou /atividades',
    async () => {},
  );
  test.fixme(
    'AC-0.4: senha errada exibe "E-mail ou senha incorretos" sem vazar se o usuário existe',
    async () => {},
  );
  test.fixme(
    'AC-0.5: clique em Sair encerra a sessão e leva para /login',
    async () => {},
  );
  test.fixme(
    'AC-0.6: em NODE_ENV=development, "[dev] Entrar como usuário de teste" preenche e submete',
    async () => {},
  );
  test.fixme(
    'AC-0.7: rodar `npm run dev:seed-test-user` 2× mantém user ativo, admin, com senha conhecida',
    async () => {},
  );

  test.describe('shell autenticado', () => {
    test.fixme(
      'sidebar mostra "Atividades" e "Configurações" e leva às rotas corretas',
      async () => {},
    );
    test.fixme(
      'topbar mostra nome do tenant + plano + e-mail do usuário',
      async () => {},
    );
    test.fixme(
      'open-redirect: ?next=//evil.com cai no fallback /atividades',
      async () => {},
    );
  });
});
