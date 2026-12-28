import { describe, expect, it } from 'vitest';
import { calcDca, calcPnl, calcPositionSize } from './calculators';

describe('calcDca', () => {
  it('adds up contributions with no growth', () => {
    expect(calcDca({ perPeriod: 100, periods: 12, annualRatePct: 0 })).toEqual({ invested: 1200, futureValue: 1200, gain: 0 });
  });
  it('compounds monthly contributions', () => {
    const r = calcDca({ perPeriod: 100, periods: 12, annualRatePct: 12 });
    expect(r.invested).toBe(1200);
    expect(r.futureValue).toBeCloseTo(1268.25, 2);
  });
});

describe('calcPnl', () => {
  it('subtracts fees on both sides', () => {
    const r = calcPnl({ buyPrice: 100, sellPrice: 120, amount: 10, feePct: 1 });
    expect(r.cost).toBe(1000);
    expect(r.proceeds).toBe(1200);
    expect(r.fees).toBeCloseTo(22, 6);
    expect(r.pnl).toBeCloseTo(178, 6);
    expect(r.returnPct).toBeCloseTo(17.8, 6);
  });
});

describe('calcPositionSize', () => {
  it('sizes so a stop-out loses only the risk amount', () => {
    const r = calcPositionSize({ accountSize: 10000, riskPct: 1, entry: 50, stop: 45 });
    expect(r).not.toBeNull();
    expect(r?.riskAmount).toBe(100);
    expect(r?.units).toBe(20);
    expect(r?.positionValue).toBe(1000);
  });
  it('returns null when entry equals stop', () => {
    expect(calcPositionSize({ accountSize: 1000, riskPct: 1, entry: 5, stop: 5 })).toBeNull();
  });
});
