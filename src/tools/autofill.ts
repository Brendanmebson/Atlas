import type { CryptoCoin } from '../contexts/CryptoContext';
import { buildHoldings, valueHoldings, type TrackerEntry } from '../utils/tracker';
import type { CoinSource, ToolMeta } from './types';

// Turns live market data and the user's tracker into field values, so a tool starts from their real numbers.

export interface FillSuccess {
  values: Record<string, number>;
  /** Field label overrides, for example "BTC: value" in place of "Holding 1: value". */
  labels: Record<string, string>;
  message: string;
}

export type FillOutcome = FillSuccess | { error: string };

const DAY_MS = 86_400_000;

const sig = (amount: number, digits = 6): number => Number(amount.toPrecision(digits));

const cents = (amount: number): number => Math.round(amount * 100) / 100;

const sourceValue = (coin: CryptoCoin, source: CoinSource, all: CryptoCoin[]): number | null => {
  const raw = source === 'marketTotal' ? all.reduce((sum, item) => sum + (item.market_cap || 0), 0)
    : source === 'price' ? coin.current_price
    : source === 'circulating' ? coin.circulating_supply
      : source === 'totalSupply' ? coin.total_supply
        : coin.market_cap;
  return Number.isFinite(raw) && raw > 0 ? raw : null;
};

/** Values for every field of the tool that can be filled from this coin. */
export const fillFromCoin = (tool: ToolMeta, coin: CryptoCoin, slot = 0, all: CryptoCoin[] = []): Record<string, number> => {
  const values: Record<string, number> = {};
  tool.fields.forEach((field) => {
    if (!field.fill || (field.fill.slot ?? 0) !== slot) return;
    const raw = sourceValue(coin, field.fill.source, all);
    if (raw !== null) values[field.name] = sig(raw * (field.fill.scale ?? 1));
  });
  return values;
};

export const hasCoinFill = (tool: ToolMeta): boolean => tool.fields.some((field) => field.fill) || (tool.coinSlots?.length ?? 0) > 0;

const livePrice = (coins: CryptoCoin[], coinId: string): number | null => coins.find((coin) => coin.id === coinId)?.current_price ?? null;

export interface HeldCoin { coinId: string; symbol: string; name: string; amount: number }

export const heldCoins = (entries: TrackerEntry[]): HeldCoin[] =>
  buildHoldings(entries)
    .filter((holding) => holding.amount > 1e-12)
    .map((holding) => ({ coinId: holding.coinId, symbol: holding.symbol, name: holding.name, amount: holding.amount }));

interface OpenLot { qty: number; price: number; date: string }

/** Lots still held after selling oldest-first, which is how most records are kept. */
export const openLots = (entries: TrackerEntry[], coinId: string): OpenLot[] => {
  const ordered = entries.filter((entry) => entry.coinId === coinId).sort((a, b) => a.date.localeCompare(b.date));
  const lots: OpenLot[] = [];
  ordered.forEach((entry) => {
    if (entry.type === 'buy') { lots.push({ qty: entry.amount, price: entry.price, date: entry.date }); return; }
    let left = entry.amount;
    while (left > 1e-12 && lots[0]) {
      const lot = lots[0];
      const taken = Math.min(left, lot.qty);
      lot.qty -= taken;
      left -= taken;
      if (lot.qty <= 1e-12) lots.shift();
    }
  });
  return lots;
};

const shortDate = (iso: string): string => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' });

export const fillLots = (entries: TrackerEntry[], coins: CryptoCoin[], coinId: string, now = Date.now()): FillOutcome => {
  const lots = openLots(entries, coinId);
  if (lots.length === 0) return { error: 'You have no open buys for that coin in your tracker.' };
  const name = buildHoldings(entries).find((h) => h.coinId === coinId)?.name ?? coinId;

  const shown = lots.slice(0, 3);
  const rest = lots.slice(3);
  const slots: { qty: number; price: number; days: number; label: string }[] = shown.map((lot, k) => ({
    qty: lot.qty, price: lot.price, days: Math.max(0, Math.floor((now - new Date(lot.date).getTime()) / DAY_MS)), label: `Lot ${k + 1} (${shortDate(lot.date)})`,
  }));
  if (rest.length > 0) {
    const qty = rest.reduce((sum, lot) => sum + lot.qty, 0);
    slots.push({
      qty,
      price: rest.reduce((sum, lot) => sum + lot.qty * lot.price, 0) / qty,
      days: Math.round(rest.reduce((sum, lot) => sum + lot.qty * Math.max(0, (now - new Date(lot.date).getTime()) / DAY_MS), 0) / qty),
      label: `Lots 4 to ${lots.length} (merged)`,
    });
  }

  const values: Record<string, number> = {};
  const labels: Record<string, string> = {};
  [1, 2, 3, 4].forEach((n) => {
    const slot = slots[n - 1];
    values[`lot${n}Qty`] = slot ? sig(slot.qty, 8) : 0;
    values[`lot${n}Price`] = slot ? sig(slot.price) : 0;
    values[`lot${n}Days`] = slot ? slot.days : 0;
    if (slot) {
      labels[`lot${n}Qty`] = `${slot.label}: amount`;
      labels[`lot${n}Price`] = `${slot.label}: buy price`;
      labels[`lot${n}Days`] = `${slot.label}: days held`;
    }
  });
  const total = slots.reduce((sum, slot) => sum + slot.qty, 0);
  values.sellQty = sig(total, 8);
  values.sellPrice = sig(livePrice(coins, coinId) ?? slots[slots.length - 1]?.price ?? 0);
  return { values, labels, message: `Imported ${lots.length} open lot${lots.length === 1 ? '' : 's'} of ${name} (${sig(total, 8)} held). Sale amount is set to all of it, so lower it to model a partial sale.` };
};

