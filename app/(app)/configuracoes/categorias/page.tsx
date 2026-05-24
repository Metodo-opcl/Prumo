import { redirect } from 'next/navigation';

export default function CategoriesRedirect() {
  redirect('/atividades?tab=categorias');
}
