-- Prumo — Grants (Sub-bloco 1.1)
--
-- Em alguns projetos Supabase (notadamente os que usam as NOVAS chaves
-- `sb_publishable_*` / `sb_secret_*`), os privilégios padrão nas tabelas
-- do schema `public` não são aplicados automaticamente quando criamos
-- novas tabelas via migration. O resultado é HTTP 403
-- "permission denied for table ..." mesmo usando service_role.
--
-- Esta migration garante explicitamente:
--   - service_role : acesso total (continua passando por bypass de RLS).
--   - authenticated: SELECT/INSERT/UPDATE/DELETE — RLS filtra por linha.
--   - anon         : SELECT — RLS bloqueia tabelas que não definem policy
--                    pública (tenants, tenant_members, invitations).
--
-- Também configura ALTER DEFAULT PRIVILEGES para que futuras tabelas
-- criadas neste schema herdem esses grants.

-- =====================================================================
-- USAGE no schema (sem isso, nem dá pra "olhar" o schema)
-- =====================================================================

grant usage on schema public to anon, authenticated, service_role;

-- =====================================================================
-- Grants em tabelas existentes
-- =====================================================================

grant all on all tables    in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant all on all functions in schema public to service_role;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

grant select on all tables in schema public to anon;
grant usage, select on all sequences in schema public to anon;

-- =====================================================================
-- Default privileges (para futuras tabelas)
-- =====================================================================

alter default privileges in schema public
  grant all on tables to service_role;

alter default privileges in schema public
  grant all on sequences to service_role;

alter default privileges in schema public
  grant all on functions to service_role;

alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;

alter default privileges in schema public
  grant usage, select on sequences to authenticated;

alter default privileges in schema public
  grant select on tables to anon;

alter default privileges in schema public
  grant usage, select on sequences to anon;
