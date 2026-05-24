import { redirect } from 'next/navigation';

/**
 * /atividades/nova foi consolidada em modal aberto a partir de /atividades
 * (UX de SaaS moderno). Mantemos a rota como redirect para preservar
 * compatibilidade com deep links existentes.
 */
export default function NewActivityRedirect() {
  redirect('/atividades');
}
