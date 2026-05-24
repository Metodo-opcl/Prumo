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

const PT_STOPWORDS = new Set([
  'a', 'o', 'as', 'os', 'e', 'de', 'da', 'do', 'das', 'dos',
  'em', 'no', 'na', 'nos', 'nas', 'com', 'sem', 'por', 'para',
  'um', 'uma', 'uns', 'umas',
]);

/**
 * Gera um codigo automatico a partir do nome da atividade:
 * - tira acentos, uppercase, divide em palavras
 * - ignora stopwords PT (de, da, com, etc.)
 * - pega a primeira letra de ate 4 palavras significativas
 * - sufixo numerico `-NNN` incremental, garantindo unicidade em `existingCodes`
 *
 * Exemplos:
 *   "Pintura interna 2 demãos"     -> "PI2D-001"
 *   "Contrapiso de regularização"  -> "CR-001"
 *   "Estrutura em concreto armado" -> "ECA-001"
 */
export function generateActivityCode(
  name: string,
  existingCodes: Iterable<string>,
): string {
  const stripped = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase();

  const words = stripped
    .split(/\s+/)
    .filter((w) => w.length > 0)
    .filter((w) => !PT_STOPWORDS.has(w.toLowerCase()));

  let prefix = words.slice(0, 4).map((w) => w[0]).join('');
  if (prefix.length < 2) {
    prefix = (words[0] ?? 'ATV').slice(0, 3);
  }
  prefix = prefix.replace(/[^A-Z0-9]/g, '');
  if (prefix.length === 0) prefix = 'ATV';

  const existing = new Set(existingCodes);
  for (let i = 1; i < 10000; i++) {
    const candidate = `${prefix}-${String(i).padStart(3, '0')}`;
    if (!existing.has(candidate)) return candidate;
  }
  return `${prefix}-${Date.now()}`;
}
