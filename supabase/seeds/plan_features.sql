-- Prumo — Seed: plan_features (limites base por plano)
-- Sub-bloco 1.1.
--
-- max_members / max_works = null  →  ilimitado.
-- feature_key = 'base'            →  limites principais do plano.
-- Os limites lidos pelo app vêm desta tabela (não hardcoded no código).

insert into public.plan_features (plan, feature_key, max_members, max_works, enabled) values
  ('free',    'base', 2,    1,    true),
  ('starter', 'base', 6,    3,    true),
  ('silver',  'base', 10,   5,    true),
  ('gold',    'base', null, null, true)
on conflict (plan, feature_key) do nothing;
