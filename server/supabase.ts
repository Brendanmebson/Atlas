// Server-side Supabase calls, made with fetch so they run in Vercel edge functions.
// The service role key bypasses row level security, so it is used only here and never sent to the browser.
import { readEnv } from './env';

export interface AccountUser {
  id: string;
  email: string;
}

// Asks Supabase who the bearer token belongs to. Returns null for missing or invalid sessions.
export const getUserFromToken = async (accessToken: string): Promise<AccountUser | null> => {
  const response = await fetch(`${readEnv('SUPABASE_URL')}/auth/v1/user`, {
    headers: {
      apikey: readEnv('SUPABASE_ANON_KEY'),
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!response.ok) return null;
  const body: unknown = await response.json();
  if (typeof body !== 'object' || body === null || !('id' in body) || typeof body.id !== 'string') return null;
  const email = 'email' in body && typeof body.email === 'string' ? body.email : '';
  return { id: body.id, email };
};

const serviceHeaders = (): Record<string, string> => {
  const key = readEnv('SUPABASE_SERVICE_ROLE_KEY');
  return { apikey: key, Authorization: `Bearer ${key}` };
};

// Deletes the user's auth record. Returns false if Supabase refused.
export const deleteAuthUser = async (userId: string): Promise<boolean> => {
  const response = await fetch(
    `${readEnv('SUPABASE_URL')}/auth/v1/admin/users/${encodeURIComponent(userId)}`,
    { method: 'DELETE', headers: serviceHeaders() },
  );
  return response.ok;
};
