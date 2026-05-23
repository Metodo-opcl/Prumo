# Plano De Testes — Sub-bloco 1.2 (Auth)

> Bloco 1 — Fundação Multi-tenant
> Sub-bloco 1.2 — Signup do master, login, callback de e-mail,
> middleware de rota protegida, logout.
> Branch: `feat/fundacao`

---

## 1. Feature

Autenticação ponta a ponta: o construtor (master) se cadastra escolhendo
plano, confirma e-mail, entra com credenciais, navega para `/app` e sai.
Multi-tenant isolado por RLS já em pé desde o primeiro login.

## 2. Objetivo Do Usuário

Que o usuário consiga **criar uma conta da sua construtora** e
**voltar nas próximas vezes** sem fricção, com a segurança de que
ninguém de outra empresa enxerga seus dados.

## 3. Critérios De Aceite

### Signup

> **Decisão de produto (atualizada):** signup sempre cria conta no
> plano **Free**. Não exibimos tabela de planos no /signup —
> minimiza fricção. Upgrade vira fluxo **contextual**, disparado pelo
> próprio sistema quando o usuário esbarra em um limite (ex.: tentar
> criar a 2ª obra). Essa tela de upgrade entra em sub-bloco futuro,
> reusando os componentes `PlanCard` e `lib/hotmart.ts` que já estão
> no repo.

- [ ] **AC-1**: Em `/signup` o usuário preenche nome completo, nome da
      construtora, e-mail e senha (mín 8). Sem escolha de plano.
- [ ] **AC-2**: Disclaimer no rodapé explica que a conta nasce Free e
      que upgrade só aparece quando necessário.
- [ ] **AC-3**: Validação inline em todos os campos (obrigatório,
      e-mail válido, senha mín 8). Erros têm `aria-describedby`.
- [ ] **AC-4**: Submit cria a conta como Free
      (`plan='free'`, `plan_status='active'`), envia e-mail de
      confirmação e redireciona para `/auth/check-email`.
- [ ] **AC-5**: Atomicidade — se a criação do user, do tenant ou do
      tenant_member falhar, **nenhum** dos três permanece (rollback).
- [ ] **AC-6**: E-mail já em uso → mensagem clara, sem vazar info.

### Login

- [ ] **AC-8**: Em `/login` o usuário entra com e-mail + senha.
- [ ] **AC-9**: Credenciais erradas → erro vinculado ao formulário
      (não ao campo específico, para não vazar qual estava errado).
- [ ] **AC-10**: E-mail não confirmado → mensagem orientativa com link
      para reenviar confirmação.
- [ ] **AC-11**: Login bem-sucedido → redireciona para `/app` (ou para
      a URL `?next=...` se passada).

### Callback de e-mail

- [ ] **AC-12**: `/auth/callback?code=...` troca o code por sessão,
      seleciona o `tenant_id` (via hook do JWT) e redireciona para
      `/app`.
- [ ] **AC-13**: Link expirado/inválido → página de erro com
      "Reenviar confirmação".

### Middleware

- [ ] **AC-14**: `/app` (e qualquer rota debaixo de `/app`) sem sessão
      → redireciona para `/login?next=<url>`.
- [ ] **AC-15**: Com sessão válida → entra normalmente; JWT é
      refrescado se próximo do expiry.
- [ ] **AC-16**: Cookies de sessão são setados via middleware (Server
      Component + Server Action conseguem ler).

### Logout

- [ ] **AC-17**: Botão "Sair" em `/app` chama server action que limpa
      a sessão e redireciona para `/login`.

### RLS Funciona Após Hook

- [ ] **AC-18**: Após login, `select * from tenants` via cliente do
      Supabase no browser retorna **apenas 1 linha** (a do tenant do
      usuário). Outros tenants não aparecem.

## 4. Cenários Principais

- **C1**: Novo usuário cria conta Free → recebe e-mail → confirma →
  faz login → vê `/app`.
- **C2**: Usuário cria conta Starter → vai pro Hotmart (placeholder)
  → volta depois e faz login → vê `/app` com plano `suspended` até
  webhook confirmar (1.7).

## 5. Cenários Alternativos

- **A1**: Signup com e-mail já cadastrado → erro.
- **A2**: Login com e-mail não confirmado → orientação para reenviar.
- **A3**: Token de confirmação expirado → página de erro útil.
- **A4**: Acessa `/app` sem sessão → vai pra `/login?next=/app`.

## 6. Edge Cases

- **E1**: Signup com falha no meio (ex.: insert no tenant_member dá
  unique violation) → o user e o tenant devem ser apagados.
- **E2**: Race condition: dois signups simultâneos com mesmo e-mail
  → o segundo recebe erro claro.
- **E3**: Cookies bloqueados pelo browser → mensagem orientativa.
- **E4**: Cliente desativa JS → o form ainda funciona (server action
  + progressive enhancement).

## 7. Riscos De Regressão

- Hook do JWT desativado por engano no dashboard → RLS bloqueia tudo
  após login. Mitigação: smoke test que valida `tenant_id` aparece nas
  claims após signin (rodar via fixture com admin client).
- Cookies SSR mal configurados → sessão não persiste entre
  navegações. Mitigação: o middleware deste sub-bloco é a referência;
  testes que navegam entre rotas pegam regressão.
- Server action vazando chave service_role no bundle do cliente.
  Mitigação: `import 'server-only'` no arquivo de admin (já em
  lib/supabase/admin.ts).

## 8. Cobertura Proposta

| Tipo | Onde | Status |
|---|---|---|
| E2E signup feliz | `tests/e2e/auth-signup.spec.ts` | a criar (1.2.F) |
| E2E login feliz | `tests/e2e/auth-login.spec.ts` | a criar (1.2.F) |
| E2E middleware bloqueia | mesmo arquivo | a criar |
| E2E logout | mesmo arquivo | a criar |
| Fixture user pré-confirmado | `tests/e2e/fixtures/auth.fixture.ts` | a criar |
| Unit (transação atômica do signup) | (futuro, com Supabase local) | deferido para 1.8 |

## 9. Pontos Abertos / Limitações

- **Sem Resend ainda**: a confirmação de e-mail usa o SMTP padrão do
  Supabase (e-mails do `noreply@supabase.io`). Em dev, o link de
  confirmação também aparece em Auth → Users no dashboard, então
  testes manuais não exigem inbox real.
- **Hotmart**: a redireção para checkout no signup pago é
  **placeholder URL** (lê de `HOTMART_CHECKOUT_URL_<plan>` no env;
  vazio até o 1.7). Se vazio, mostramos uma mensagem "checkout em
  configuração".
- **Sem reset de senha**: vai entrar em um sub-bloco futuro ou no
  1.6 (Perfil/Configurações → Segurança).
- **Permissões granulares (`permissions` JSONB)**: o master é sempre
  admin, então sai com `role='admin'` e `permissions={}` (irrelevante
  para admin). Permissões granulares só aparecem ao convidar membros
  (Sub-bloco 1.5).

## 10. Validação Manual

```bash
# 1. Garantir hook ativo no Supabase (Auth Hooks)
# 2. Garantir URL Configuration: Site URL + Redirect URLs
# 3. Rodar
npm run dev
# Abrir http://localhost:3000/signup
# - Escolher Free
# - Preencher e criar
# - Conferir Auth → Users no dashboard (linha com 'confirmation URL')
# - Clicar no confirmation URL
# - Cair em /auth/callback → /app
# - Logout
# - Login → /app de novo
```

## 11. Resultado Da Validação

A preencher após implementar (Etapa 1.2.G).
