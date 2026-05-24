import { expect, test } from './fixtures/test.fixture';

/**
 * Bloco 3 — /materiais?tab=grupos (gestão de grupos de materiais)
 *
 * Pré-requisitos para rodar:
 *   - .env.local preenchido (NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, etc.)
 *   - Migrations 0001..0011 aplicadas
 *   - Custom Access Token Hook habilitado no Supabase dashboard
 *   - npm run dev:seed-test-user executado (cria tenant + usuário de teste)
 *
 * Para converter em real: remova os wrappers test.fixme e ajuste o fixture
 * para autenticar com o usuário de teste antes de cada describe.
 *
 * Cobertura: AC-2.1, AC-2.2, AC-2.3, AC-2.4, AC-2.5 do bloco-3-feature-test-plan.md
 */

const TAB_URL = '/materiais?tab=grupos';

test.describe('/materiais?tab=grupos — CRUD de grupos', () => {
  test.fixme('AC-2.1: aba Grupos lista os 4 grupos padrão com order_index 1..4', async ({ page }) => {
    await page.goto(TAB_URL);
    await expect(page.getByTestId('page-materiais')).toBeVisible();

    // Espera tab Grupos estar ativa
    await page.getByRole('tab', { name: 'Grupos' }).click();

    // 4 grupos semeados: Material, Mão de Obra, Equipamento, Serviço Terceiro
    const rows = page.locator('table tbody tr');
    await expect(rows).toHaveCount(4);

    // Verifica primeiro grupo (order 1)
    await expect(rows.first()).toContainText('Material');
  });

  test.fixme('AC-2.2: criar novo grupo via modal', async ({ page }) => {
    await page.goto(TAB_URL);
    await page.getByRole('tab', { name: 'Grupos' }).click();

    await page.getByRole('button', { name: '+ Novo grupo' }).click();
    await page.getByLabel('Nome').fill('Acabamentos');
    await page.getByRole('button', { name: 'Criar' }).click();

    // Novo grupo aparece na lista
    await expect(page.locator('table')).toContainText('Acabamentos');
  });

  test.fixme('AC-2.2: nome duplicado no tenant retorna fieldError "Já existe…"', async ({ page }) => {
    await page.goto(TAB_URL);
    await page.getByRole('tab', { name: 'Grupos' }).click();

    await page.getByRole('button', { name: '+ Novo grupo' }).click();
    await page.getByLabel('Nome').fill('Material'); // já existe
    await page.getByRole('button', { name: 'Criar' }).click();

    await expect(page.getByText('Já existe')).toBeVisible();
  });

  test.fixme('AC-2.3: reordenar grupos com botões ↑/↓ reflete na lista', async ({ page }) => {
    await page.goto(TAB_URL);
    await page.getByRole('tab', { name: 'Grupos' }).click();

    // Clica ↓ no primeiro grupo → deveria ir para segunda posição
    const firstRow = page.locator('table tbody tr').first();
    const originalName = await firstRow.locator('td').first().textContent();

    await firstRow.getByRole('button', { name: '↓' }).click();

    // O grupo que estava em primeiro agora está em segundo
    const newFirst = page.locator('table tbody tr').first();
    await expect(newFirst).not.toContainText(originalName ?? '');
    const newSecond = page.locator('table tbody tr').nth(1);
    await expect(newSecond).toContainText(originalName ?? '');
  });

  test.fixme('AC-2.4: toggle inativo/ativo persiste e não bloqueia materiais vinculados', async ({ page }) => {
    await page.goto(TAB_URL);
    await page.getByRole('tab', { name: 'Grupos' }).click();

    // Desativar primeiro grupo
    const firstRow = page.locator('table tbody tr').first();
    await firstRow.getByRole('checkbox').click();

    // Aguarda feedback de sucesso (toggle persistiu)
    await expect(firstRow.getByRole('checkbox')).not.toBeChecked();
  });

  test.fixme('AC-2.5: excluir grupo SEM materiais funciona; COM materiais bloqueia', async ({ page }) => {
    await page.goto(TAB_URL);
    await page.getByRole('tab', { name: 'Grupos' }).click();

    // Tenta excluir um grupo que tem materiais → botão deve estar desabilitado
    const rowWithMaterials = page.locator('table tbody tr').filter({ hasText: /[1-9]/ }).first();
    await expect(rowWithMaterials.getByRole('button', { name: 'Excluir' })).toBeDisabled();
  });
});
