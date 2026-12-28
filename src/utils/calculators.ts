export interface DcaInput {
  perPeriod: number;
  periods: number;
  annualRatePct: number; // expected annual return, compounded monthly
}

export interface DcaResult {
  invested: number;
  futureValue: number;
  gain: number;
}

// Contributions are made at the end of each month, and growth compounds monthly.
export const calcDca = ({ perPeriod, periods, annualRatePct }: DcaInput): DcaResult => {
  const invested = perPeriod * periods;
  const monthlyRate = annualRatePct / 100 / 12;
  const futureValue = monthlyRate === 0
    ? invested
    : perPeriod * ((1 + monthlyRate) ** periods - 1) / monthlyRate;
  return { invested, futureValue, gain: futureValue - invested };
};

export interface PnlInput {
  buyPrice: number;
  sellPrice: number;
  amount: number;
  feePct: number; // charged on both the buy and the sell
}

export interface PnlResult {
  cost: number;
  proceeds: number;
  fees: number;
  pnl: number;
  returnPct: number;
}

export const calcPnl = ({ buyPrice, sellPrice, amount, feePct }: PnlInput): PnlResult => {
  const cost = buyPrice * amount;
  const proceeds = sellPrice * amount;
  const fees = (cost + proceeds) * (feePct / 100);
  const pnl = proceeds - cost - fees;
  return { cost, proceeds, fees, pnl, returnPct: cost > 0 ? (pnl / cost) * 100 : 0 };
};

export interface PositionInput {
  accountSize: number;
  riskPct: number; // share of the account you accept to lose on this trade
  entry: number;
  stop: number;
}

export interface PositionResult {
  riskAmount: number;
  units: number;
  positionValue: number;
}

// Returns null when the entry and stop are the same price, since there is no per-unit risk.
export const calcPositionSize = ({ accountSize, riskPct, entry, stop }: PositionInput): PositionResult | null => {
  const perUnitRisk = Math.abs(entry - stop);
  if (perUnitRisk === 0) return null;
  const riskAmount = accountSize * (riskPct / 100);
  const units = riskAmount / perUnitRisk;
  return { riskAmount, units, positionValue: units * entry };
};
