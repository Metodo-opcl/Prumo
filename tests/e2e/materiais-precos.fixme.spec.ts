import { expect, test } from './fixtures/test.fixture';

/**
 * Bloco 3 — Atualização de preços em lote (/materiais → modal Atualizar preços)
 *
 * Pré-requisitos: idem materiais.fixme.spec.ts
 * Cobertura: AC-9.1..AC-9.4 do bloco-3-feature-test-plan.md
 */

function csvBuffer(content: string): Buffer {
  return Buffer.from(content, 'utf-8');
}

async function openPriceModal(page: import('@playwright/test').Page) {
  await page.goto('/materiais');
  await page.getByTestId('price-update-button').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByText('Atualizar preços em lote')).toBeVisible();
}

test.describe('Modal de atualização de preços — upload', () => {
  test.fixme('AC-9.1: abre modal ao clicar "Atualizar preços"', async ({ page }) => {
    await openPriceModal(page);
  });

  test.fixme('AC-9.1: botão "Baixar template" gera download com colunas codigo,custo_unitario', async ({ page }) => {
    await openPriceModal(page);
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Baixar template' }).click(),
    ]);
    expect(download.suggestedFilename()).toContain('template-precos');
  });

  test.fixme('AC-9.3: código não encontrado vai para aba "Não encontrados / erros"', async ({ page }) => {
    await openPriceModal(page);
    const csv = csvBuffer('codigo,custo_unitario\nCODIGO-QUE-NAO-EXISTE,99.00\n');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'prices.csv',
      mimeType: 'text/csv',
      buffer: csv,
    });
    await expect(page.getByRole('tab', { name: /Não encontrados/ })).toBeVisible();
    await page.getByRole('tab', { name: /Não encontrados/ }).click();
    await expect(page.locator('table')).toContainText('CODIGO-QUE-NAO-EXISTE');
    await expect(page.locator('table')).toContainText('não encontrado');
  });

  test.fixme('custo negativo vai para aba de erros com mensagem clara', async ({ page }) => {
    await openPriceModal(page);
    const csv = csvBuffer('codigo,custo_unitario\nIMP-001,-10.00\n');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'prices.csv',
      mimeType: 'text/csv',
      buffer: csv,
    });
    await page.getByRole('tab', { name: /Não encontrados/ }).click();
    await expect(page.locator('table')).toContainText('negativo');
  });

  test.fixme('AC-9.2: preview "Serão atualizados" exibe preço atual e novo preço', async ({ page }) => {
    await openPriceModal(page);
    // Supondo que IMP-001 existe com algum preço
    const csv = csvBuffer('codigo,custo_unitario\nIMP-001,150.00\n');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'prices.csv',
      mimeType: 'text/csv',
      buffer: csv,
    });
    // Aba "Serão atualizados" com 1 item
    await expect(page.getByRole('tab', { name: 'Serão atualizados (1)' })).toBeVisible();
    // Tabela mostra preço atual e novo
    const updateTab = page.getByRole('tabpanel');
    await expect(updateTab.locator('table')).toContainText('IMP-001');
    await expect(updateTab.locator('table')).toContainText('150,00');
  });

  test.fixme('desmarcar linha remove da contagem do botão "Atualizar"', async ({ page }) => {
    await openPriceModal(page);
    const csv = csvBuffer('codigo,custo_unitario\nIMP-001,150.00\nIMP-002,25.00\n');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'prices.csv',
      mimeType: 'text/csv',
      buffer: csv,
    });
    const confirmBtn = page.getByTestId('price-update-confirm-button');
    await expect(confirmBtn).toContainText('2');
    // Desmarca primeiro
    await page.locator('table tbody tr input[type="checkbox"]').first().uncheck();
    await expect(confirmBtn).toContainText('1');
  });
});

test.describe('Modal de atualização de preços — confirmação', () => {
  test.fixme('AC-9.2: confirmar atualiza unit_cost na tabela /materiais', async ({ page }) => {
    await openPriceModal(page);
    const csv = csvBuffer('codigo,custo_unitario\nIMP-001,999.99\n');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'prices.csv',
      mimeType: 'text/csv',
      buffer: csv,
    });
    await page.getByTestId('price-update-confirm-button').click();

    await expect(page.getByTestId('price-update-done-button')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(/atualizado/)).toBeVisible();
    await page.getByTestId('price-update-done-button').click();

    // Verifica na tabela
    await page.getByTestId('filter-search').fill('IMP-001');
    await expect(page.locator('table')).toContainText('999,99');
  });

  test.fixme('AC-9.4: atualizar preço NÃO altera activity_inputs existentes', async ({ page }) => {
    // Este teste verifica isolamento de snapshot.
    // Fluxo:
    // 1. Criar atividade com insumo vinculado ao IMP-001 (unit_cost snapshot = 89.00)
    // 2. Atualizar IMP-001 para 999.99 via modal de preços
    // 3. Abrir a atividade → insumo ainda mostra 89.00 (snapshot original)
    // 4. Badge "desatualizado" aparece indicando divergência
    //
    // Implementação completa depende de criar atividade + insumo como pré-requisito.
    // Placeholder: verificar que a UI permite o fluxo.
    await page.goto('/materiais');
    await expect(page.getByTestId('price-update-button')).toBeVisible();
  });

  test.fixme('AC-9.6: download de relatório de erros disponível após importação com erros', async ({ page }) => {
    await openPriceModal(page);
    const csv = csvBuffer('codigo,custo_unitario\nNAO-EXISTE,100.00\nIMP-001,50.00\n');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'prices.csv',
      mimeType: 'text/csv',
      buffer: csv,
    });
    await page.getByTestId('price-update-confirm-button').click();
    await expect(page.getByTestId('price-update-done-button')).toBeVisible({ timeout: 10_000 });

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /relatório/ }).click(),
    ]);
    expect(download.suggestedFilename()).toContain('erros');
  });
});
