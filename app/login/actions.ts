'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';

import { createClient } from '@/lib/supabase/server';

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Informe um e-mail válido (ex.: voce@empresa.com.br).'),
  password: z.string().min(1, 'Informe sua senha.'),
});

export type LoginActionResult = {
  error?: string;
  fieldErrors?: {
    email?: string;
    password?: string;
  };
};

/**
 * Faz signin com e-mail e senha. Em sucesso, redireciona para `?next`
 * (se for uma rota interna segura) ou para `/atividades`.
 *
 * Não vaza se o usuário existe — qualquer credencial inválida cai no
 * mesmo "E-mail ou senha incorretos.".
 */
export async function loginAction(
  _prev: LoginActionResult | null,
  formData: FormData,
): Promise<LoginActionResult> {
  const raw = {
    email: formData.get('email'),
    password: formData.get('password'),
  };
  const parsed = loginSchema.safeParse(raw);

  if (!parsed.success) {
    const fe = parsed.error.flatten().fieldErrors;
    return {
      fieldErrors: {
        email: fe.email?.[0],
        password: fe.password?.[0],
      },
    };
  }

  const supabase = createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes('email not confirmed')) {
      return {
        error:
          'Confirme seu e-mail antes de entrar. Verifique sua caixa de entrada.',
      };
    }
    if (msg.includes('invalid login credentials')) {
      return { error: 'E-mail ou senha incorretos.' };
    }
    return { error: 'Não foi possível entrar agora. Tente novamente.' };
  }

  const rawNext = String(formData.get('next') ?? '').trim();
  // Só aceita next se for rota interna ("/algo"), evita open-redirect via "//x".
  const safeNext =
    rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/atividades';

  redirect(safeNext);
}
