-- Prumo — seed_tenant_defaults
-- Sub-bloco 2.3 do Bloco 2.
--
-- Funcao chamada pelo signup do master (app/signup/actions.ts) logo apos
-- criar o tenant + tenant_members. Popula:
--   - 5 fases padrao
--   - 16 categorias padrao
--   - 13 unidades padrao (is_system=true)
--
-- Idempotente por design: cada INSERT eh guardado por WHERE NOT EXISTS,
-- nao duplica e nao revive o que o tenant tenha apagado depois.
--
-- Pode ser chamada via service_role (bypass RLS, fluxo de signup) OU por
-- um tenant admin (passa pelas policies *_admin_write da 0006).
--
-- Backfill para tenants ja existentes (manual, ad-hoc):
--   select public.seed_tenant_defaults(id) from public.tenants;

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
end;
$$;

-- service_role chama no signup; authenticated chamara via futura UI
-- "Restaurar padroes" (refinamento posterior).
grant execute on function public.seed_tenant_defaults(uuid)
  to service_role, authenticated;
