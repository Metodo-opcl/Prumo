# Bug — <título de uma linha>

> Substitua os placeholders. Seções "n/a" são aceitáveis; deletar
> seções não.

---

## Resumo

<o que aconteceu, em 1-2 linhas>

## Severidade

- [ ] **Crítica** — bloqueia o uso, perda/corrupção de dados, vazamento, instabilidade do sistema
- [ ] **Alta** — quebra fluxo principal, sem workaround
- [ ] **Média** — quebra fluxo secundário ou tem workaround claro
- [ ] **Baixa** — incômodo visual, microcopy, cosmético

## Reprodução

Passos exatos, do estado inicial até o erro.

1. <passo 1>
2. <passo 2>
3. <passo 3>

**Taxa de reprodução**: <sempre / às vezes / 1 vez só>

## Esperado

<o que deveria acontecer>

## Observado

<o que aconteceu>

## Evidências

- Screenshot: <link ou anexo>
- Trace Playwright: <link ou anexo, se aplicável>
- Vídeo: <link, se houver>
- Logs relevantes: <colar trecho curto>
- Link do CI run: <se descoberto por teste automatizado>

## Ambiente

- Browser: <nome + versão>
- OS: <macOS 14.x / Windows 11 / Ubuntu ...>
- Resolução: <ex.: 1920×1080 / mobile 375×812>
- Branch/Build: <commit sha ou tag>
- Ambiente: <local / preview / staging / produção>
- Usuário/perfil de teste: <se aplicável>

## Regressão?

- [ ] Sim — funcionava em <último estado bom conhecido>
- [ ] Não — sempre foi assim
- [ ] Desconhecido

## Impacto No Usuário

<quantos usuários, com que frequência, com que consequência>

## Workaround Conhecido

<se houver, descrever; caso contrário, "nenhum">

## Análise Inicial (Opcional)

<hipótese de causa, área provável do código, links para arquivos>

## Cobertura De Teste

- [ ] Existe teste cobrindo esse cenário?
- [ ] Se não, adicionar teste em: `tests/e2e/<feature>.spec.ts`
- [ ] Se sim mas passou mesmo assim, o teste é fraco — corrigir junto
