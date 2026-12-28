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

// Records Pro access for a user. Returns false if the payment reference was already used.
export const grantPro = async (userId: string, reference: string, expiresAt: Date): Promise<boolean> => {
  const response = await fetch(`${readEnv('SUPABASE_URL')}/rest/v1/pro_access?on_conflict=user_id`, {
    method: 'POST',
    headers: {
      ...serviceHeaders(),
      'content-type': 'application/json',
      Prefer: 'resolution=merge-duplicates',
    },
    body: JSON.stringify({ user_id: userId, reference, expires_at: expiresAt.toISOString() }),
  });
  return response.ok;
};

// Deletes the Supabase auth user. Their tracker entries and Pro access rows go with it,
// because both tables reference auth.users with on delete cascade (see supabase/schema.sql).
export const deleteAuthUser = async (userId: string): Promise<boolean> => {
  const response = await fetch(
    `${readEnv('SUPABASE_URL')}/auth/v1/admin/users/${encodeURIComponent(userId)}`,
    { method: 'DELETE', headers: serviceHeaders() },
  );
  return response.ok;
};

// True when the user has Pro access that has not expired yet.
export const hasActivePro = async (userId: string, now: Date): Promise<boolean> => {
  const response = await fetch(
    `${readEnv('SUPABASE_URL')}/rest/v1/pro_access?user_id=eq.${encodeURIComponent(userId)}&select=expires_at`,
    { headers: serviceHeaders() },
  );
  if (!response.ok) return false;
  const rows: unknown = await response.json();
  if (!Array.isArray(rows) || rows.length === 0) return false;
  const first: unknown = rows[0];
  if (typeof first !== 'object' || first === null || !('expires_at' in first) || typeof first.expires_at !== 'string') return false;
  return new Date(first.expires_at).getTime() > now.getTime();
};
