import { useEffect, useState } from 'react';
import { cryptoService } from '../services/cryptoService';

export const CURRENCIES = ['usd', 'eur', 'gbp', 'cad', 'aud', 'jpy', 'ngn', 'inr'] as const;
export type Currency = (typeof CURRENCIES)[number];

type RateMap = Partial<Record<Currency, number>>; // units of currency per 1 USD

interface ExchangeRatesResponse {
  rates?: Record<string, { value?: number } | undefined>;
}

/**
 * Loads CoinGecko's exchange rates once and converts USD amounts for display.
 * Stored values stay in USD; only what is shown changes.
 */
export const useFxRates = () => {
  const [rates, setRates] = useState<RateMap>({ usd: 1 });

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const data: ExchangeRatesResponse = await cryptoService.getExchangeRates();
        const map = data.rates ?? {};
        const usdPerBtc = map.usd?.value;
        if (!usdPerBtc) return;
        const next: RateMap = {};
        CURRENCIES.forEach((code) => {
          const value = map[code]?.value;
          if (value) next[code] = value / usdPerBtc;
        });
        if (!cancelled) setRates(next);
      } catch {
        // Keep USD only when rates can't be loaded.
      }
    };
    load();
    return () => { cancelled = true; };
  }, []);

  const available = (code: Currency) => rates[code] !== undefined;
  const toCurrency = (usd: number, code: Currency): number => usd * (rates[code] ?? 1);

  return { available, toCurrency };
};

export const formatCurrency = (amount: number, code: Currency, maximumFractionDigits = 2): string =>
  amount.toLocaleString('en-US', { style: 'currency', currency: code.toUpperCase(), maximumFractionDigits });
