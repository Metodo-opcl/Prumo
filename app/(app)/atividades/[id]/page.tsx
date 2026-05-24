import { redirect } from 'next/navigation';

/**
 * A edição de atividade vive agora em modal sobreposto a /atividades.
 * Esta rota antiga vira deep-link: /atividades/[id] → /atividades?edit=[id]
 * (preserva URLs antigas e permite compartilhar link para editar).
 */
export default function EditActivityRedirect({
  params,
}: {
  params: { id: string };
}) {
  redirect(`/atividades?edit=${params.id}`);
}
