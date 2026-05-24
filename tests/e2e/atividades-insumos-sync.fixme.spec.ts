import { expect, test } from './fixtures/test.fixture';

/**
 * Bloco 3 — Snapshot de preço + "Sincronizar preço" em InsumosTab
 *
 * Pré-requisitos: idem materiais.fixme.spec.ts
 * Cobertura: AC-10.1..AC-10.4 do bloco-3-feature-test-plan.md
 *
 * Contexto do snapshot (AC-10.1 + 10.2):
 *   - Ao vincular material em activity_input, os campos description/unit/
 *     unit_cost são copiados no momento da criação (snapshot).
 *   - Alterar unit_cost no banco de materiais NÃO propaga para activity_inputs.
 *   - O botão "↑ Sinc." propaga manualmente por insumo (AC-10.3).
 *   - Badge "desatualizado" aparece quando snapshot ≠ preço atual (AC-10.4).
 */

async function openActivityInsumos(page: import('@playwright/test').Page, activityCode: string) {
  await page.goto('/atividades');
  // Busca a atividade pelo código e abre modal de edição
  await page.getByRole('searchbox').fill(activityCode);
  await page.locator('table tbody tr').first().getByRole('button', { name: 'Editar' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('tab', { name: 'Insumos' }).click();
}

test.describe('Snapshot ao vincular material (AC-10.1)', () => {
  test.fixme('seletor de material em InputEditRow auto-preenche descrição, unidade e custo', async ({ page }) => {
    await page.goto('/atividades');
    // Abre primeira atividade em modo composto
    await page.locator('table tbody tr').first().getByRole('button', { name: 'Editar' }).click();
    await page.getByRole('tab', { name: 'Insumos' }).click();
    await page.getByTestId('add-input').click();

    // Seleciona material do seletor
    const matSelector = page.locator('select').filter({ hasText: '— sem vínculo —' });
    await matSelector.selectOption({ index: 1 }); // primeiro material ativo

    // Campos auto-preenchidos (descrição, unidade, custo)
    const descInput = page.getByLabel('Descrição *');
    await expect(descInput).not.toHaveValue('');

    const costInput = page.locator('input[name="unit_cost"]');
    await expect(costInput).not.toHaveValue('0');
  });

  test.fixme('AC-10.1: salvar insumo com material vinculado persiste material_id e snapshot', async ({ page }) => {
    await page.goto('/atividades');
    await page.locator('table tbody tr').first().getByRole('button', { name: 'Editar' }).click();
    await page.getByRole('tab', { name: 'Insumos' }).click();
    await page.getByTestId('add-input').click();

    // Vincula material (índice 1 = primeiro ativo)
    await page.locator('select').filter({ hasText: '— sem vínculo —' }).selectOption({ index: 1 });

    // Preenche coeficiente
    await page.locator('input[name="coefficient"]').fill('2');

    await page.getByRole('button', { name: 'Salvar' }).click();

    // Linha aparece na tabela com código do material (↗ XXX)
    await expect(page.locator('table')).toContainText('↗');
  });
});

test.describe('Snapshot NÃO propaga automaticamente (AC-10.2)', () => {
  test.fixme('AC-10.2: alterar preço no banco NÃO muda insumo existente', async ({ page }) => {
    // Passo 1: verificar custo snapshot do insumo antes de alterar o material
    await page.goto('/atividades');
    await page.locator('table tbody tr').first().getByRole('button', { name: 'Editar' }).click();
    await page.getByRole('tab', { name: 'Insumos' }).click();

    const costBefore = await page.locator('table tbody tr').first().locator('td').nth(5).textContent();

    // Passo 2: alterar preço do material vinculado
    await page.goto('/materiais');
    // (buscar o material e editar o preço — simplificado aqui)
    await page.locator('table tbody tr').first().getByRole('link', { name: 'Editar' }).click();
    await page.getByTestId('material-cost').fill('9999');
    await page.getByTestId('material-submit').click();

    // Passo 3: voltar para atividade e verificar que o custo do insumo não mudou
    await page.goto('/atividades');
    await page.locator('table tbody tr').first().getByRole('button', { name: 'Editar' }).click();
    await page.getByRole('tab', { name: 'Insumos' }).click();

    const costAfter = await page.locator('table tbody tr').first().locator('td').nth(5).textContent();
    expect(costAfter).toEqual(costBefore); // snapshot inalterado
  });
});

test.describe('Badge "desatualizado" (AC-10.4)', () => {
  test.fixme('AC-10.4: badge aparece quando snapshot ≠ preço atual do material', async ({ page }) => {
    // Assumindo que o pré-requisito (AC-10.2 acima) deixou o insumo desatualizado
    await page.goto('/atividades');
    await page.locator('table tbody tr').first().getByRole('button', { name: 'Editar' }).click();
    await page.getByRole('tab', { name: 'Insumos' }).click();

    // Badge "desatualizado" deve aparecer
    await expect(page.locator('table').getByText('desatualizado')).toBeVisible();
  });

  test.fixme('AC-10.4: badge NÃO aparece quando snapshot == preço atual', async ({ page }) => {
    // Após sincronizar, badge some
    await page.goto('/atividades');
    await page.locator('table tbody tr').first().getByRole('button', { name: 'Editar' }).click();
    await page.getByRole('tab', { name: 'Insumos' }).click();

    const syncBtn = page.locator('[data-testid^="sync-price-"]').first();
    if (await syncBtn.isVisible()) {
      await syncBtn.click();
      // Aguarda reload (onSaved → reload via getActivityForEditAction)
      await expect(page.locator('table').getByText('desatualizado')).not.toBeVisible({
        timeout: 10_000,
      });
    }
  });
});

test.describe('Botão "↑ Sinc." — sincronização por insumo (AC-10.3)', () => {
  test.fixme('AC-10.3: clicar "↑ Sinc." atualiza unit_cost do insumo para preço atual do material', async ({ page }) => {
    await page.goto('/atividades');
    await page.locator('table tbody tr').first().getByRole('button', { name: 'Editar' }).click();
    await page.getByRole('tab', { name: 'Insumos' }).click();

    // Se há badge desatualizado, clicar em Sinc.
    const syncBtns = page.locator('[data-testid^="sync-price-"]');
    if (await syncBtns.count() > 0) {
      const preSync = await page.locator('table tbody tr').first().locator('td').nth(5).textContent();
      await syncBtns.first().click();
      // Aguarda reload
      await page.waitForLoadState('networkidle');
      const postSync = await page.locator('table tbody tr').first().locator('td').nth(5).textContent();
      // Custo deve ter mudado para o preço atual do material (R$ 9.999,00)
      expect(postSync).not.toEqual(preSync);
      expect(postSync).toContain('9.999');
    }
  });

  test.fixme('AC-10.3: "↑ Sinc." afeta apenas o insumo específico, não outros da mesma atividade', async ({ page }) => {
    await page.goto('/atividades');
    await page.locator('table tbody tr').first().getByRole('button', { name: 'Editar' }).click();
    await page.getByRole('tab', { name: 'Insumos' }).click();

    // Captura todos os custos antes
    const rows = page.locator('table tbody tr');
    const costsBefore: string[] = [];
    for (const row of await rows.all()) {
      costsBefore.push((await row.locator('td').nth(5).textContent()) ?? '');
    }

    const syncBtns = page.locator('[data-testid^="sync-price-"]');
    if (await syncBtns.count() > 0) {
      // Sincroniza apenas o primeiro
      await syncBtns.first().click();
      await page.waitForLoadState('networkidle');

      // Apenas o primeiro custo deve ter mudado
      const costsAfter: string[] = [];
      for (const row of await rows.all()) {
        costsAfter.push((await row.locator('td').nth(5).textContent()) ?? '');
      }

      if (costsAfter.length > 1) {
        // Segundo em diante deve ser igual ao anterior
        for (let i = 1; i < costsAfter.length; i++) {
          expect(costsAfter[i]).toEqual(costsBefore[i]);
        }
      }
    }
  });

  test.fixme('C6 (cenário completo): criar material, vincular em atividade, mudar preço, sinc., badge some', async ({ page }) => {
    // Fluxo completo do cenário C6 do test plan.
    // 1. Criar material SINC-TEST com preço 10.00
    await page.goto('/materiais/novo');
    await page.getByTestId('material-code').fill('SINC-TEST');
    await page.getByTestId('material-description').fill('MATERIAL SYNC TEST');
    await page.getByTestId('material-group').selectOption({ index: 1 });
    await page.getByTestId('material-unit').selectOption({ index: 1 });
    await page.getByTestId('material-cost').fill('10');
    await page.getByTestId('material-submit').click();
    await expect(page).toHaveURL(/\/materiais\/[0-9a-f-]{36}$/);

    // 2. Vincular em uma atividade existente
    await page.goto('/atividades');
    await page.locator('table tbody tr').first().getByRole('button', { name: 'Editar' }).click();
    await page.getByRole('tab', { name: 'Insumos' }).click();
    await page.getByTestId('add-input').click();

    const matSelector = page.locator('select').filter({ hasText: 'SINC-TEST' });
    await matSelector.selectOption({ label: 'SINC-TEST · MATERIAL SYNC TEST' });
    await page.locator('input[name="coefficient"]').fill('1');
    await page.getByRole('button', { name: 'Salvar' }).click();

    // 3. Alterar preço para 99.00
    await page.goto('/materiais');
    await page.getByTestId('filter-search').fill('SINC-TEST');
    await page.locator('table tbody tr').first().getByRole('link', { name: 'Editar' }).click();
    await page.getByTestId('material-cost').fill('99');
    await page.getByTestId('material-submit').click();

    // 4. Abrir atividade → badge "desatualizado" aparece
    await page.goto('/atividades');
    await page.locator('table tbody tr').first().getByRole('button', { name: 'Editar' }).click();
    await page.getByRole('tab', { name: 'Insumos' }).click();
    await expect(page.locator('table').getByText('desatualizado')).toBeVisible();

    // 5. Clicar "↑ Sinc." → badge some, custo atualizado para 99.00
    const syncBtn = page.locator('[data-testid^="sync-price-"]').first();
    await syncBtn.click();
    await expect(page.locator('table').getByText('desatualizado')).not.toBeVisible({ timeout: 10_000 });
    await expect(page.locator('table')).toContainText('99,00');
  });
});
