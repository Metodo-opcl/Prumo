import { expect, test } from './fixtures/test.fixture';

/**
 * Bloco 3 — /materiais (lista, filtros, CRUD, "Usado em")
 *
 * Pré-requisitos: idem materiais-grupos.fixme.spec.ts
 * Cobertura: AC-3.x, AC-4.x, AC-5.x, AC-6.x, AC-7.x
 */

test.describe('/materiais — página principal', () => {
  test.fixme('AC-3.1: rota exibe section[data-testid="page-materiais"]', async ({ page }) => {
    await page.goto('/materiais');
    await expect(page.getByTestId('page-materiais')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Banco de materiais' })).toBeVisible();
  });

  test.fixme('AC-3.2: botão "+ Novo material" navega para /materiais/novo', async ({ page }) => {
    await page.goto('/materiais');
    await page.getByTestId('new-material-button').click();
    await expect(page).toHaveURL('/materiais/novo');
    await expect(page.getByTestId('page-materiais-novo')).toBeVisible();
  });

  test.fixme('AC-4.1: tabela exibe colunas Código/Descrição/Grupo/Unidade/Custo/Usado em/Status/Ações', async ({ page }) => {
    await page.goto('/materiais');
    const headers = page.locator('table thead th');
    await expect(headers).toContainText(['Código', 'Descrição', 'Grupo', 'Unidade', 'Custo', 'Usado em', 'Status', 'Ações']);
  });

  test.fixme('AC-5.1: filtro de busca filtra por código em tempo real', async ({ page }) => {
    await page.goto('/materiais');
    await page.getByTestId('filter-search').fill('00125');
    // Apenas materiais com código contendo "00125" ficam visíveis
    const rows = page.locator('table tbody tr');
    for (const row of await rows.all()) {
      const code = await row.locator('td').first().textContent();
      expect(code).toContain('00125');
    }
  });

  test.fixme('AC-5.1: filtro de busca filtra por descrição em tempo real', async ({ page }) => {
    await page.goto('/materiais');
    await page.getByTestId('filter-search').fill('ARGAMASSA');
    const rows = page.locator('table tbody tr');
    await expect(rows.first()).toContainText('ARGAMASSA');
  });

  test.fixme('AC-5.2: filtro Status=Ativos oculta materiais inativos', async ({ page }) => {
    await page.goto('/materiais');
    await page.getByTestId('filter-status').selectOption('active');
    // Todos os toggles de status devem estar marcados
    const toggles = page.locator('table tbody tr [role="switch"]');
    for (const t of await toggles.all()) {
      await expect(t).toBeChecked();
    }
  });

  test.fixme('AC-5.3: filtro Preço=Sem preço exibe badge "Sem preço" em todos os itens visíveis', async ({ page }) => {
    await page.goto('/materiais');
    await page.getByTestId('filter-price').selectOption('without');
    const rows = page.locator('table tbody tr');
    for (const row of await rows.all()) {
      await expect(row).toContainText('Sem preço');
    }
  });
});

test.describe('/materiais/novo — criar material', () => {
  test.fixme('AC-6.1: submit sem campos obrigatórios exibe fieldErrors', async ({ page }) => {
    await page.goto('/materiais/novo');
    await page.getByTestId('material-submit').click();

    await expect(page.getByText('Código obrigatório')).toBeVisible();
    await expect(page.getByText('Descrição obrigatória')).toBeVisible();
  });

  test.fixme('AC-6.2: criar material com preço válido redireciona para página de edição', async ({ page }) => {
    await page.goto('/materiais/novo');

    await page.getByTestId('material-code').fill('TEST-001');
    await page.getByTestId('material-description').fill('MATERIAL DE TESTE');
    // Selecionar grupo e unidade (primeiro disponível)
    await page.getByTestId('material-group').selectOption({ index: 1 });
    await page.getByTestId('material-unit').selectOption({ index: 1 });
    await page.getByTestId('material-cost').fill('42.50');
    await page.getByTestId('material-submit').click();

    // Redireciona para /materiais/[id]
    await expect(page).toHaveURL(/\/materiais\/[0-9a-f-]{36}$/);
    await expect(page.getByTestId('page-materiais-edit')).toBeVisible();
  });

  test.fixme('AC-6.3: código duplicado exibe "Já existe um material com este código"', async ({ page }) => {
    await page.goto('/materiais/novo');
    await page.getByTestId('material-code').fill('TEST-001'); // supondo que existe
    await page.getByTestId('material-description').fill('Duplicado');
    await page.getByTestId('material-group').selectOption({ index: 1 });
    await page.getByTestId('material-unit').selectOption({ index: 1 });
    await page.getByTestId('material-submit').click();

    await expect(page.getByText('Já existe um material com este código')).toBeVisible();
  });

  test.fixme('AC-6.4: material sem preço exibe badge "Sem preço" na tabela após criação', async ({ page }) => {
    await page.goto('/materiais/novo');
    await page.getByTestId('material-code').fill('TEST-002');
    await page.getByTestId('material-description').fill('SEM PRECO');
    await page.getByTestId('material-group').selectOption({ index: 1 });
    await page.getByTestId('material-unit').selectOption({ index: 1 });
    // Não preencher custo
    await page.getByTestId('material-submit').click();

    await page.goto('/materiais');
    await page.getByTestId('filter-search').fill('TEST-002');
    await expect(page.locator('table')).toContainText('Sem preço');
  });
});

test.describe('/materiais/[id] — editar material', () => {
  test.fixme('AC-6.5: editar descrição e salvar exibe "Alterações salvas."', async ({ page }) => {
    // Supondo que existe um material com código TEST-001
    await page.goto('/materiais');
    await page.getByTestId('filter-search').fill('TEST-001');
    await page.locator('table tbody tr').first().getByRole('link', { name: 'Editar' }).click();

    await expect(page.getByTestId('page-materiais-edit')).toBeVisible();
    await page.getByTestId('material-description').fill('MATERIAL EDITADO');
    await page.getByTestId('material-submit').click();

    await expect(page.getByText('Alterações salvas')).toBeVisible();
  });

  test.fixme('AC-6.6: duplicar material cria cópia com sufixo no código e descrição', async ({ page }) => {
    await page.goto('/materiais');
    await page.getByTestId('filter-search').fill('TEST-001');
    await page.locator('table tbody tr').first().getByRole('button', { name: 'Duplicar' }).click();

    // Espera a lista atualizar e checar que a cópia aparece
    await expect(page.locator('table')).toContainText('(cópia)');
  });

  test.fixme('AC-6.7: toggle de status na linha persiste após reload', async ({ page }) => {
    await page.goto('/materiais');
    const firstToggle = page.locator('table tbody tr').first().locator('[role="switch"]');
    const initialState = await firstToggle.isChecked();
    await firstToggle.click();
    await page.reload();
    // Estado oposto deve persistir
    await expect(firstToggle).toHaveAttribute('aria-checked', String(!initialState));
  });
});

test.describe('"Usado em" — painel lateral', () => {
  test.fixme('AC-7.1: contador mostra número de atividades distintas', async ({ page }) => {
    await page.goto('/materiais');
    // Se há algum material em uso, o botão de contagem aparece
    const usageBtns = page.locator('[data-testid^="usage-btn-"]');
    // Ao menos verificar que quando existe, é clicável
    if (await usageBtns.count() > 0) {
      const btn = usageBtns.first();
      const count = parseInt(await btn.textContent() ?? '0');
      expect(count).toBeGreaterThan(0);
    }
  });

  test.fixme('AC-7.2: clicar no contador abre painel lateral com atividades', async ({ page }) => {
    await page.goto('/materiais');
    const usageBtns = page.locator('[data-testid^="usage-btn-"]');
    if (await usageBtns.count() > 0) {
      await usageBtns.first().click();
      // Drawer abre
      await expect(page.getByRole('dialog')).toBeVisible();
      await expect(page.getByTestId('used-in-list')).toBeVisible();
    }
  });

  test.fixme('AC-7.3: painel fecha ao clicar no backdrop ou pressionar ESC', async ({ page }) => {
    await page.goto('/materiais');
    const usageBtns = page.locator('[data-testid^="usage-btn-"]');
    if (await usageBtns.count() > 0) {
      await usageBtns.first().click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).not.toBeVisible();
    }
  });
});

