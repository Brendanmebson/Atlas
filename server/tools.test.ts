import { describe, expect, it } from 'vitest';
import { PAID_COMPUTE } from './paidTools';
import { FREE_COMPUTE } from '../src/tools/free';

describe('paid tools', () => {
  const lots = { lot1Qty: 1, lot1Price: 100, lot1Days: 400, lot2Qty: 1, lot2Price: 200, lot2Days: 30, lot3Qty: 0, lot3Price: 0, lot3Days: 0, lot4Qty: 0, lot4Price: 0, lot4Days: 0, sellQty: 1.5, sellPrice: 250, shortRate: 30, longRate: 10, longDays: 365 };

  it('tax lots: FIFO and average cost gains match hand calculation', () => {
    const result = PAID_COMPUTE['tax-lots'](lots);
    const table = result?.tables?.[0];
    // FIFO cost: 100 + 0.5*200 = 200, proceeds 375, gain 175
    expect(table?.rows[0]?.[2]).toBeCloseTo(175, 6);
    // Average price 150, cost 225, gain 150
    expect(table?.rows[3]?.[2]).toBeCloseTo(150, 6);
  });
  it('tax lots: splits short and long term and picks the lowest tax', () => {
    const result = PAID_COMPUTE['tax-lots'](lots);
    const fifo = result?.tables?.[0]?.rows[0];
    // FIFO: 1 unit long term (gain 150), 0.5 short term (gain 25). Tax 15 + 7.5 = 22.5
    expect(fifo?.[3]).toBeCloseTo(25, 6);
    expect(fifo?.[4]).toBeCloseTo(150, 6);
    expect(fifo?.[5]).toBeCloseTo(22.5, 6);
  });
  it('tax lots: rejects selling more than the lots hold', () => {
    expect(PAID_COMPUTE['tax-lots']({ ...lots, sellQty: 5 })?.problem).toMatch(/hold only/);
  });

  it('liquidity pool: a 2x move is about 5.7% impermanent loss', () => {
    const result = PAID_COMPUTE['liquidity-pool']({ deposit: 10000, priceChangePct: 100, feeApr: 0, days: 30 });
    const loss = result?.rows.find((r) => r.label === 'Impermanent loss');
    expect(loss?.value).toBeCloseTo(-5.719, 2);
  });
  it('liquidity pool: fees are added to the net result', () => {
    const none = PAID_COMPUTE['liquidity-pool']({ deposit: 10000, priceChangePct: 100, feeApr: 0, days: 365 });
    const some = PAID_COMPUTE['liquidity-pool']({ deposit: 10000, priceChangePct: 100, feeApr: 20, days: 365 });
    expect((some?.headline?.value ?? 0) - (none?.headline?.value ?? 0)).toBeGreaterThan(1000);
  });

  it('scenario planner: rejects chances that do not add to 100', () => {
    const result = PAID_COMPUTE['scenario-planner']({ amount: 1, entry: 100, current: 100, bearPrice: 50, bearProb: 30, basePrice: 100, baseProb: 30, bullPrice: 150, bullProb: 30, stopPrice: 0, targetPrice: 0 });
    expect(result?.problem).toMatch(/add to 100/);
  });
  it('scenario planner: probability-weighted value', () => {
    const result = PAID_COMPUTE['scenario-planner']({ amount: 2, entry: 100, current: 100, bearPrice: 50, bearProb: 25, basePrice: 100, baseProb: 50, bullPrice: 200, bullProb: 25, stopPrice: 0, targetPrice: 0 });
    // expected price = 12.5 + 50 + 50 = 112.5; value = 225
    expect(result?.headline?.value).toBeCloseTo(225, 6);
  });

  it('rebalancer rejects targets that do not add to 100', () => {
    const result = PAID_COMPUTE.rebalancer({ value1: 1, target1: 50, value2: 1, target2: 30, value3: 1, target3: 10, value4: 0, target4: 0, value5: 0, target5: 0, newCash: 0, feePct: 0, bandPct: 5 });
    expect(result?.problem).toMatch(/add to 100/);
  });
  it('rebalancer trades bring holdings to target', () => {
    const result = PAID_COMPUTE.rebalancer({ value1: 7000, target1: 50, value2: 3000, target2: 50, value3: 0, target3: 0, value4: 0, target4: 0, value5: 0, target5: 0, newCash: 0, feePct: 0, bandPct: 5 });
    const table = result?.tables?.[0];
    expect(table?.rows[0]?.[5]).toBeCloseTo(-2000, 6);
    expect(table?.rows[1]?.[5]).toBeCloseTo(2000, 6);
  });
  it('rebalancer buy-only plan spends exactly the new money', () => {
    const result = PAID_COMPUTE.rebalancer({ value1: 6000, target1: 50, value2: 2000, target2: 50, value3: 0, target3: 0, value4: 0, target4: 0, value5: 0, target5: 0, newCash: 1000, feePct: 0, bandPct: 5 });
    const plan = result?.tables?.[1];
    const spent = (plan?.rows ?? []).reduce((sum, r) => sum + Number(r[1]), 0);
    expect(spent).toBeCloseTo(1000, 6);
  });

  it('long-term plan with 0% return is plain contributions', () => {
    const result = PAID_COMPUTE['long-term-plan']({ start: 0, monthly: 100, raisePct: 0, years: 5, lowRate: 0, baseRate: 0, highRate: 0, inflation: 0, goal: 0 });
    expect(result?.rows.find((r) => r.label === 'Base case')?.value).toBeCloseTo(6000, 6);
  });
  it('long-term plan rejects returns out of order', () => {
    const result = PAID_COMPUTE['long-term-plan']({ start: 0, monthly: 100, raisePct: 0, years: 5, lowRate: 10, baseRate: 5, highRate: 8, inflation: 0, goal: 0 });
    expect(result?.problem).toBeTruthy();
  });

  it('exchange fees: totals add trading fees, spread and withdrawals', () => {
    const result = PAID_COMPUTE['exchange-fees']({ tradesPerMonth: 10, tradeSize: 1000, takerShare: 100, withdrawalsPerMonth: 1, feeMakerA: 0, feeTakerA: 0.2, spreadA: 10, withdrawA: 5, feeMakerB: 0, feeTakerB: 0, spreadB: 0, withdrawB: 0, feeMakerC: 0, feeTakerC: 1, spreadC: 0, withdrawC: 0 });
    // A: volume 120000; fees 240; spread 120000*0.0005 = 60; withdrawals 60 => 360
    expect(result?.tables?.[0]?.rows[0]?.[4]).toBeCloseTo(360, 6);
  });

  it('DCA simulator is repeatable and ordered', () => {
    const inputs = { start: 0, monthly: 100, years: 3, expectedReturn: 20, volatility: 60 };
    const a = PAID_COMPUTE['dca-simulator'](inputs);
    const b = PAID_COMPUTE['dca-simulator'](inputs);
    expect(a?.headline?.value).toBe(b?.headline?.value);
    const get = (label: string) => a?.rows.find((r) => r.label.startsWith(label))?.value ?? 0;
    expect(get('Bad case')).toBeLessThan(get('Middle case'));
    expect(get('Middle case')).toBeLessThan(get('Good case'));
    expect(get('You put in')).toBe(3600);
  });
});

