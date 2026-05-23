# Plano De Testes — Sub-bloco 1.0 (Scaffold)

> Bloco 1 — Fundação Multi-tenant
> Sub-bloco 1.0 — Scaffold Next.js + design tokens + fontes
> Branch: `feat/fundacao`

---

## 1. Feature

Scaffold da aplicação Next.js 14 com a identidade visual definitiva do
Prumo (paleta verde musgo / creme / dourado + fontes Playfair Display,
DM Sans, DM Mono), sem código de feature ainda.

## 2. Objetivo Do Usuário

Que tudo o que vier por cima (auth, dashboard, equipe...) parta de uma
casca visual coerente, com tokens centralizados, sem precisar revisar
cor/fonte em cada nova tela.

## 3. Critérios De Aceite

- [ ] **AC-1**: `npm run dev` sobe o Next em `localhost:3000` sem erro.
- [ ] **AC-2**: `app/page.tsx` exibe "Prumo" em Playfair Display,
      cor verde musgo `#2D4A2D` (= `rgb(45,74,45)`).
- [ ] **AC-3**: `body` tem fundo creme `#F5F2EC` (= `rgb(245,242,236)`),
      nunca branco puro.
- [ ] **AC-4**: As 3 fontes (Playfair, DM Sans, DM Mono) carregam via
      `next/font/google` e são acessíveis via classes utilitárias do
      Tailwind (`font-display`, `font-sans`, `font-mono`).
- [ ] **AC-5**: Tailwind expõe os tokens da paleta como cores nomeadas
      (`bg-primary`, `text-ink`, `bg-surface-card`, `text-accent`,
      `border-strong`, `bg-plan-gold`, etc.).
- [ ] **AC-6**: `npm run build` compila sem erro.
- [ ] **AC-7**: `npm run type-check` zero erros.
- [ ] **AC-8**: `npm run test:e2e` passa: smoke runtime antigos + novo
      smoke da app real (`app-shell.spec.ts`).
- [ ] **AC-9**: Playwright `webServer` sobe o Next automaticamente para
      os testes (sem precisar de `BASE_URL` manual).
- [ ] **AC-10**: `.env.example` lista todas as variáveis dos sub-blocos
      futuros (Supabase, Resend, Hotmart) com placeholders.

## 4. Cenários Principais

- **C1**: Desenvolvedor clona o repo, roda `npm install` + `npm run dev`,
  abre `localhost:3000` e vê "Prumo" estilizado.
- **C2**: Desenvolvedor roda `npm run test:e2e` e o pipeline:
  - Sobe Next (webServer)
  - Roda 2 smokes runtime + 2 smokes da app real
  - Mostra 25 fixme skipped
  - Encerra Next

## 5. Cenários Alternativos

- **A1**: Desenvolvedor sem `chromium` instalado roda `npm run test:e2e`
  → Playwright sugere `npx playwright install chromium`. Já validado em
  Sub-bloco anterior.

## 6. Edge Cases

- **E1**: Porta 3000 ocupada → Next loga e o teste falha de forma clara
  (não é problema do scaffold, mas convém documentar).

## 7. Riscos De Regressão

- Mudar `tsconfig.json` para acomodar Next.js (`module: esnext`,
  `moduleResolution: bundler`, `jsx: preserve`) pode quebrar o
  type-check dos testes Playwright já existentes. **Mitigação:**
  validar `npm run test:e2e` e `npx tsc --noEmit` antes do commit.
- Mudar `package.json` adicionando scripts conflitantes com os de teste.
  **Mitigação:** apenas inserir, não substituir.

## 8. Cobertura Proposta

| Tipo | Onde | Status |
|---|---|---|
| Smoke runtime (sem servidor) | `tests/e2e/smoke.spec.ts` | já existe |
| Smoke app real | `tests/e2e/app-shell.spec.ts` | **novo neste sub-bloco** |
| Type-check global | `npx tsc --noEmit` | manual via `npm run type-check` |
| Build | `npm run build` | manual antes do commit |

## 9. Pontos Abertos / Limitações Conhecidas

- **Vulnerabilidades em Next 14.2.x**: `npm audit` reporta 1 high
  (Next) + 1 moderate (PostCSS). Fix requer Next 16 (breaking). O
  prompt fixa Next 14+, então mantemos. Reavaliar antes de produção.
- **Sem ESLint config ainda**: `next lint` não é incluído. Vai entrar
  no 1.1 ou em um `chore/lint` separado.
- **Sem `app/favicon.ico` custom**: Next gera o padrão. Substituir
  quando logo do Prumo estiver disponível.

## 10. Validação Manual (Após Implementar)

```bash
npm install
npm run dev
# abrir http://localhost:3000 — deve mostrar "Prumo"
#   em serif (Playfair), fundo creme, título verde musgo
# Ctrl+C
npm run type-check   # 0 erros
npm run build        # build OK
npm run test:e2e     # tudo verde
```

## 11. Resultado Da Validação

Executado em 2026-05-23 na branch `feat/fundacao`.

| Comando | Resultado |
|---|---|
| `npm run type-check` | OK — 0 erros |
| `npm run build` | OK — `/` e `/_not-found` static, ~88 KB First Load JS |
| `npm run test:e2e` | **6 passed / 25 skipped** em 8.2s |

Asserts validados em `tests/e2e/app-shell.spec.ts`:

- AC-2: título `Prumo` em `rgb(45,74,45)` (= `#2D4A2D`) ✓
- AC-3: body com `rgb(245,242,236)` (= `#F5F2EC`) ✓
- AC-4: `version-tag` resolve fontFamily contendo `mono` ✓
- AC-5: CSS variables `--color-primary`, `--color-bg`, `--color-accent`,
  `--color-danger`, `--color-plan-gold` todas com os hex corretos ✓
- AC-9: webServer subiu Next automaticamente, encerrou ao final ✓

Pendências conhecidas (registradas em § 9):

- `npm audit`: 1 high (Next 14) + 1 moderate (PostCSS) — fix exige
  Next 16 (breaking); fora do escopo do 1.0.
- ESLint não configurado neste sub-bloco.
