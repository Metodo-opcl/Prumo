import { test } from './fixtures/test.fixture';

/**
 * Bloco 2 — /configuracoes (fases, categorias, unidades).
 *
 * Pré-requisitos: idem auth-shell.fixme.spec.ts.
 *
 * Cobertura: AC-1.1 / AC-1.2 / AC-1.3 / AC-6.1 / AC-6.2 / AC-6.3 / AC-6.4
 * do bloco-2-feature-test-plan.md.
 */

test.describe('/configuracoes (index)', () => {
  test.fixme(
    'mostra 3 cards (Fases / Categorias / Unidades) com contagens vivas',
    async () => {},
  );
  test.fixme(
    'AC-1.2: tenant recém-criado tem 5 fases + 16 categorias + 13 unidades (seed_tenant_defaults)',
    async () => {},
  );
});

test.describe('/configuracoes/fases', () => {
  test.fixme(
    'AC-6.1: criar nova fase via form aparece na tabela imediatamente (revalidatePath)',
    async () => {},
  );
  test.fixme(
    'renomear fase via edit inline persiste após reload',
    async () => {},
  );
  test.fixme(
    'AC-6.2: botões ↑/↓ trocam order_index com o vizinho e a ordem persiste',
    async () => {},
  );
  test.fixme(
    'AC-6.4: inativar fase NÃO inativa atividades vinculadas',
    async () => {},
  );
  test.fixme(
    'AC-6.3: modal de delete avisa quando há N atividades vinculadas',
    async () => {},
  );
  test.fixme(
    'color picker grava cor; badge da fase na tabela de atividades usa a cor',
    async () => {},
  );
});

test.describe('/configuracoes/categorias', () => {
  test.fixme(
    'AC-6.1: criar / renomear / inativar categoria',
    async () => {},
  );
  test.fixme(
    'delete bloqueado quando há atividades vinculadas (FK restrict + UI desabilitada)',
    async () => {},
  );
});

test.describe('/configuracoes/unidades', () => {
  test.fixme(
    'AC-1.2: lista mostra 13 padrão com badge "padrão" no topo + custom abaixo',
    async () => {},
  );
  test.fixme(
    'AC-1.3: botão Excluir em unidade is_system fica desabilitado com title explicativo',
    async () => {},
  );
  test.fixme(
    'criar unidade custom funciona; abreviação duplicada (case-insensitive) rejeita',
    async () => {},
  );
  test.fixme(
    'delete bloqueado em unidade custom em uso por atividade',
    async () => {},
  );
  test.fixme(
    'AC-1.1: tenants distintos não veem unidades uns dos outros (RLS, smoke manual com 2 sessões)',
    async () => {},
  );
});
