# scripts/dev/

Scripts auxiliares para desenvolvimento local e QA. Nada aqui deve rodar em
produção.

---

## seed-test-user.mjs

Cria (ou recupera/normaliza) o usuário de teste padrão do Prumo para login
rápido em dev/QA — sem precisar de e-mail real e sem o ritual de confirmação.

### Credenciais geradas

| Campo | Valor |
|---|---|
| E-mail | `teste@prumo.dev` |
| Senha | `Prumo2026!` |
| Empresa | `Construtora Teste` |
| Plano | `free` |
| Papel | `admin` (vínculo ativo) |

### Como rodar

Pré-requisitos: `.env.local` na raiz do projeto com:

- `NEXT_PUBLIC_SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

(Ver `.env.example`. O hook `custom_access_token_hook` precisa estar
habilitado no dashboard — ver `supabase/README.md` §4.)

```bash
# direto
node --env-file=.env.local scripts/dev/seed-test-user.mjs

# ou pelo npm script
npm run dev:seed-test-user
```

O script é **idempotente**: rodar várias vezes não duplica nada. Se o
usuário já existe, ele apenas:

1. reseta a senha para `Prumo2026!`,
2. confirma o e-mail (caso estivesse pendente),
3. garante que o vínculo `tenant_members` está `role=admin status=active`.

### Como usar no app

1. Suba o dev: `npm run dev`.
2. Acesse `http://localhost:3000/login`.
3. Clique em **"[dev] Entrar como usuário de teste"** (o botão só aparece
   quando `NODE_ENV === 'development'`).
4. Ou preencha manualmente com as credenciais acima.

### Segurança

- O botão "[dev]" só renderiza em `NODE_ENV === 'development'`. Em build de
  produção, ele desaparece.
- O script usa `SUPABASE_SERVICE_ROLE_KEY`, que **nunca** deve ir pro
  browser. Por isso o script roda só no terminal.
- `teste@prumo.dev` é fictício e **não deve** ser usado em ambientes reais.
- A senha está hardcoded por design: facilita QA e e2e, e o usuário é
  isolado em um tenant próprio ("Construtora Teste"), sem visibilidade
  sobre dados de outros tenants (RLS por `tenant_id`).
