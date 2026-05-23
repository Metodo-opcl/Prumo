/**
 * Variáveis de ambiente da aplicação Prumo.
 *
 * - `env.public.*` é seguro no browser (Next.js inlinea NEXT_PUBLIC_* no bundle).
 * - `env.server.*` só pode ser usado no servidor; importar em um Client
 *   Component vaza segredo.
 *
 * As funções são lazy: o erro só aparece quando a variável for realmente
 * necessária. Isso permite que o app builde mesmo com .env incompleto,
 * desde que o código que precisa daquela variável não seja executado.
 */

function required(name: string): string {
  const v = process.env[name];
  if (!v || v.trim() === '') {
    throw new Error(
      `Variável de ambiente ausente: ${name}. ` +
        `Veja .env.example e supabase/README.md.`,
    );
  }
  return v;
}

function optional(name: string): string | undefined {
  const v = process.env[name];
  return v && v.trim() !== '' ? v : undefined;
}

export const env = {
  public: {
    supabaseUrl: () => required('NEXT_PUBLIC_SUPABASE_URL'),
    supabaseAnonKey: () => required('NEXT_PUBLIC_SUPABASE_ANON_KEY'),
  },
  server: {
    supabaseServiceRoleKey: () => required('SUPABASE_SERVICE_ROLE_KEY'),
    resendApiKey: () => optional('RESEND_API_KEY'),
    resendFromEmail: () => optional('RESEND_FROM_EMAIL'),
    hotmartHottok: () => optional('HOTMART_HOTTOK'),
    hotmartCheckoutUrl: (plan: 'starter' | 'silver' | 'gold') =>
      optional(`HOTMART_CHECKOUT_URL_${plan.toUpperCase()}`),
  },
} as const;
