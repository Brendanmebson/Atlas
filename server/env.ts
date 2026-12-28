// Server environment. Set these in Vercel (or .env for `vercel dev`), never in the browser bundle.
declare const process: { env: Record<string, string | undefined> };

export const readEnv = (name: string, fallback?: string): string => {
  const value = process.env[name] ?? fallback;
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
};

// Pro access lasts this many days after a verified payment.
export const PRO_ACCESS_DAYS = 365;
