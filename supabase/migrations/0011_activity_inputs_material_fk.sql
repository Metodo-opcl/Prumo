-- Prumo — FK activity_inputs.material_id -> materials(id)
-- Sub-bloco 3.3 do Bloco 3.
--
-- Fecha o vinculo que ficou pendente em 0005 (activity_inputs.material_id
-- nasceu como uuid sem FK porque materials so existia a partir do
-- Bloco 3). Agora que 0008 criou materials, adicionamos a FK.
--
-- IMPORTANTE — divergencia consciente do comentario antigo:
--   O comentario em supabase/migrations/0005_activities_schema.sql:211
--   antecipava `on delete set null`. A decisao foi revertida no
--   sub-bloco 3.0 do Bloco 3 (pendencia f confirmada pelo operador):
--   usamos ON DELETE RESTRICT para casar com a regra de UX
--   "Excluir material em uso nao eh permitido — sugerir inativacao".
--   O DB vira a primeira linha de defesa; a UI mostra mensagem amigavel
--   antes da tentativa.
--
-- Migrations imutaveis por convencao: nao reescrevemos 0005. Quem
-- consultar o comentario stale chega aqui pela referencia cruzada
-- (e os blames apontam pra este arquivo).

-- =====================================================================
-- Sanity check / cleanup antes do ALTER
-- =====================================================================
-- Em ambientes que rodaram smoke do Bloco 2, activity_inputs.material_id
-- pode ter UUIDs arbitrarios (cadastro manual aceitava qualquer valor).
-- Em prod isso deve ser no-op. Em dev/worktree pode haver linhas a
-- limpar para a FK aceitar.
update public.activity_inputs ai
   set material_id = null
 where ai.material_id is not null
   and not exists (
     select 1 from public.materials m where m.id = ai.material_id
   );

-- =====================================================================
-- FK
-- =====================================================================
-- Drop defensivo: idempotencia caso a migration rode de novo apos um
-- ALTER manual de teste.
alter table public.activity_inputs
  drop constraint if exists activity_inputs_material_id_fkey;

alter table public.activity_inputs
  add constraint activity_inputs_material_id_fkey
  foreign key (material_id) references public.materials(id)
  on delete restrict;

-- Indice para o lookup reverso "quais activity_inputs apontam para este
-- material" — usado pela coluna "Usado em" (sub-bloco 3.7) e pela
-- mensagem "X atividades usam este material" antes do delete (3.6).
create index if not exists activity_inputs_material_idx
  on public.activity_inputs (material_id)
  where material_id is not null;
