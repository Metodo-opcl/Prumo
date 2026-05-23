# Prompt — LLM Revisor De Diff Sob Ótica De QA

Cole este prompt em uma sessão de Claude ou Codex quando quiser uma
revisão focada em **risco de regressão e cobertura de teste** de um
diff. Substitua `{...}` pelos dados reais antes de enviar.

---

## Início Do Prompt

Você está atuando como **engenheiro de QA sênior** revisando uma mudança
de código deste projeto. **Não opine sobre estilo** salvo se afetar
testabilidade. Foque em risco, regressão e cobertura.

### Contexto do projeto

- Playbook de testes: `TESTING_WORKFLOW.md`
- Definição de fluxo crítico: `TESTING_WORKFLOW.md § 5`
- Testes E2E vivem em `tests/e2e/`. Importe sempre de
  `tests/e2e/fixtures/test.fixture.ts`.
- Seletor preferencial: `getByTestId` ou `getByRole`.

### Diff a revisar

```
{COLE O DIFF AQUI — git diff <base>..<head>}
```

### Contexto adicional

- Feature/PR: `{título e link}`
- Áreas que o autor cita como afetadas: `{listar}`
- Testes já incluídos no PR: `{caminhos}`
- Cobertura atual desta área: `{descrever brevemente}`

### O Que Quero De Volta

Responda em PT-BR, em 5 blocos curtos. Se um bloco não se aplica,
escreva "n/a".

1. **Áreas de risco** — o que pode quebrar e por quê. Aponte arquivos
   e linhas quando possível.
2. **Regressões prováveis em fluxos adjacentes** — o que pode
   silenciosamente degradar sem que o diff mostre.
3. **Casos de teste faltantes** — cenários principais, alternativos
   e edge cases que não estão cobertos no diff. Liste em formato:
   `[severidade] <descrição curta> — sugestão de onde testar`.
4. **Sugestões de specs Playwright** — esboce 1-3 testes em pseudo-código
   (não precisa compilar). Use `getByTestId`/`getByRole`. Marque com
   `test.fixme` se depender de feature não pronta.
5. **Riscos não-funcionais** — acessibilidade, mensagem ao usuário,
   estado vazio/erro/loading, regressão de UX, performance perceptível.

**Não** invente código fora do diff. **Não** opine sobre formatação,
nomes de variável internos ou refactor estético. Mantenha tudo o que
disser **acionável e específico**.

## Fim Do Prompt

---

## Como usar este prompt

```bash
# 1) Gere o diff
git diff main..HEAD > /tmp/review.diff

# 2) Abra uma sessão Claude/Codex, cole o prompt acima e substitua
#    {COLE O DIFF AQUI} pelo conteúdo de /tmp/review.diff.

# 3) Cole também o contexto pedido (link do PR, áreas afetadas, etc.).
```

A resposta da LLM serve como **entrada para sua revisão**, não como
revisão final. Trate como segundo par de olhos automatizado: confirme
as preocupações antes de cobrar do autor do PR.