test.describe('delete material', () => {
  test.fixme('modal de delete com material em uso desabilita botão Excluir', async ({ page }) => {
    await page.goto('/materiais');
    // Clica Excluir em um material que tem contador > 0
    const rowInUse = page.locator('[data-testid^="usage-btn-"]').first().locator('..').locator('..');
    if (await rowInUse.count() > 0) {
      await rowInUse.getByRole('button', { name: 'Excluir' }).click();
      // No modal, botão de confirmar deve estar desabilitado
      await expect(page.getByRole('button', { name: 'Excluir' }).last()).toBeDisabled();
    }
  });

  test.fixme('modal de delete com material SEM uso permite excluir', async ({ page }) => {
    // Criar material temporário para deletar
    await page.goto('/materiais/novo');
    await page.getByTestId('material-code').fill('DEL-TEST');
    await page.getByTestId('material-description').fill('Para deletar');
    await page.getByTestId('material-group').selectOption({ index: 1 });
    await page.getByTestId('material-unit').selectOption({ index: 1 });
    await page.getByTestId('material-submit').click();

    await page.goto('/materiais');
    await page.getByTestId('filter-search').fill('DEL-TEST');
    await page.locator('table tbody tr').first().getByRole('button', { name: 'Excluir' }).click();

    const confirmBtn = page.getByRole('button', { name: 'Excluir' }).last();
    await expect(confirmBtn).not.toBeDisabled();
    await confirmBtn.click();

    // Material some da lista
    await expect(page.locator('table')).not.toContainText('DEL-TEST');
  });
});
