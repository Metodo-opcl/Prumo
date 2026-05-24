-- Prumo — seed_tenant_defaults estendido (material_groups)
-- Sub-bloco 3.2 do Bloco 3.
--
-- Adiciona os 4 grupos padrao de materiais (Material, Mao de Obra,
-- Equipamento, Outros) ao seed_tenant_defaults. CREATE OR REPLACE
-- redefine a funcao por completo — esta migration eh o novo
-- source-of-truth do corpo da funcao. Ver 0007 para historico.
--
-- Assinatura preservada (p_tenant_id uuid), entao callers nao mudam:
--   - app/signup/actions.ts:150
--   - scripts/dev/seed-test-user.mjs:158
--
-- Continua idempotente: cada INSERT eh guardado por WHERE NOT EXISTS.
-- Backfill para tenants ja existentes (manual, ad-hoc):
--   select public.seed_tenant_defaults(id) from public.tenants;
-- Roda os 4 blocos abaixo; os 3 primeiros viram no-op porque os dados
-- ja existem (idempotencia), so o bloco de grupos eh efetivo no
-- backfill.

create or replace function public.seed_tenant_defaults(p_tenant_id uuid)
returns void
language plpgsql
as $$
begin
  -- =====================================================================
  -- Fases padrao (5)
  -- =====================================================================
  insert into public.phases (tenant_id, name, order_index, active)
  select p_tenant_id, x.name, x.ord, true
    from (values
      ('Obra Bruta',         1),
      ('Obra Fina',          2),
      ('Piscina',            3),
      ('Obra Externa',       4),
      ('Obra Fina Externa',  5)
    ) as x(name, ord)
   where not exists (
     select 1 from public.phases p
      where p.tenant_id = p_tenant_id and p.name = x.name
   );

  -- =====================================================================
  -- Categorias padrao (16)
  -- =====================================================================
  insert into public.activity_categories (tenant_id, name, order_index, active)
  select p_tenant_id, x.name, x.ord, true
    from (values
      ('Serviços Técnicos e Administrativos',                  1),
      ('Serviços Preliminares',                                2),
      ('Instalações Preliminares (Demolição)',                 3),
      ('Fundação',                                             4),
      ('Estrutura',                                            5),
      ('Cobertura',                                            6),
      ('Divisórias Internas e Externas',                       7),
      ('Infra de Instalações Hidrossanitárias e Gás',          8),
      ('Infra de Instalações Elétricas',                       9),
      ('Regularizações',                                      10),
      ('Contrapiso',                                          11),
      ('Forro de Gesso',                                      12),
      ('Impermeabilização',                                   13),
      ('Assentamento de Piso e Revestimento',                 14),
      ('Pintura',                                             15),
      ('Acabamentos Finais',                                  16)
    ) as x(name, ord)
   where not exists (
     select 1 from public.activity_categories c
      where c.tenant_id = p_tenant_id and c.name = x.name
   );

  -- =====================================================================
  -- Unidades padrao (13, is_system=true)
  -- =====================================================================
  -- L (litro) e Lt (lata) sao distintos, conforme spec do Bloco 2.
  insert into public.units (tenant_id, abbreviation, name, is_system)
  select p_tenant_id, x.abbr, x.full_name, true
    from (values
      ('m²',  'metro quadrado'),
      ('m³',  'metro cúbico'),
      ('m',   'metro'),
      ('un',  'unidade'),
      ('kg',  'quilograma'),
      ('vb',  'verba'),
      ('pç',  'peça'),
      ('cj',  'conjunto'),
      ('sc',  'saco'),
      ('L',   'litro'),
      ('h',   'hora'),
      ('dia', 'dia'),
      ('Lt',  'lata')
    ) as x(abbr, full_name)
   where not exists (
     select 1 from public.units u
      where u.tenant_id = p_tenant_id
        and lower(u.abbreviation) = lower(x.abbr)
   );

  -- =====================================================================
  -- Grupos de materiais padrao (4) — NOVO no Bloco 3
  -- =====================================================================
  -- Editaveis pelo tenant em /configuracoes/grupos-materiais. Nomes
  -- intencionalmente em PT-BR (visiveis ao usuario), ao contrario do enum
  -- input_group_type que vive em ingles em activity_inputs.group_type.
  -- O mapeamento entre os dois acontece no momento de vincular material a
  -- atividade (snapshot, sub-bloco 3.10).
  --
  -- Guarda contra duplicacao usa lower(name) para casar com o indice
  -- unico material_groups_tenant_name_unique (case-insensitive).
  insert into public.material_groups (tenant_id, name, order_index, active)
  select p_tenant_id, x.name, x.ord, true
    from (values
      ('Material',     1),
      ('Mão de Obra',  2),
      ('Equipamento',  3),
      ('Outros',       4)
    ) as x(name, ord)
   where not exists (
     select 1 from public.material_groups g
      where g.tenant_id = p_tenant_id and lower(g.name) = lower(x.name)
   );
end;
$$;

grant execute on function public.seed_tenant_defaults(uuid)
  to service_role, authenticated;
