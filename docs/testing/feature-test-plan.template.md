# Plano De Testes — <nome da feature>

> Copie este arquivo para a issue/PR/branch da feature, ou inclua na descrição
> do PR. Preencha antes de codar; refine durante; revise antes de marcar como
> pronto.

---

## 1. Feature

<descrição curta — uma frase>

## 2. Objetivo Do Usuário

<por que essa feature existe, na perspectiva de quem vai usá-la>

## 3. Critérios De Aceite (Testáveis)

Liste em formato "dado / quando / então" sempre que ajudar.

- [ ] **AC-1**: <critério 1>
- [ ] **AC-2**: <critério 2>
- [ ] **AC-3**: ...

Cada AC deve ser verificável objetivamente — sem "deve ficar bonito",
"deve ser intuitivo".

## 4. Cenários Principais (Caminho Feliz)

- **C1**: <passos> → <resultado esperado>
- **C2**: ...

## 5. Cenários Alternativos

Variações válidas que produzem outro resultado.

- **A1**: <ex.: usuário sem perfil X> → <ex.: mostra mensagem Y>
- **A2**: ...

## 6. Edge Cases

Limites, valores extremos, condições raras.

- **E1**: campo no limite superior (ex.: 255 caracteres)
- **E2**: lista vazia
- **E3**: rede lenta / timeout
- **E4**: sessão expirada durante a operação
- **E5**: ...

## 7. Riscos De Regressão

Áreas adjacentes que essa mudança pode quebrar.

- <área 1> — por quê
- <área 2> — por quê

## 8. Cobertura Proposta

| Tipo | Onde | Status |
|---|---|---|
| E2E Playwright | `tests/e2e/<feature>.spec.ts` | a fazer |
| Unitário | `<path>` | a fazer / n/a |
| Manual | seção 4/5 abaixo | a fazer |

Se algum cenário não tem cobertura prevista, justifique:

- <cenário X>: <motivo>

## 9. Pontos Abertos / Dúvidas

- <pergunta para o dono do produto / decisão pendente>
- ...

---

## 10. Validação Manual (Após Implementar)

Como reproduzir os cenários localmente.

```bash
# Pré-condição
# ...

# Cenário C1
# 1. ...
# 2. ...
# Esperado: ...
```

## 11. Resultado Da Validação (Preencher Ao Concluir)

- `npm run test:e2e`: <pass/fail — colar resumo>
- Manual: <pass/fail por cenário>
- Print/trace: <links se houver>
- Bugs encontrados em exploração: <ids ou "nenhum">
