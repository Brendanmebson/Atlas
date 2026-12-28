import { PAID_COMPUTE } from '../../server/paidTools';
import { hasActivePro, getUserFromToken } from '../../server/supabase';
import type { ToolInputs } from '../../src/tools/types';

export const config = { runtime: 'edge' };

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const bearerToken = (request: Request): string | null => {
  const header = request.headers.get('authorization') ?? '';
  return header.startsWith('Bearer ') ? header.slice('Bearer '.length) : null;
};

// Runs a Pro tool for a signed-in user with active Pro access. The formula stays on the server.
export default async function handler(request: Request): Promise<Response> {
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const body: unknown = await request.json().catch(() => null);
  if (typeof body !== 'object' || body === null) return json({ error: 'Invalid request' }, 400);
  const { toolId, inputs } = body as { toolId?: unknown; inputs?: unknown };

  const compute = typeof toolId === 'string' ? PAID_COMPUTE[toolId] : undefined;
  if (!compute) return json({ error: 'Unknown Pro tool' }, 404);

  const accessToken = bearerToken(request);
  const user = accessToken ? await getUserFromToken(accessToken) : null;
  if (!user) return json({ error: 'Sign in to use Pro tools' }, 401);
  if (!(await hasActivePro(user.id, new Date()))) return json({ error: 'Pro access required' }, 402);

  const numbers: ToolInputs = {};
  if (typeof inputs === 'object' && inputs !== null) {
    Object.entries(inputs).forEach(([key, item]) => {
      if (typeof item === 'number') numbers[key] = item;
    });
  }

  const result = compute(numbers);
  if (!result) return json({ error: 'Check your inputs' }, 422);
  return json(result);
}