export const fillHoldings = (entries: TrackerEntry[], coins: CryptoCoin[]): FillOutcome => {
  const views = valueHoldings(buildHoldings(entries), (coinId) => {
    const coin = coins.find((item) => item.id === coinId);
    return coin ? { price: coin.current_price, change24h: coin.price_change_percentage_24h } : undefined;
  }).sort((a, b) => b.value - a.value);
  if (views.length === 0) return { error: 'Your tracker has no holdings yet.' };

  const total = views.reduce((sum, view) => sum + view.value, 0);
  const slots = views.slice(0, 5).map((view) => ({ label: view.symbol.toUpperCase(), value: view.value }));
  if (views.length > 5) {
    const rest = views.slice(4);
    slots.splice(4, 1, { label: `Other (${rest.length} coins)`, value: rest.reduce((sum, view) => sum + view.value, 0) });
  }

  const shares = slots.map((slot) => (total > 0 ? (slot.value / total) * 100 : 0));
  const rounded = shares.map((share) => Math.round(share * 10) / 10);
  const last = rounded.length - 1;
  rounded[last] = Math.max(0, Math.round((100 - rounded.slice(0, last).reduce((sum, share) => sum + share, 0)) * 10) / 10);

  const values: Record<string, number> = {};
  const labels: Record<string, string> = {};
  [1, 2, 3, 4, 5].forEach((n) => {
    const slot = slots[n - 1];
    values[`value${n}`] = slot ? cents(slot.value) : 0;
    values[`target${n}`] = slot ? (rounded[n - 1] ?? 0) : 0;
    if (slot) {
      labels[`value${n}`] = `${slot.label}: value`;
      labels[`target${n}`] = `${slot.label}: target (%)`;
    }
  });
  return { values, labels, message: `Imported ${views.length} holding${views.length === 1 ? '' : 's'} worth ${cents(total).toLocaleString('en-US')}. Targets start at your current split: change them to the split you want.` };
};

export const fillPosition = (entries: TrackerEntry[], coins: CryptoCoin[], coinId: string): FillOutcome => {
  const holding = buildHoldings(entries).find((h) => h.coinId === coinId && h.amount > 1e-12);
  if (!holding) return { error: 'You do not hold that coin in your tracker.' };
  const price = livePrice(coins, coinId) ?? holding.avgCost;
  return {
    values: {
      amount: sig(holding.amount, 8),
      entry: sig(holding.avgCost),
      current: sig(price),
      bearPrice: sig(price * 0.5),
      basePrice: sig(price),
      bullPrice: sig(price * 1.8),
      stopPrice: sig(price * 0.85),
      targetPrice: sig(price * 1.4),
    },
    labels: {},
    message: `Imported your ${holding.name} position: ${sig(holding.amount, 8)} at an average cost of ${sig(holding.avgCost)}. The outlook prices are set around today's price, so change them to your own view.`,
  };
};

export const fillStartValue = (entries: TrackerEntry[], coins: CryptoCoin[]): FillOutcome => {
  const views = valueHoldings(buildHoldings(entries), (coinId) => {
    const coin = coins.find((item) => item.id === coinId);
    return coin ? { price: coin.current_price, change24h: coin.price_change_percentage_24h } : undefined;
  });
  const total = views.reduce((sum, view) => sum + view.value, 0);
  if (!(total > 0)) return { error: 'Your tracker has no holdings yet.' };
  return { values: { start: cents(total) }, labels: { start: 'Starting amount (your portfolio now)' }, message: `Starting amount set to your portfolio value, ${cents(total).toLocaleString('en-US')}.` };
};

export const fillTradingPattern = (entries: TrackerEntry[], now = Date.now()): FillOutcome => {
  const windowDays = 90;
  const recent = entries.filter((entry) => now - new Date(entry.date).getTime() <= windowDays * DAY_MS);
  if (recent.length < 2) return { error: 'Log at least two entries in the last 90 days so there is a pattern to read.' };
  const oldest = Math.min(...recent.map((entry) => new Date(entry.date).getTime()));
  const spanDays = Math.min(windowDays, Math.max(30, (now - oldest) / DAY_MS));
  const perMonth = Math.round((recent.length / (spanDays / 30)) * 10) / 10;
  const averageSize = recent.reduce((sum, entry) => sum + entry.amount * entry.price, 0) / recent.length;
  return {
    values: { tradesPerMonth: perMonth, tradeSize: cents(averageSize) },
    labels: {},
    message: `Based on ${recent.length} tracker entries over about ${Math.round(spanDays)} days: ${perMonth} trades a month at an average of ${cents(averageSize).toLocaleString('en-US')}.`,
  };
};

/** Applies a tool's label templates to the symbols picked so far. Templates that need a slot nobody picked are skipped. */
export const templateLabels = (tool: ToolMeta, symbols: string[]): Record<string, string> => {
  const labels: Record<string, string> = {};
  Object.entries(tool.labelTemplates ?? {}).forEach(([field, template]) => {
    const slots = [...template.matchAll(/\{(\d)\}/g)].map((m) => Number(m[1]));
    if (slots.length === 0 || slots.some((slot) => !symbols[slot])) return;
    labels[field] = template.replace(/\{(\d)\}/g, (_, n: string) => symbols[Number(n)] ?? '');
  });
  return labels;
};
