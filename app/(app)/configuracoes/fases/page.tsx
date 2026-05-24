import { redirect } from 'next/navigation';

export default function PhasesRedirect() {
  redirect('/atividades?tab=fases');
}
