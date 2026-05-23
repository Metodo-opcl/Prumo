# Política De Deploy / Publicação

Aplica-se a qualquer publicação que afete um ambiente externo (staging,
preview, produção). Complementa `ENGINEERING_WORKFLOW.md`.

---

## Princípios

1. **Produção sai apenas da branch estável oficial** (`main` ou tag
   derivada de `main`). Nunca de branch de feature, hotfix em andamento,
   integração ou experimental.
2. **Staging / preview** pode sair de PR aberto (ambientes de preview por
   PR) ou de branches dedicadas (`release/*`).
3. **Deploy de produção requer autorização explícita** do responsável
   designado.
4. **Smoke test pós-deploy é obrigatório.** Sem smoke test, o deploy é
   considerado não validado.
5. **Rollback documentado antes do deploy.** Sem plano de rollback, não
   se deploya.
6. **Segredos por nome, nunca por valor.** Em PR, issue, commit, log ou
   docs.

---

## Pré-Deploy: Checklist

- [ ] Branch é `main` (ou tag criada a partir de `main`).
- [ ] CI verde no commit que será publicado.
- [ ] Mudanças sensíveis (banco/infra/integrações externas) revisadas em
      PR separado, **mergeadas antes** ou coordenadas na mesma janela.
- [ ] Janela de deploy combinada (se aplicável).
- [ ] Plano de rollback presente: comando ou procedimento, tempo
      estimado, responsável.
- [ ] Smoke test definido e pronto para executar.
- [ ] Autorização explícita registrada (issue/PR comment, ticket, log).
- [ ] Comunicação prévia para stakeholders, quando aplicável.

## Deploy

- O deploy é disparado apenas pelo responsável autorizado.
- Operações destrutivas (drop, truncate, ALTER em produção) exigem PR
  específico e revisão extra.
- Variáveis de ambiente novas são introduzidas em PR separado, com seus
  nomes documentados (sem valores).
- Feature flags devem ter rollout escalonado e plano de desligamento.

## Pós-Deploy: Checklist

- [ ] Smoke test executado com sucesso (ver `docs/smoke-tests.md`).
- [ ] Logs e métricas monitorados por janela mínima definida (sugestão:
      30 min para mudanças pequenas, 2h para mudanças de risco).
- [ ] Sem regressão observada nos fluxos críticos.
- [ ] Comunicação para stakeholders, quando aplicável.
- [ ] Issues residuais registradas como follow-up.

---

## Mudanças Em Banco

Migrations seguem regras adicionais:

1. **Reversíveis sempre que possível.** Toda migration deve ter `up` e
   `down` (ou equivalente). Quando irreversível, documentar no PR e
   coletar autorização explícita.
2. **Compatibilidade com versão atual em produção.**
   - Adicionar colunas `NOT NULL` exige default ou backfill antes da
     constraint.
   - Renomear coluna exige duas fases (add new + dual-write + remove
     old) salvo em downtime planejado.
3. **Backup recente disponível** antes de migrations destrutivas.
4. **Janela de manutenção** quando o tempo de execução for relevante.

## Mudanças Em Infraestrutura

- Mudanças em Terraform / IaC seguem PR + revisão + `plan` anexado.
- `apply` em produção requer autorização explícita.
- Recursos em "preview" ou "experimental" devem ter TTL ou owner para
  evitar lixo eterno.

## Mudanças Em Configuração Externa

- Variáveis de ambiente, secrets, feature flags e configs externas são
  **listadas por nome no PR**, nunca por valor.
- Mudanças coordenadas com o time de operações quando necessárias.
- Revertibilidade clara: como reverter um valor sem novo deploy?

---

## Hotfix De Produção

- Branch `hotfix/<nome>`, escopo mínimo.
- PR obrigatório, revisão obrigatória, CI verde.
- Mesmo o hotfix passa por este checklist (pré, durante, pós).
- Pós-incidente: registrar causa raiz e ação preventiva em
  `docs/incidents/` (a criar quando ocorrer o primeiro incidente).

---

## Rollback

Todo deploy de produção deve ter rollback documentado **antes** do
deploy:

- Comando ou procedimento exato.
- Tempo estimado.
- Responsável durante a janela.
- Dependências: rollback de código vs. rollback de banco vs.
  rollback de config — qual a ordem segura?

Se o rollback envolver dados destrutivos (perda potencial de inserções
ocorridas pós-deploy), documentar a janela aceitável e o procedimento de
reconciliação.

---

## Reaplicação Em Múltiplos Ambientes

Para projetos com mais de um ambiente externo (dev, qa, staging, prod), a
ordem padrão é:

```
PR → preview (auto) → staging (manual) → produção (manual + aprovação)
```

Cada promoção exige smoke test no destino antes do próximo passo. Não
saltar etapas para "ganhar tempo".

---

## O Que Não Fazer

- Publicar uma branch experimental em produção (ainda que "só pra
  testar").
- Aplicar migration manualmente em produção fora do pipeline.
- Editar configuração de produção via console sem registrar mudança.
- Pular smoke test "porque o deploy parecia rápido".
- Usar `--force` em qualquer comando de deploy sem autorização.
- Trocar segredos em produção sem rotacionar nos demais ambientes.
