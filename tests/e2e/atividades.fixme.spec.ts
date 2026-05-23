import { test } from './fixtures/test.fixture';

/**
 * Bloco 2 — /atividades (lista + filtros + form 3 abas).
 *
 * Pré-requisitos: idem.
 * Cobertura: AC-1.1, AC-1.4, AC-7.1 .. AC-7.4, AC-8.1 .. AC-8.5.
 */

test.describe('/atividades — lista e filtros', () => {
  test.fixme(
    'AC-7.1: tabela lista colunas (Código/Nome/Categoria/Unidade/Fases/Índice/Insumos/Status/Ações)',
    async () => {},
  );
  test.fixme(
    'AC-7.2: digitar no campo Busca filtra em tempo real por código e por nome',
    async () => {},
  );
  test.fixme(
    'AC-7.3: filtros de categoria + fase + status + 2 toggles de completude combinam',
    async () => {},
  );
  test.fixme(
    'AC-7.4: duplicar cria entrada com sufixo " (cópia)" e código <COD>-COPIA[-N]',
    async () => {},
  );
  test.fixme(
    'toggle de status na linha persiste após reload',
    async () => {},
  );
  test.fixme(
    'modal de delete confirma; cancelar não apaga; confirmar revalida a tabela',
    async () => {},
  );
});

test.describe('/atividades/nova', () => {
  test.fixme(
    'AC-8.1: submit sem código/nome/unidade/categoria exibe fieldErrors específicos',
    async () => {},
  );
  test.fixme(
    'AC-1.4: criar com código duplicado no tenant rejeita com "Já existe…"',
    async () => {},
  );
  test.fixme(
    'sucesso redireciona para /atividades/[id] no modo edição (3 abas visíveis)',
    async () => {},
  );
  test.fixme(
    'multi-select de fases envia hidden inputs e salva os vínculos em activity_phases',
    async () => {},
  );
});

test.describe('/atividades/[id] — 3 abas', () => {
  test.fixme(
    'tabs alternam (Dados / Produtividade / Insumos) sem perder estado de edição inline',
    async () => {},
  );
  test.fixme(
    'aba Dados salva e exibe "Salvo." sem reload (revalidatePath)',
    async () => {},
  );
});

test.describe('aba Produtividade', () => {
  test.fixme(
    'AC-8.2: modo manual mostra input + Badge "manual"; modo auto mostra Badge "aguardando dados" enquanto sample_count < 3',
    async () => {},
  );
  test.fixme(
    'salvar manual com vírgula decimal ("10,5") é convertido para 10.5',
    async () => {},
  );
  test.fixme(
    'painel Histórico mostra mensagem do Bloco 4 (placeholder)',
    async () => {},
  );
});

test.describe('aba Insumos', () => {
  test.fixme(
    'AC-8.4: alternar para cost_mode=simple revela input direct_cost + Badge "custo direto"',
    async () => {},
  );
  test.fixme(
    'AC-8.3: composed — total_cost (generated stored) bate com coefficient × unit_cost',
    async () => {},
  );
  test.fixme(
    'rodapé mostra soma por grupo (material/labor/equipment/other) + total geral',
    async () => {},
  );
  test.fixme(
    'AC-8.5: salvar atividade sem insumos é permitido — apenas Badge "sem insumos"',
    async () => {},
  );
  test.fixme(
    'CRUD inline: + Item adiciona linha editável; Editar transforma row; × deleta',
    async () => {},
  );
});

test.describe('isolamento entre tenants', () => {
  test.fixme(
    'AC-1.1: criar 2ª conta, criar atividade A1; logar na 1ª e não ver A1 (RLS)',
    async () => {},
  );
});
