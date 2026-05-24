import { redirect } from 'next/navigation';

export default function UnitsRedirect() {
  redirect('/atividades?tab=unidades');
}
