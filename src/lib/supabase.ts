import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Public values only. The anon (or publishable) key is safe in the browser, because row level security protects the data.
const url = import.meta.env.VITE_SUPABASE_URL ?? '';
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY ?? '';

export const accountsConfigured = Boolean(url && anonKey);

export const supabase: SupabaseClient | null = accountsConfigured
  ? createClient(url, anonKey, { auth: { persistSession: true, autoRefreshToken: true } })
  : null;
