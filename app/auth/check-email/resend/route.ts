import { redirect } from 'next/navigation';

import { resendConfirmationAction } from '@/app/signup/actions';

/**
 * Endpoint POST para reenvio de confirmação. Espera `email` no form-data
 * e redireciona de volta para /auth/check-email com um query param
 * indicando o resultado.
 */
export async function POST(request: Request) {
  const formData = await request.formData();
  const result = await resendConfirmationAction(null, formData);

  const email = String(formData.get('email') ?? '');
  const status = result.ok ? 'sent' : 'fail';
  redirect(
    `/auth/check-email?email=${encodeURIComponent(email)}&resent=${status}`,
  );
}
