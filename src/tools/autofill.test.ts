import { describe, expect, it } from 'vitest';
import type { CryptoCoin } from '../contexts/CryptoContext';
import type { TrackerEntry } from '../utils/tracker';
import { fillFromCoin, fillHoldings, fillLots, fillTradingPattern, openLots } from './autofill';
import { findTool } from './definitions';

const NOW = new Date('2026-06-01T00:00:00.000Z').getTime();
const day = (n: number): string => new Date(NOW - n * 86_400_000).toISOString();

const entry = (id: string, coinId: string, type: 'buy' | 'sell', amount: number, price: number, daysAgo: number): TrackerEntry =>
  ({ id, coinId, symbol: coinId.slice(0, 3), name: coinId, image: '', type, amount, price, date: day(daysAgo) });

const coin = (id: string, price: number): CryptoCoin => ({ id, symbol: id.slice(0, 3), name: id, image: '', current_price: price, market_cap: price * 1000, market_cap_rank: 1, price_change_percentage_24h: 1, price_change_percentage_7d_in_currency: 0, total_volume: 0, high_24h: 0, low_24h: 0, circulating_supply: 1000, total_supply: 2000, ath: 0, ath_change_percentage: 0, last_updated: '' });

describe('open lots', () => {
  it('sells oldest-first and keeps the remainder of a part-sold lot', () => {
    const entries = [entry('1', 'btc', 'buy', 1, 100, 400), entry('2', 'btc', 'buy', 1, 200, 100), entry('3', 'btc', 'sell', 1.5, 300, 10)];
    const lots = openLots(entries, 'btc');
    expect(lots).toHaveLength(1);
    expect(lots[0]?.qty).toBeCloseTo(0.5, 9);
    expect(lots[0]?.price).toBe(200);
  });
});

describe('fill from tracker', () => {
  it('lots: converts dates to days held and sells everything by default', () => {
    const entries = [entry('1', 'btc', 'buy', 1, 100, 400), entry('2', 'btc', 'buy', 2, 200, 30)];
    const out = fillLots(entries, [coin('btc', 500)], 'btc', NOW);
    if ('error' in out) throw new Error(out.error);
    expect(out.values.lot1Days).toBe(400);
    expect(out.values.lot2Days).toBe(30);
    expect(out.values.lot3Qty).toBe(0);
    expect(out.values.sellQty).toBe(3);
    expect(out.values.sellPrice).toBe(500);
  });
  it('lots: merges more than four lots into the last slot, keeping totals', () => {
    const entries = [1, 2, 3, 4, 5, 6].map((n) => entry(String(n), 'btc', 'buy', 1, n * 100, 700 - n * 100));
    const out = fillLots(entries, [], 'btc', NOW);
    if ('error' in out) throw new Error(out.error);
    expect(out.values.sellQty).toBe(6);
    expect(out.values.lot4Qty).toBe(3);
    expect(out.values.lot4Price).toBeCloseTo(500, 6);
  });
  it('holdings: shares add to exactly 100 and use live prices', () => {
    const entries = [entry('1', 'btc', 'buy', 1, 100, 10), entry('2', 'eth', 'buy', 10, 10, 10), entry('3', 'sol', 'buy', 3, 10, 10)];
    const out = fillHoldings(entries, [coin('btc', 100), coin('eth', 10), coin('sol', 10)]);
    if ('error' in out) throw new Error(out.error);
    const sum = [1, 2, 3, 4, 5].reduce((total, n) => total + (out.values[`target${n}`] ?? 0), 0);
    expect(sum).toBeCloseTo(100, 6);
    expect(out.values.value1).toBe(100);
  });
  it('holdings: folds a sixth coin and beyond into the last slot', () => {
    const entries = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((id, k) => entry(id, id, 'buy', 1, 100 - k, 10));
    const out = fillHoldings(entries, []);
    if ('error' in out) throw new Error(out.error);
    const values = [1, 2, 3, 4, 5].map((n) => out.values[`value${n}`] ?? 0);
    expect(values.reduce((a, b) => a + b, 0)).toBeCloseTo(100 + 99 + 98 + 97 + 96 + 95 + 94, 6);
  });
  it('trading pattern needs at least two recent entries', () => {
    expect('error' in fillTradingPattern([entry('1', 'btc', 'buy', 1, 100, 5)], NOW)).toBe(true);
    const out = fillTradingPattern([entry('1', 'btc', 'buy', 1, 100, 5), entry('2', 'btc', 'buy', 1, 300, 20)], NOW);
    if ('error' in out) throw new Error(out.error);
    expect(out.values.tradeSize).toBe(200);
  });
});

describe('fill from a coin', () => {
  it('scales the stop and target around the live price', () => {
    const tool = findTool('risk-reward');
    if (!tool) throw new Error('missing tool');
    const values = fillFromCoin(tool, coin('btc', 100));
    expect(values).toEqual({ entry: 100, stop: 90, target: 120 });
  });
});
