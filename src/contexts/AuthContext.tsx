import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { accountsConfigured, supabase } from '../lib/supabase';

interface AuthContextType {
  configured: boolean;
  loading: boolean;
  user: User | null;
  session: Session | null;
  signUp: (email: string, password: string) => Promise<{ needsConfirmation: boolean }>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(accountsConfigured);

  useEffect(() => {
    if (!supabase) return undefined;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  const requireClient = () => {
    if (!supabase) throw new Error('Accounts are not set up yet.');
    return supabase;
  };

  const signUp = async (email: string, password: string) => {
    const { data, error } = await requireClient().auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/home` },
    });
    if (error) throw error;
    return { needsConfirmation: !data.session };
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await requireClient().auth.signInWithPassword({ email, password });
    if (error) throw error;
  };

  const signOut = async () => {
    await requireClient().auth.signOut();
  };

  // The server deletes the account and its synced data. Local entries in this browser are left alone.
  const deleteAccount = async () => {
    const client = requireClient();
    const { data } = await client.auth.getSession();
    const token = data.session?.access_token;
    if (!token) throw new Error('Sign in again before deleting your account.');
    const response = await fetch('/api/account/delete', {
      method: 'POST',
      headers: { authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
      const body: unknown = await response.json().catch(() => null);
      const message = typeof body === 'object' && body !== null && 'error' in body && typeof body.error === 'string'
        ? body.error
        : 'Could not delete the account. Try again.';
      throw new Error(message);
    }
    await client.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{
      configured: accountsConfigured,
      loading,
      user: session?.user ?? null,
      session,
      signUp,
      signIn,
      signOut,
      deleteAccount,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
