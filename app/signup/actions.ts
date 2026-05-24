'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';

import { createAdminClient } from '@/lib/supabase/admin';
import { createClient as createServerSupabaseClient } from '@/lib/supabase/server';
import type { Plan } from '@/lib/types/database';

/**
 * O signup sempre cria o tenant no plano Free.
 * O upgrade acontece de forma contextual quando o usuário esbarra em
 * um limite (ex.: criar a 2ª obra), pelo módulo de billing (sub-blocos
 * futuros) — não pelo signup. Reduz fricção no cadastro e
 * maximiza upgrades naturais.
 */
const signupSchema = z.object({
  fullName: z.string().trim().min(2, 'Informe seu nome completo.'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Informe um e-mail válido (ex.: voce@empresa.com.br).'),
  password: z
    .string()
    .min(8, 'A senha precisa ter ao menos 8 caracteres.'),
  companyName: z
    .string()
    .trim()
    .min(2, 'Informe o nome da sua construtora.'),
});

export type SignupActionResult = {
  error?: string;
  fieldErrors?: Partial<Record<keyof z.infer<typeof signupSchema>, string>>;
};

/**
 * Cadastra o "master" (administrador da construtora) e:
 *  1. Cria o usuário no Supabase Auth (e-mail de confirmação é enviado).
 *  2. Cria o tenant.
 *  3. Cria o tenant_member ligando user ↔ tenant como admin.
 *
 * Se qualquer passo entre 2 e 3 falhar, faz rollback dos passos anteriores
 * para não deixar lixo no banco/auth.
 *
 * Em sucesso, redireciona para `/auth/check-email`. Para planos pagos,
 * marca `plan_status='suspended'` até o webhook Hotmart confirmar (1.7).
 */
export async function signupMasterAction(
  _prevState: SignupActionResult | null,
  formData: FormData,
): Promise<SignupActionResult> {
  const raw = Object.fromEntries(formData);
  const parsed = signupSchema.safeParse(raw);

  if (!parsed.success) {
    const fieldErrors = parsed.error.flatten().fieldErrors;
    return {
      fieldErrors: Object.fromEntries(
        Object.entries(fieldErrors).map(([k, v]) => [k, v?.[0] ?? '']),
      ) as SignupActionResult['fieldErrors'],
    };
  }

  const data = parsed.data;
  const supabase = createServerSupabaseClient();

  const headersList = headers();
  const origin =
    headersList.get('origin') ??
    headersList.get('referer') ??
    'http://localhost:3000';

  // 1. Auth: cria user + dispara e-mail de confirmação
  const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
    email: data.email,
    password: data.password,
    options: {
      emailRedirectTo: `${origin.replace(/\/+$/, '')}/auth/callback`,
      data: { full_name: data.fullName },
    },
  });

  if (signUpErr) {
    const msg = signUpErr.message.toLowerCase();
    if (msg.includes('already registered') || msg.includes('already exists')) {
      return {
        error:
          'Já existe uma conta com esse e-mail. Tente fazer login ou usar a opção de recuperar senha.',
      };
    }
    return {
      error: 'Não foi possível criar a conta agora. Tente novamente.',
    };
  }

  if (!signUpData.user) {
    return { error: 'Resposta inesperada do Supabase. Tente novamente.' };
  }

  const userId = signUpData.user.id;
  const admin = createAdminClient();

  // 2. tenant (sempre nasce no Free; upgrade é contextual depois)
  const { data: tenant, error: tenantErr } = await admin
    .from('tenants')
    .insert({
      name: data.companyName,
      plan: 'free' as Plan,
      plan_status: 'active',
      email: data.email,
    })
    .select('id')
    .single();

  if (tenantErr || !tenant) {
    // rollback: apaga o usuário recém-criado
    await admin.auth.admin.deleteUser(userId);
    return {
      error:
        'Não foi possível criar a empresa. Tente novamente em alguns instantes.',
    };
  }

  // 3. tenant_members
  const { error: memberErr } = await admin.from('tenant_members').insert({
    tenant_id: tenant.id,
    user_id: userId,
    role: 'admin',
    status: 'active',
    access_all_works: true,
  });

  if (memberErr) {
    // rollback duplo
    await admin.from('tenants').delete().eq('id', tenant.id);
    await admin.auth.admin.deleteUser(userId);
    return {
      error:
        'Não foi possível vincular o administrador à empresa. Tente novamente.',
    };
  }

  // 4. Defaults do tenant (5 fases / 16 categorias / 13 unidades).
  // Best-effort: a conta já está criada, o usuário consegue entrar.
  // Se falhar aqui, "Restaurar padrões" (UI futura) ou o backfill
  // manual `select seed_tenant_defaults(...)` resolvem depois.
  const { error: seedErr } = await admin.rpc('seed_tenant_defaults', {
    p_tenant_id: tenant.id,
  });
  if (seedErr) {
    console.warn(
      `[signup] Falha ao popular defaults do tenant ${tenant.id}: ${seedErr.message}`,
    );
  }

  redirect(
    `/auth/check-email?email=${encodeURIComponent(data.email)}`,
  );
}

/**
 * Reenvia o e-mail de confirmação. Usado em /auth/check-email e em /login
 * quando o usuário aparece como não-confirmado.
 */
export async function resendConfirmationAction(
  _prev: { error?: string; ok?: boolean } | null,
  formData: FormData,
): Promise<{ error?: string; ok?: boolean }> {
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  if (!email) return { error: 'Informe o e-mail.' };

  const supabase = createServerSupabaseClient();
  const origin =
    headers().get('origin') ??
    headers().get('referer') ??
    'http://localhost:3000';

  const { error } = await supabase.auth.resend({
    type: 'signup',
    email,
    options: {
      emailRedirectTo: `${origin.replace(/\/+$/, '')}/auth/callback`,
    },
  });

  if (error) {
    return { error: 'Não foi possível reenviar agora. Tente novamente.' };
  }
  return { ok: true };
}

