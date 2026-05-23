import 'server-only';

import { env } from '@/lib/env';

/**
 * URL de checkout Hotmart para um plano pago. Retorna null se a env
 * `HOTMART_CHECKOUT_URL_<PLAN>` não estiver configurada — o frontend
 * pode então mostrar uma mensagem "checkout em configuração" ao invés
 * de quebrar.
 */
export function hotmartCheckoutFor(
  plan: 'starter' | 'silver' | 'gold',
): string | null {
  return env.server.hotmartCheckoutUrl(plan) ?? null;
}
