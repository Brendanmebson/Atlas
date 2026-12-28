import { deleteAuthUser, getUserFromToken } from '../../server/supabase';

export const config = { runtime: 'edge' };

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const bearerToken = (request: Request): string | null => {
  const header = request.headers.get('authorization') ?? '';
  return header.startsWith('Bearer ') ? header.slice('Bearer '.length) : null;
};

// Deletes the signed-in user's account and everything stored against it.
export default async function handler(request: Request): Promise<Response> {
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const accessToken = bearerToken(request);
  const user = accessToken ? await getUserFromToken(accessToken) : null;
  if (!user) return json({ error: 'Sign in to delete your account' }, 401);

  if (!(await deleteAuthUser(user.id))) return json({ error: 'Could not delete the account. Try again.' }, 502);
  return json({ deleted: true });
}
