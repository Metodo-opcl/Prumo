#!/usr/bin/env node
/**
 * Seed do usuário de teste do Prumo (dev/QA).
 *
 * Executar:
 *   node --env-file=.env.local scripts/dev/seed-test-user.mjs
 *   # ou
 *   npm run dev:seed-test-user
 *
 * Cria (ou recupera) o usuário teste@prumo.dev com senha Prumo2026!,
 * confirma o e-mail automaticamente e garante um tenant "Construtora
 * Teste" com o usuário como admin ativo. Idempotente — pode rodar
 * várias vezes.
 *
 * NÃO USAR EM PRODUÇÃO. Esse usuário existe só para login rápido
 * em dev/QA. O bloco de login do app só mostra o botão "[dev] Entrar
 * como usuário de teste" quando NODE_ENV === 'development'.
 *
 * Pré-requisito: .env.local com NEXT_PUBLIC_SUPABASE_URL e
 * SUPABASE_SERVICE_ROLE_KEY preenchidos.
 */

import { createClient } from '@supabase/supabase-js';

const TEST_USER = {
  email: 'teste@prumo.dev',
  password: 'Prumo2026!',
  fullName: 'Usuário Teste',
  companyName: 'Construtora Teste',
};

function required(name) {
  const v = process.env[name];
  if (!v || v.trim() === '') {
    console.error(`\n✘ Variável de ambiente ausente: ${name}`);
    console.error('  Preencha em .env.local (veja .env.example) ou exporte no shell.');
    console.error('  Comando recomendado:');
    console.error('    node --env-file=.env.local scripts/dev/seed-test-user.mjs\n');
    process.exit(1);
  }
  return v;
}

async function main() {
  const supabase = createClient(
    required('NEXT_PUBLIC_SUPABASE_URL'),
    required('SUPABASE_SERVICE_ROLE_KEY'),
    { auth: { autoRefreshToken: false, persistSession: false } },
  );

  console.log('→ Procurando usuário existente...');
  const { data: list, error: listErr } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  if (listErr) {
    console.error('✘ Falha ao listar usuários:', listErr.message);
    process.exit(1);
  }

  let user = list.users.find((u) => u.email === TEST_USER.email) ?? null;

  if (user) {
    console.log(`✓ Usuário já existe (id ${user.id}). Normalizando...`);
    const { data: upd, error: updErr } = await supabase.auth.admin.updateUserById(
      user.id,
      {
        password: TEST_USER.password,
        email_confirm: true,
        user_metadata: { full_name: TEST_USER.fullName },
      },
    );
    if (updErr) {
      console.error('✘ Falha ao atualizar usuário:', updErr.message);
      process.exit(1);
    }
    user = upd.user;
  } else {
    console.log('→ Criando usuário...');
    const { data: cre, error: creErr } = await supabase.auth.admin.createUser({
      email: TEST_USER.email,
      password: TEST_USER.password,
      email_confirm: true,
      user_metadata: { full_name: TEST_USER.fullName },
    });
    if (creErr) {
      console.error('✘ Falha ao criar usuário:', creErr.message);
      process.exit(1);
    }
    user = cre.user;
    console.log(`✓ Usuário criado (id ${user.id}).`);
  }

  console.log('→ Verificando vínculo com tenant...');
  const { data: member, error: memberErr } = await supabase
    .from('tenant_members')
    .select('id, tenant_id, status, role')
    .eq('user_id', user.id)
    .maybeSingle();

  if (memberErr) {
    console.error('✘ Falha ao consultar tenant_members:', memberErr.message);
    process.exit(1);
  }

  let tenantId = member?.tenant_id ?? null;

  if (!tenantId) {
    console.log('→ Criando tenant "Construtora Teste"...');
    const { data: tenant, error: tenantErr } = await supabase
      .from('tenants')
      .insert({
        name: TEST_USER.companyName,
        plan: 'free',
        plan_status: 'active',
        email: TEST_USER.email,
      })
      .select('id')
      .single();
    if (tenantErr || !tenant) {
      console.error('✘ Falha ao criar tenant:', tenantErr?.message);
      process.exit(1);
    }
    tenantId = tenant.id;

    const { error: insMemberErr } = await supabase.from('tenant_members').insert({
      tenant_id: tenantId,
      user_id: user.id,
      role: 'admin',
      status: 'active',
      access_all_works: true,
    });
    if (insMemberErr) {
      console.error('✘ Falha ao vincular member:', insMemberErr.message);
      process.exit(1);
    }
    console.log(`✓ Tenant criado (id ${tenantId}) e usuário vinculado como admin.`);
  } else {
    console.log(
      `✓ Vínculo já existe (tenant ${tenantId}, role ${member.role}, status ${member.status}).`,
    );
    if (member.status !== 'active' || member.role !== 'admin') {
      const { error: updMemberErr } = await supabase
        .from('tenant_members')
        .update({ role: 'admin', status: 'active' })
        .eq('id', member.id);
      if (updMemberErr) {
        console.error('✘ Falha ao normalizar member:', updMemberErr.message);
        process.exit(1);
      }
      console.log('  → atualizado para admin/active.');
    }
  }

  console.log(
    '→ Garantindo defaults do tenant (5 fases / 16 categorias / 13 unidades)...',
  );
  const { error: seedErr } = await supabase.rpc('seed_tenant_defaults', {
    p_tenant_id: tenantId,
  });
  if (seedErr) {
    console.warn('⚠ Falha ao popular defaults:', seedErr.message);
    console.warn('  (não bloqueia — o login continua funcionando)');
    console.warn('  Para tentar de novo manualmente no SQL Editor:');
    console.warn(`    select public.seed_tenant_defaults('${tenantId}');`);
  } else {
    console.log('✓ Defaults garantidos (idempotente).');
  }

  console.log('');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(' Pronto. Use para login (em dev):');
  console.log(`   E-mail: ${TEST_USER.email}`);
  console.log(`   Senha:  ${TEST_USER.password}`);
  console.log(' Ou clique em "[dev] Entrar como usuário de teste" no /login.');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
}

main().catch((e) => {
  console.error('✘ Erro inesperado:', e);
  process.exit(1);
});
