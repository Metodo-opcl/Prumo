import { redirect } from 'next/navigation';

// Mesmo padrao das outras configs (fases/categorias/unidades): a URL
// "/configuracoes/grupos-materiais" continua valida, mas a UI vive como
// aba dentro de /materiais a partir do sub-bloco 3.5.
export default function GruposMateriaisRedirect() {
  redirect('/materiais?tab=grupos');
}
