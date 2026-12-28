// Checks a transaction with Paystack's verify endpoint, using the secret key on the server only.
// https://paystack.com/docs/api/transaction/#verify

export interface VerifiedPayment {
  reference: string;
  status: string; // "success" when paid
  amount: number; // in the smallest currency unit (kobo for NGN)
  currency: string;
}

interface VerifyResponse {
  status?: boolean;
  data?: { reference?: string; status?: string; amount?: number; currency?: string };
}

export const verifyPaystackPayment = async (reference: string, secretKey: string): Promise<VerifiedPayment | null> => {
  const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${secretKey}` },
  });
  if (!response.ok) return null;

  const body: VerifyResponse = await response.json();
  const data = body.data;
  if (!body.status || !data) return null;

  return {
    reference: data.reference ?? reference,
    status: data.status ?? '',
    amount: data.amount ?? 0,
    currency: data.currency ?? '',
  };
};
