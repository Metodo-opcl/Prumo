/**
 * cn — concatena classes ignorando falsy.
 * Substituto leve para clsx/classnames sem dependência adicional.
 */
export function cn(
  ...classes: Array<string | boolean | undefined | null>
): string {
  return classes.filter(Boolean).join(' ');
}
