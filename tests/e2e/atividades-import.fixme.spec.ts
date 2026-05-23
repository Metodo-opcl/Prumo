import { test } from './fixtures/test.fixture';

/**
 * Bloco 2 — importação CSV de atividades.
 *
 * Pré-requisitos: idem.
 * Cobertura: AC-9.1 .. AC-9.4.
 *
 * Para os testes que precisam de arquivo CSV: usar a fixture
 * `page.setInputFiles(testId('csv-input'), { name, mimeType, buffer })`
 * com Buffer.from('codigo,nome,…\n…').
 */

test.describe('importar CSV — upload e preview', () => {
  test.fixme(
    'AC-9.1: aceita CSV com cabeçalho completo (codigo,nome,descricao,unidade,categoria,fases,indice_produtividade,alertas_dias)',
    async () => {},
  );
  test.fixme(
    'cabeçalho obrigatório faltando exibe mensagem clara',
    async () => {},
  );
  test.fixme(
    'AC-9.2: preview separa linhas em 3 abas (Criadas / Com erro / Atualizadas)',
    async () => {},
  );
  test.fixme(
    'AC-9.3: categorias/fases inexistentes aparecem com Badge "nova" no preview',
    async () => {},
  );
  test.fixme(
    'AC-9.3: linha com unidade inexistente vira erro com mensagem "Unidade ... não encontrada"',
    async () => {},
  );
  test.fixme(
    'separador ; é autodetectado em CSV padrão BR',
    async () => {},
  );
  test.fixme(
    'campo com vírgula e aspas duplas é preservado (RFC 4180)',
    async () => {},
  );
});

test.describe('importar CSV — confirmação', () => {
  test.fixme(
    'AC-9.4: botão "Baixar template" baixa /atividades-import-template.csv',
    async () => {},
  );
  test.fixme(
    'AC-9.4: aba de erros tem botão "Baixar relatório" que gera CSV com BOM UTF-8',
    async () => {},
  );
  test.fixme(
    'Confirmar com N novas + M existentes resulta em created=N updated=M failed=0',
    async () => {},
  );
  test.fixme(
    'Categorias/fases marcadas como "nova" são realmente criadas após confirmar',
    async () => {},
  );
  test.fixme(
    'Reimport do mesmo arquivo (códigos já existem) faz update, não duplica',
    async () => {},
  );
});
