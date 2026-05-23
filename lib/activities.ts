import type { Activity } from '@/lib/types/database';

export type EffectiveIndex = {
  value: number | null;
  status: 'manual' | 'auto' | 'waiting';
};

/**
 * Retorna o indice efetivo de produtividade segundo o "modo + amostragem":
 * - manual                    -> usa productivity_manual.
 * - auto, sample_count >= 3   -> usa productivity_calculated.
 * - auto, sample_count <  3   -> "aguardando dados".
 *
 * No Bloco 2 nao ha daily_production_logs ainda (Bloco 4), entao no modo
 * auto sample_count e sempre 0 — o front mostra a badge "aguardando dados".
 */
export function computeEffectiveIndex(a: Activity): EffectiveIndex {
  if (a.productivity_mode === 'manual') {
    return { value: a.productivity_manual ?? null, status: 'manual' };
  }
  if (a.productivity_sample_count >= 3 && a.productivity_calculated != null) {
    return { value: a.productivity_calculated, status: 'auto' };
  }
  return { value: null, status: 'waiting' };
}

/**
 * Gera um codigo novo para uma copia (sufixo `-COPIA`, depois -2, -3, ...).
 * Usa o conjunto de codigos existentes do tenant para evitar colisao.
 */
export function suggestDuplicateCode(
  existingCodes: string[],
  original: string,
): string {
  const base = `${original}-COPIA`;
  const set = new Set(existingCodes);
  if (!set.has(base)) return base;
  for (let i = 2; i < 1000; i++) {
    const candidate = `${base}-${i}`;
    if (!set.has(candidate)) return candidate;
  }
  return `${base}-${Date.now()}`;
}

export function suggestDuplicateName(original: string): string {
  return `${original} (cópia)`;
}
