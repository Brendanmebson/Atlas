import type { ToolInputs, ToolResult } from '../tools/types';
import { supabase } from '../lib/supabase';

// Pro access belongs to an account: one Paystack payment unlocks every paid tool for a year, on any device.
// The server checks the Paystack payment and writes the access record. The browser only reads its own record.

const PENDING_KEY = 'meridianfi-pro-pending';

export const PRO_PRICE_KOBO = Number(import.meta.env.VITE_PRO_PRICE_KOBO ?? 0);
export const PRO_CURRENCY = import.meta.env.VITE_PRO_CURRENCY ?? 'NGN';
export const PRO_PRICE_LABEL = import.meta.env.VITE_PRO_PRICE_LABEL ?? 'a one-time payment';
const PAYSTACK_PUBLIC_KEY = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY ?? '';

export interface ProStatus {
  active: boolean;
  expiresAt: number; // unix seconds
}

/** The signed-in user's access token, or null when nobody is signed in. */
export const getAccessToken = async (): Promise<string | null> => {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
};

/** Whether the signed-in user has Pro access that has not expired. */
export const getProStatus = async (): Promise<ProStatus | null> => {
  if (!supabase) return null;
  const { data: session } = await supabase.auth.getSession();
  const userId = session.session?.user.id;
  if (!userId) return null;
  const { data, error } = await supabase.from('pro_access').select('expires_at').eq('user_id', userId).maybeSingle();
  if (error || !data) return { active: false, expiresAt: 0 };
  const expiresAt = Math.floor(new Date(data.expires_at).getTime() / 1000);
  return { active: expiresAt * 1000 > Date.now(), expiresAt };
};

// A payment reference is saved before the popup opens, so a payment can be finished if the page is closed mid-way.
export const loadPendingReference = (): string | null => localStorage.getItem(PENDING_KEY);

const savePendingReference = (reference: string | null): void => {
  if (reference) localStorage.setItem(PENDING_KEY, reference);
  else localStorage.removeItem(PENDING_KEY);
};

interface PaystackSetupOptions {
  key: string;
  email: string;
  amount: number;
  currency: string;
  ref: string;
  callback: (response: { reference: string }) => void;
  onClose: () => void;
}

declare global {
  interface Window {
    PaystackPop?: { setup: (options: PaystackSetupOptions) => { openIframe: () => void } };
  }
}

const loadPaystackScript = (): Promise<void> => new Promise((resolve, reject) => {
  if (window.PaystackPop) {
    resolve();
    return;
  }
  const script = document.createElement('script');
  script.src = 'https://js.paystack.co/v1/inline.js';
  script.onload = () => resolve();
  script.onerror = () => reject(new Error('Could not load the Paystack checkout. Check your connection and try again.'));
  document.body.appendChild(script);
});

const openCheckout = (email: string, reference: string): Promise<string> => new Promise((resolve, reject) => {
  const paystack = window.PaystackPop;
  if (!paystack) {
    reject(new Error('Paystack checkout is not available.'));
    return;
  }
  paystack.setup({
    key: PAYSTACK_PUBLIC_KEY,
    email,
    amount: PRO_PRICE_KOBO,
    currency: PRO_CURRENCY,
    ref: reference,
    callback: (response) => resolve(response.reference),
    onClose: () => reject(new Error('Payment window closed before paying.')),
  }).openIframe();
});

const errorMessage = (body: unknown, fallback: string): string =>
  typeof body === 'object' && body !== null && 'error' in body ? String(body.error) : fallback;

const confirmWithServer = async (reference: string): Promise<ProStatus> => {
  const token = await getAccessToken();
  if (!token) throw new Error('Sign in before unlocking Pro.');
  const response = await fetch('/api/paystack/verify', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({ reference }),
  });
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new Error(errorMessage(body, 'Could not confirm the payment.'));
  savePendingReference(null);
  return { active: true, expiresAt: Number(typeof body === 'object' && body !== null && 'expiresAt' in body ? body.expiresAt : 0) };
};

/** Opens the Paystack popup, then the server confirms the payment and links Pro access to the account. */
export const unlockPro = async (email: string): Promise<ProStatus> => {
  if (!PAYSTACK_PUBLIC_KEY || PRO_PRICE_KOBO <= 0) throw new Error('Pro payments are not set up yet.');
  if (!(await getAccessToken())) throw new Error('Sign in before unlocking Pro.');
  await loadPaystackScript();
  const reference = `meridianfi-pro-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  savePendingReference(reference);
  const confirmed = await openCheckout(email, reference);
  return confirmWithServer(confirmed);
};

/** Finishes a payment whose popup was closed after paying. */
export const finishPendingPayment = async (): Promise<ProStatus | null> => {
  const reference = loadPendingReference();
  if (!reference) return null;
  return confirmWithServer(reference);
};

/** Thrown when a Pro tool is refused because the user is signed out (401) or has no active Pro (402). */
export class ProAccessError extends Error {
  readonly status: 401 | 402;

  constructor(message: string, status: 401 | 402) {
    super(message);
    this.status = status;
  }
}

/** Runs a Pro tool on the server. Throws ProAccessError when sign-in or Pro access is missing. */
export const runProTool = async (toolId: string, inputs: ToolInputs): Promise<ToolResult> => {
  const token = await getAccessToken();
  if (!token) throw new ProAccessError('Sign in to use Pro tools.', 401);
  const response = await fetch('/api/tools/run', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({ toolId, inputs }),
  });
  const body: unknown = await response.json().catch(() => null);
  if (response.status === 401 || response.status === 402) throw new ProAccessError(errorMessage(body, 'Pro access required.'), response.status);
  if (!response.ok) throw new Error(errorMessage(body, 'The tool could not run.'));
  return body as ToolResult;
};
