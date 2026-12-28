export type TrackerTxType = 'buy' | 'sell';

export interface TrackerEntry {
  id: string;
  date: string; // ISO timestamp
  coinId: string;
  symbol: string;
  name: string;
  image: string;
  type: TrackerTxType;
  amount: number;
  price: number; // USD per unit at the time of the entry
}

export interface Holding {
  coinId: string;
  symbol: string;
  name: string;
  image: string;
  amount: number;
  costBasis: number; // USD still invested in the open amount
  avgCost: number;
  realizedPnL: number;
}

export interface PriceQuote {
  price: number;
  change24h: number;
}

export interface HoldingView extends Holding {
  price: number | null; // null when no live quote is available
  value: number;
  unrealizedPnL: number;
  change24h: number;
}

export interface Draft {
  coinId: string;
  type: TrackerTxType;
  amount: number;
  price: number;
}

const DUST = 1e-12;

// Replays the ledger in date order using average-cost accounting.
export const buildHoldings = (entries: TrackerEntry[]): Holding[] => {
  const ordered = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  const holdings = new Map<string, Holding>();

  for (const entry of ordered) {
    const current = holdings.get(entry.coinId) ?? {
      coinId: entry.coinId,
      symbol: entry.symbol,
      name: entry.name,
      image: entry.image,
      amount: 0,
      costBasis: 0,
      avgCost: 0,
      realizedPnL: 0,
    };

    if (entry.type === 'buy') {
      const amount = current.amount + entry.amount;
      const costBasis = current.costBasis + entry.amount * entry.price;
      holdings.set(entry.coinId, { ...current, amount, costBasis, avgCost: costBasis / amount });
      continue;
    }

    const sold = Math.min(entry.amount, current.amount);
    const amount = current.amount - sold;
    holdings.set(entry.coinId, {
      ...current,
      amount,
      costBasis: amount > DUST ? current.costBasis - sold * current.avgCost : 0,
      realizedPnL: current.realizedPnL + sold * (entry.price - current.avgCost),
    });
  }

  return [...holdings.values()];
};

export const heldAmount = (entries: TrackerEntry[], coinId: string): number =>
  buildHoldings(entries).find((holding) => holding.coinId === coinId)?.amount ?? 0;

// Holdings without a live quote fall back to cost, and `price` is null so the UI can flag them.
export const valueHoldings = (
  holdings: Holding[],
  quoteFor: (coinId: string) => PriceQuote | undefined,
): HoldingView[] =>
  holdings
    .filter((holding) => holding.amount > DUST)
    .map((holding) => {
      const quote = quoteFor(holding.coinId);
      const value = holding.amount * (quote?.price ?? holding.avgCost);
      return {
        ...holding,
        price: quote?.price ?? null,
        value,
        unrealizedPnL: value - holding.costBasis,
        change24h: quote?.change24h ?? 0,
      };
    });

export interface PortfolioSummary {
  totalValue: number;
  totalCost: number;
  unrealizedPnL: number;
  realizedPnL: number;
  change24h: number; // percent
}

export const summarize = (views: HoldingView[], holdings: Holding[]): PortfolioSummary => {
  const totalValue = views.reduce((sum, view) => sum + view.value, 0);
  const totalCost = views.reduce((sum, view) => sum + view.costBasis, 0);
  const valueOneDayAgo = views.reduce((sum, view) => sum + view.value / (1 + view.change24h / 100), 0);
  const realizedPnL = holdings.reduce((sum, holding) => sum + holding.realizedPnL, 0);

  return {
    totalValue,
    totalCost,
    unrealizedPnL: totalValue - totalCost,
    realizedPnL,
    change24h: valueOneDayAgo > 0 ? ((totalValue - valueOneDayAgo) / valueOneDayAgo) * 100 : 0,
  };
};

// Only checks what the user typed. Sales are checked against the amount held across the whole ledger.
export const validateDraft = (draft: Draft, entries: TrackerEntry[]): string | null => {
  if (!draft.coinId) return 'Pick a coin.';
  if (!(draft.amount > 0)) return 'Amount must be greater than 0.';
  if (!(draft.price > 0)) return 'Price must be greater than 0.';
  if (draft.type === 'sell' && draft.amount > heldAmount(entries, draft.coinId) + DUST) {
    return "You can't sell more than you hold.";
  }
  return null;
};
