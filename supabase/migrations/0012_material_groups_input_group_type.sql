-- Prumo — material_groups: coluna input_group_type
-- Sub-bloco 3.5 (fix) do Bloco 3.
--
-- Problema: material_groups não tinha como mapear seu grupo para o enum
-- input_group_type usado em activity_inputs.group_type. Isso fazia com
-- que materiais de "Mão de Obra" fossem registrados como group_type
-- 'material' na composição da atividade, quebrando o breakdown de custos.
--
-- Solução: adicionar coluna input_group_type e fazer backfill nos 4
-- grupos padrão pelo nome (case-insensitive). Novos grupos criados pelo
-- tenant ficam com default 'material' até o usuário editar.
--
-- Também atualiza seed_tenant_defaults para que novos tenants recebam
-- os grupos com input_group_type correto desde o cadastro.

-- =====================================================================
-- 1. Adiciona coluna
-- =====================================================================

alter table public.material_groups
  add column if not exists input_group_type public.input_group_type
    not null default 'material';

-- =====================================================================
-- 2. Backfill para tenants já existentes (match pelo nome padronizado)
-- =====================================================================

update public.material_groups
   set input_group_type = 'labor'
 where lower(name) in ('mão de obra', 'mao de obra', 'mão-de-obra', 'mo');

update public.material_groups
   set input_group_type = 'equipment'
 where lower(name) in ('equipamento', 'equipamentos', 'equip');

update public.material_groups
   set input_group_type = 'other'
 where lower(name) in ('outros', 'outro', 'other');

-- Grupos com nome 'material' já ficam corretos pelo default 'material'.

-- =====================================================================
-- 3. Atualiza seed_tenant_defaults para incluir input_group_type
-- =====================================================================
-- CREATE OR REPLACE: redefine a função por completo.
-- Assinatura preservada — callers não mudam.

create or replace function public.seed_tenant_defaults(p_tenant_id uuid)
returns void
language plpgsql
as $$
begin
  -- ===================================================================
  -- Fases padrão (5)
  -- ===================================================================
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

  -- ===================================================================
  -- Categorias padrão (16)
  -- ===================================================================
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

  -- ===================================================================
  -- Unidades padrão (13, is_system=true)
  -- ===================================================================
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

  -- ===================================================================
  -- Grupos de materiais padrão (4) — com input_group_type correto
  -- ===================================================================
  insert into public.material_groups
         (tenant_id, name, input_group_type, order_index, active)
  select p_tenant_id, x.name, x.gtype::public.input_group_type, x.ord, true
    from (values
      ('Material',    'material',   1),
      ('Mão de Obra', 'labor',      2),
      ('Equipamento', 'equipment',  3),
      ('Outros',      'other',      4)
    ) as x(name, gtype, ord)
   where not exists (
     select 1 from public.material_groups g
      where g.tenant_id = p_tenant_id and lower(g.name) = lower(x.name)
   );
end;
$$;

grant execute on function public.seed_tenant_defaults(uuid)
  to service_role, authenticated;
