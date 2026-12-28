import { PRO_ACCESS_DAYS, readEnv } from '../../server/env';
import { verifyPaystackPayment } from '../../server/paystack';
import { getUserFromToken, grantPro } from '../../server/supabase';

export const config = { runtime: 'edge' };

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const bearerToken = (request: Request): string | null => {
  const header = request.headers.get('authorization') ?? '';
  return header.startsWith('Bearer ') ? header.slice('Bearer '.length) : null;
};

// Called by the browser after the Paystack popup reports success.
// Confirms the payment with Paystack and links Pro access to the signed-in account.
export default async function handler(request: Request): Promise<Response> {
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const accessToken = bearerToken(request);
  const user = accessToken ? await getUserFromToken(accessToken) : null;
  if (!user) return json({ error: 'Sign in to unlock Pro' }, 401);

  const body: unknown = await request.json().catch(() => null);
  const reference = typeof body === 'object' && body !== null && 'reference' in body ? body.reference : undefined;
  if (typeof reference !== 'string' || reference.length === 0 || reference.length > 100) {
    return json({ error: 'Invalid payment reference' }, 400);
  }

  const payment = await verifyPaystackPayment(reference, readEnv('PAYSTACK_SECRET_KEY'));
  if (!payment || payment.status !== 'success') {
    return json({ error: 'Payment not confirmed' }, 402);
  }

  // The amount and currency must match the Pro price, so a cheaper payment can't unlock access.
  const expectedAmount = Number(readEnv('PRO_PRICE_KOBO'));
  const expectedCurrency = readEnv('PRO_CURRENCY', 'NGN');
  if (payment.amount < expectedAmount || payment.currency !== expectedCurrency) {
    return json({ error: 'Payment does not match the Pro price' }, 402);
  }

  const expiresAt = new Date(Date.now() + PRO_ACCESS_DAYS * 24 * 60 * 60 * 1000);
  const granted = await grantPro(user.id, payment.reference, expiresAt);
  if (!granted) return json({ error: 'This payment is already linked to an account' }, 409);

  return json({ expiresAt: Math.floor(expiresAt.getTime() / 1000) });
}