describe('free tools', () => {
  it('break-even covers fees on both sides', () => {
    const result = FREE_COMPUTE['break-even']({ buyPrice: 100, feePct: 1 });
    expect(result?.rows[0].value).toBeCloseTo(100 * 1.01 / 0.99, 6);
  });
  it('recovery needed after a 50% loss is a 100% gain', () => {
    expect(FREE_COMPUTE['recovery-needed']({ lossPct: 50 })?.rows[0].value).toBeCloseTo(100, 6);
  });
  it('APR 12% compounded daily is about 12.75% APY', () => {
    expect(FREE_COMPUTE['apr-to-apy']({ aprPct: 12, timesPerYear: 365 })?.rows[0].value).toBeCloseTo(12.747, 2);
  });
  it('liquidation price for a 5x long', () => {
    expect(FREE_COMPUTE['liquidation-price']({ entry: 100, leverage: 5, maintenancePct: 0.5, isLong: 1 })?.rows[0].value).toBeCloseTo(80.5, 6);
  });
  it('BTC to sats', () => {
    expect(FREE_COMPUTE['btc-to-sats']({ btc: 0.5 })?.rows[0].value).toBe(50_000_000);
  });
});

describe('tracker entry merge', () => {
  it('keeps entries from both sides, newest first, without duplicates', async () => {
    const { mergeEntries } = await import('../src/utils/trackerSync');
    const base = { coinId: 'bitcoin', symbol: 'btc', name: 'Bitcoin', image: '', type: 'buy' as const, amount: 1, price: 100 };
    const local = [{ ...base, id: 'a', date: '2026-01-02T00:00:00.000Z' }];
    const remote = [{ ...base, id: 'a', date: '2026-01-02T00:00:00.000Z' }, { ...base, id: 'b', date: '2026-01-03T00:00:00.000Z' }];
    expect(mergeEntries(local, remote).map((e) => e.id)).toEqual(['b', 'a']);
  });
});
