import { test } from './fixtures/test.fixture';

/**
 * Âncoras dos fluxos críticos.
 *
 * Todos os testes deste arquivo estão marcados com `test.fixme(...)`.
 * Isso documenta o que DEVE ter cobertura E2E quando o código de
 * aplicação existir. O Playwright reporta cada `fixme` como
 * "expected to fail / skipped" — não quebra o build.
 *
 * Quando a feature correspondente for implementada:
 *  1. Mova o teste para o arquivo apropriado em `tests/e2e/<area>.spec.ts`.
 *  2. Substitua `test.fixme(...)` por `test(...)`.
 *  3. Escreva os passos e asserts reais.
 *  4. Atualize `TESTING_WORKFLOW.md` (Cobertura por fluxo) se necessário.
 *
 * Referência: TESTING_WORKFLOW.md  +  docs/testing/feature-test-plan.template.md
 *
 * --------------------------------------------------------------------------
 * Bloco 2 — cobertura específica está em arquivos dedicados (também fixmes
 * por ora; conversão exige .env.local + Supabase configurado):
 *   - tests/e2e/auth-shell.fixme.spec.ts
 *   - tests/e2e/configuracoes.fixme.spec.ts
 *   - tests/e2e/atividades.fixme.spec.ts
 *   - tests/e2e/atividades-import.fixme.spec.ts
 *
 * Os fixmes ABAIXO são âncoras agnósticas que continuam valendo para os
 * próximos blocos (Obras, Cronograma, Pacote de Serviço, etc.).
 * --------------------------------------------------------------------------
 */

test.describe('autenticação', () => {
  test.fixme('login com credenciais válidas leva ao destino correto', async () => {});
  test.fixme('login com senha errada mostra erro claro e não vaza dados', async () => {});
  test.fixme('logout encerra sessão e redireciona para tela de login', async () => {});
  test.fixme('sessão expirada redireciona para login com mensagem', async () => {});
});

test.describe('navegação', () => {
  test.fixme('rota principal carrega após login com itens esperados', async () => {});
  test.fixme('voltar/avançar do browser não quebra estado da app', async () => {});
  test.fixme('link inválido leva a página 404 com ação de voltar', async () => {});
});

test.describe('CRUD da entidade principal', () => {
  test.fixme('cria registro com dados válidos e aparece na listagem', async () => {});
  test.fixme('edita registro existente e mudança persiste após reload', async () => {});
  test.fixme('exclui (ou arquiva) registro e some da listagem', async () => {});
  test.fixme('cancela edição sem salvar não muda o registro', async () => {});
});

test.describe('busca e filtro', () => {
  test.fixme('filtra listagem por termo e resultados batem', async () => {});
  test.fixme('paginação navega entre páginas mantendo o filtro', async () => {});
  test.fixme('limpar filtros volta ao estado padrão', async () => {});
});

test.describe('formulários', () => {
  test.fixme('validação inline em campos obrigatórios', async () => {});
  test.fixme('mensagem de erro vinculada ao campo (aria-describedby)', async () => {});
  test.fixme('submit duplo (double-click) não cria registro duplicado', async () => {});
});

test.describe('estados da UI', () => {
  test.fixme('estado vazio com mensagem útil e CTA', async () => {});
  test.fixme('estado de loading visível em operação >1s', async () => {});
  test.fixme('erro de rede mostra mensagem acionável e botão retry', async () => {});
  test.fixme('sucesso confirma a ação com feedback claro', async () => {});
});

test.describe('permissões', () => {
  test.fixme('usuário sem permissão recebe 403/bloqueio claro', async () => {});
  test.fixme('admin acessa rota restrita; usuário comum não', async () => {});
});

test.describe('acessibilidade básica', () => {
  test.fixme('navegação por teclado: Tab percorre controles na ordem correta', async () => {});
  test.fixme('foco visível em todos os controles interativos', async () => {});
});
