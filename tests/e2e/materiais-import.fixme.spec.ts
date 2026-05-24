import path from 'path';

import { expect, test } from './fixtures/test.fixture';

/**
 * Bloco 3 — Importação de materiais via CSV (/materiais → modal Importar CSV)
 *
 * Pré-requisitos: idem materiais.fixme.spec.ts
 * Cobertura: AC-8.1..AC-8.7 do bloco-3-feature-test-plan.md
 *
 * Fixtures de CSV: criar arquivos temporários em helpers locais ou usar
 * Buffer/Blob via page.setInputFiles().
 */

/** Gera conteúdo CSV como Buffer para usar em setInputFiles. */
function csvBuffer(content: string): Buffer {
  return Buffer.from(content, 'utf-8');
}

const VALID_CSV = csvBuffer(
  'codigo,descricao,descricao_detalhada,grupo,unidade,custo_unitario,ativo\n' +
  'IMP-001,CIMENTO CP5 - 50KG,,Material,sc,89.00,sim\n' +
  'IMP-002,AREIA GROSSA M3,,Material,m³,,sim\n',
);

const INVALID_UNIT_CSV = csvBuffer(
  'codigo,descricao,descricao_detalhada,grupo,unidade,custo_unitario,ativo\n' +
  'IMP-003,TINTA ACRÍLICA,,Material,INVALIDA,42.00,sim\n',
);

const MIXED_CSV = csvBuffer(
  'codigo,descricao,descricao_detalhada,grupo,unidade,custo_unitario,ativo\n' +
  'IMP-001,CIMENTO CP5 - 50KG ATUALIZADO,,Material,sc,95.00,sim\n' +  // update (código já existe)
  'IMP-004,BLOCO CERAMICO,,Material,un,1.50,sim\n' +                   // create
  'IMP-005,INVALIDO,,Material,XPTO,,sim\n',                            // error
);

async function openImportModal(page: import('@playwright/test').Page) {
  await page.goto('/materiais');
  await page.getByTestId('import-materials-button').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByText('Importar materiais via CSV')).toBeVisible();
}

test.describe('Modal de importação — upload e validação', () => {
  test.fixme('AC-8.1: abre modal ao clicar "Importar CSV"', async ({ page }) => {
    await openImportModal(page);
  });

  test.fixme('AC-8.1: cabeçalho inválido exibe mensagem de erro de parsing', async ({ page }) => {
    await openImportModal(page);
    const badCsv = csvBuffer('errado,colunas\nfoo,bar\n');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'bad.csv',
      mimeType: 'text/csv',
      buffer: badCsv,
    });
    await expect(page.getByText('Cabeçalho inválido')).toBeVisible();
  });

  test.fixme('AC-8.2: CSV válido exibe preview em 3 abas (Serão criados / atualizados / erro)', async ({ page }) => {
    await openImportModal(page);
    await page.locator('input[type="file"]').setInputFiles({
      name: 'import.csv',
      mimeType: 'text/csv',
      buffer: MIXED_CSV,
    });
    // 3 abas devem aparecer
    await expect(page.getByRole('tab', { name: /Serão criados/ })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Serão atualizados/ })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Com erro/ })).toBeVisible();
  });

  test.fixme('AC-8.2: contagem das abas bate com o CSV (1 create, 1 update, 1 erro)', async ({ page }) => {
    await openImportModal(page);
    await page.locator('input[type="file"]').setInputFiles({
      name: 'mixed.csv',
      mimeType: 'text/csv',
      buffer: MIXED_CSV,
    });
    await expect(page.getByRole('tab', { name: 'Serão criados (1)' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Serão atualizados (1)' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Com erro (1)' })).toBeVisible();
  });

  test.fixme('AC-8.3: unidade inválida vai para aba "Com erro" com mensagem clara', async ({ page }) => {
    await openImportModal(page);
    await page.locator('input[type="file"]').setInputFiles({
      name: 'invalid.csv',
      mimeType: 'text/csv',
      buffer: INVALID_UNIT_CSV,
    });
    await page.getByRole('tab', { name: /Com erro/ }).click();
    await expect(page.locator('table')).toContainText('não encontrada');
  });

  test.fixme('AC-8.4: código duplicado vai para aba "Serão atualizados"', async ({ page }) => {
    // IMP-001 já foi criado em teste anterior
    await openImportModal(page);
    await page.locator('input[type="file"]').setInputFiles({
      name: 'update.csv',
      mimeType: 'text/csv',
      buffer: MIXED_CSV,
    });
    await expect(page.getByRole('tab', { name: /Serão atualizados \([1-9]/ })).toBeVisible();
  });

  test.fixme('AC-8.5: desmarcar linha individual remove da contagem do botão Importar', async ({ page }) => {
    await openImportModal(page);
    await page.locator('input[type="file"]').setInputFiles({
      name: 'import.csv',
      mimeType: 'text/csv',
      buffer: VALID_CSV,
    });
    const confirmBtn = page.getByTestId('import-confirm-button');
    const initialText = await confirmBtn.textContent();
    // Desmarca o primeiro checkbox
    await page.locator('table tbody tr input[type="checkbox"]').first().uncheck();
    const newText = await confirmBtn.textContent();
    // Contagem deve diminuir
    expect(newText).not.toEqual(initialText);
  });

  test.fixme('AC-8.6: botão "Baixar template" gera download sem erros', async ({ page }) => {
    await openImportModal(page);
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Baixar template' }).click(),
    ]);
    expect(download.suggestedFilename()).toContain('template');
  });
});

test.describe('Modal de importação — confirmação e resultado', () => {
  test.fixme('AC-8.2 + 8.3: importar CSV válido cria materiais e exibe resumo', async ({ page }) => {
    await openImportModal(page);
    await page.locator('input[type="file"]').setInputFiles({
      name: 'import.csv',
      mimeType: 'text/csv',
      buffer: VALID_CSV,
    });
    await page.getByTestId('import-confirm-button').click();

    // Modal avança para "done"
    await expect(page.getByTestId('import-done-button')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/criado/)).toBeVisible();
  });

  test.fixme('AC-8.6: após importação com erros, botão "Baixar relatório de erros" está disponível', async ({ page }) => {
    await openImportModal(page);
    await page.locator('input[type="file"]').setInputFiles({
      name: 'mixed.csv',
      mimeType: 'text/csv',
      buffer: MIXED_CSV,
    });
    await page.getByTestId('import-confirm-button').click();
    await expect(page.getByTestId('import-done-button')).toBeVisible({ timeout: 15_000 });

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /Baixar relatório/ }).click(),
    ]);
    expect(download.suggestedFilename()).toContain('erros');
  });

  test.fixme('AC-8.7: importação por membro não-admin (não requer role admin)', async ({ page }) => {
    // Este teste exigiria autenticar como usuário não-admin.
    // A RLS usa materials_member_write (any authenticated member do tenant).
    // Verificação: importar CSV com usuário membro comum → sucesso.
    await page.goto('/materiais');
    await expect(page.getByTestId('import-materials-button')).toBeVisible();
    await expect(page.getByTestId('import-materials-button')).not.toBeDisabled();
  });

  test.fixme('A4: arquivo CSV vazio exibe "Nenhuma linha de dados encontrada"', async ({ page }) => {
    await openImportModal(page);
    const emptyCsv = csvBuffer('codigo,descricao,descricao_detalhada,grupo,unidade,custo_unitario,ativo\n');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'empty.csv',
      mimeType: 'text/csv',
      buffer: emptyCsv,
    });
    await expect(page.getByText('Nenhuma linha de dados')).toBeVisible();
  });
});

// Remove unused import warning
void path;
