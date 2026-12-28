import { calcDca, calcPnl, calcPositionSize } from '../utils/calculators';
import { formatValue } from './format';
import type { Format, ToolCompute, ToolInputs, ToolRow } from './types';

const value = (inputs: ToolInputs, name: string): number => inputs[name] ?? Number.NaN;

const finite = (...numbers: number[]): boolean => numbers.every(Number.isFinite);

const positive = (...numbers: number[]): boolean => finite(...numbers) && numbers.every((n) => n > 0);

const toneOf = (amount: number): ToolRow['tone'] => (amount > 0 ? 'gain' : amount < 0 ? 'loss' : undefined);

const row = (label: string, amount: number, format: Format, tone?: ToolRow['tone']): ToolRow => ({ label, value: amount, format, tone });

export const FREE_COMPUTE: Record<string, ToolCompute> = {
  dca: (i) => {
    const perPeriod = value(i, 'perPeriod');
    const periods = Math.floor(value(i, 'periods'));
    const annualRate = value(i, 'annualRate');
    if (!positive(perPeriod, periods) || !finite(annualRate)) return null;
    const result = calcDca({ perPeriod, periods, annualRatePct: annualRate });
    const step = Math.max(1, Math.ceil(periods / 24));
    const months = Array.from(new Set([0, ...Array.from({ length: Math.floor(periods / step) }, (_, k) => (k + 1) * step), periods]));
    const growth = months.map((m) => ({ x: m, y: calcDca({ perPeriod, periods: m, annualRatePct: annualRate }).futureValue }));
    const insights = [`You put in ${formatValue(result.invested, 'money')} over ${periods} months. ${annualRate === 0 ? 'With no growth assumed, value equals what you invested.' : `At ${annualRate}% a year it grows to ${formatValue(result.futureValue, 'money')}.`}`];
    if (annualRate !== 0) insights.push(`Growth supplies ${formatValue(result.futureValue > 0 ? (result.gain / result.futureValue) * 100 : 0, 'share')} of the final value.`);
    return {
      headline: { label: 'Projected value', value: result.futureValue, format: 'money', caption: `From ${formatValue(result.invested, 'money')} invested` },
      rows: [
        row('Total invested', result.invested, 'money'),
        row('Projected value', result.futureValue, 'money'),
        row('Projected gain', result.gain, 'money', toneOf(result.gain)),
      ],
      charts: [{ kind: 'area', title: 'What you put in against projected value', xLabel: 'Month', yFormat: 'money', series: [
        { name: 'Projected value', points: growth },
        { name: 'Invested', points: months.map((m) => ({ x: m, y: perPeriod * m })) },
      ] }],
      insights,
    };
  },

  pnl: (i) => {
    const buyPrice = value(i, 'buyPrice');
    const sellPrice = value(i, 'sellPrice');
    const amount = value(i, 'amount');
    const feePct = value(i, 'feePct');
    if (!positive(buyPrice, amount) || !finite(sellPrice, feePct) || sellPrice < 0) return null;
    const result = calcPnl({ buyPrice, sellPrice, amount, feePct });
    const fee = feePct / 100;
    const breakEven = (buyPrice * (1 + fee)) / (1 - fee);
    const insights = [`Fees took ${formatValue(result.fees, 'money')}, which is ${formatValue(Math.abs(result.pnl + result.fees) > 0 ? (result.fees / Math.abs(result.pnl + result.fees)) * 100 : 0, 'share')} of the price move before fees.`];
    insights.push(`You needed to sell above ${formatValue(breakEven, 'price')} to cover fees. You sold at ${formatValue(sellPrice, 'price')}.`);
    return {
      headline: { label: 'Profit or loss after fees', value: result.pnl, format: 'money', tone: toneOf(result.pnl), caption: `${formatValue(result.returnPct, 'percent')} on ${formatValue(result.cost, 'money')} cost` },
      rows: [
        row('Cost', result.cost, 'money'),
        row('Proceeds', result.proceeds, 'money'),
        row('Fees', result.fees, 'money'),
        row('Profit or loss', result.pnl, 'money', toneOf(result.pnl)),
        row('Return', result.returnPct, 'percent', toneOf(result.returnPct)),
      ],
      charts: [{ kind: 'bar', title: 'Where the money went', yFormat: 'money', series: [{ name: 'Amount', points: [
        { x: 'Cost', y: result.cost }, { x: 'Proceeds', y: result.proceeds }, { x: 'Fees', y: result.fees }, { x: 'Profit or loss', y: result.pnl },
      ] }] }],
      insights,
    };
  },

  'position-size': (i) => {
    const result = calcPositionSize({
      accountSize: value(i, 'accountSize'),
      riskPct: value(i, 'riskPct'),
      entry: value(i, 'entry'),
      stop: value(i, 'stop'),
    });
    if (!result || !positive(value(i, 'accountSize'), value(i, 'riskPct'))) return null;
    const accountSize = value(i, 'accountSize');
    const share = accountSize > 0 ? (result.positionValue / accountSize) * 100 : 0;
    const insights = [`This position is ${formatValue(share, 'share')} of your account, yet a stop-out costs only ${formatValue(result.riskAmount, 'money')}.`];
    if (share > 100) insights.push('The position is larger than your account, so it needs leverage. Check the margin you would have to put up.');
    return {
      headline: { label: 'Units to buy', value: result.units, format: 'coins', caption: `Worth ${formatValue(result.positionValue, 'money')}` },
      rows: [
        row('Amount you risk', result.riskAmount, 'money'),
        row('Units to buy', result.units, 'coins'),
        row('Position value', result.positionValue, 'money'),
        row('Share of your account', share, 'share'),
      ],
      insights,
    };
  },

  'break-even': (i) => {
    const buyPrice = value(i, 'buyPrice');
    const feePct = value(i, 'feePct');
    if (!positive(buyPrice) || !finite(feePct) || feePct < 0 || feePct >= 100) return null;
    const fee = feePct / 100;
    const breakEven = buyPrice * (1 + fee) / (1 - fee);
    return { rows: [
      row('Break-even sell price', breakEven, 'price'),
      row('Price rise needed', (breakEven / buyPrice - 1) * 100, 'percent'),
    ], note: 'Assumes the same fee on the buy and the sell.' };
  },

  'risk-reward': (i) => {
    const entry = value(i, 'entry');
    const stop = value(i, 'stop');
    const target = value(i, 'target');
    const risk = Math.abs(entry - stop);
    const reward = Math.abs(target - entry);
    if (!positive(entry, risk) || !finite(target)) return null;
    const ratio = reward / risk;
    const winRate = 100 / (1 + ratio);
    return {
      headline: { label: 'Reward to risk', value: ratio, format: 'number', tone: ratio >= 2 ? 'gain' : ratio < 1 ? 'loss' : undefined, caption: `Break-even win rate: ${formatValue(winRate, 'share')}` },
      rows: [
        row('Risk per unit', risk, 'price'),
        row('Reward per unit', reward, 'price'),
        row('Reward to risk', ratio, 'number'),
        row('Win rate needed to break even', winRate, 'share'),
      ],
      insights: [
        `You risk 1 to make ${ratio.toFixed(2)}. You need to win ${formatValue(winRate, 'share')} of trades like this just to break even.`,
        ratio < 1 ? 'The reward is smaller than the risk. Most traders look for at least 1.5 to 2.' : 'The reward is larger than the risk, which gives you room to be wrong often.',
      ],
    };
  },

  'liquidation-price': (i) => {
    const entry = value(i, 'entry');
    const leverage = value(i, 'leverage');
    const maintenancePct = value(i, 'maintenancePct');
    const isLong = value(i, 'isLong') === 1;
    if (!positive(entry) || !finite(leverage, maintenancePct) || leverage < 1 || maintenancePct < 0 || maintenancePct >= 100) return null;
    const margin = maintenancePct / 100;
    const liquidation = isLong
      ? entry * (1 - 1 / leverage + margin)
      : entry * (1 + 1 / leverage - margin);
    const distance = Math.abs(liquidation / entry - 1) * 100;
    return {
      headline: { label: 'Estimated liquidation price', value: liquidation, format: 'price', tone: 'loss', caption: `${formatValue(distance, 'share')} ${isLong ? 'below' : 'above'} your entry` },
      rows: [
        row('Estimated liquidation price', liquidation, 'price'),
        row('Move that liquidates you', distance, 'share'),
      ],
      insights: [
        `A ${formatValue(distance, 'share')} move against you closes the position. At ${leverage}x, that is the whole of your margin.`,
        leverage >= 10 ? 'At this leverage, normal daily swings in crypto can reach your liquidation price.' : 'Use a stop-loss well before this price so you choose the exit.',
      ],
      note: 'Simplified. Ignores fees, funding and the exchange’s own margin rules. Check your exchange before trading.',
    };
  },

  'recovery-needed': (i) => {
    const lossPct = value(i, 'lossPct');
    if (!finite(lossPct) || lossPct <= 0 || lossPct >= 100) return null;
    return { rows: [row('Gain needed to get back to even', (1 / (1 - lossPct / 100) - 1) * 100, 'percent')] };
  },

  roi: (i) => {
    const invested = value(i, 'invested');
    const currentValue = value(i, 'currentValue');
    if (!positive(invested) || !finite(currentValue)) return null;
    const gain = currentValue - invested;
    return { rows: [
      row('Gain or loss', gain, 'money', toneOf(gain)),
      row('Return on investment', (gain / invested) * 100, 'percent', toneOf(gain)),
    ] };
  },

  'compound-growth': (i) => {
    const principal = value(i, 'principal');
    const ratePct = value(i, 'ratePct');
    const years = value(i, 'years');
    const timesPerYear = Math.floor(value(i, 'timesPerYear'));
    if (!positive(principal, timesPerYear) || !finite(ratePct, years) || years < 0) return null;
    const finalValue = principal * (1 + ratePct / 100 / timesPerYear) ** (timesPerYear * years);
    const wholeYears = Math.max(1, Math.ceil(years));
    const curve = Array.from({ length: wholeYears + 1 }, (_, y) => ({ x: y, y: principal * (1 + ratePct / 100 / timesPerYear) ** (timesPerYear * Math.min(y, years)) }));
    const doubling = ratePct > 0 ? 72 / ratePct : null;
    return {
      headline: { label: 'Value at the end', value: finalValue, format: 'money', tone: toneOf(finalValue - principal), caption: `${formatValue(principal > 0 ? (finalValue / principal - 1) * 100 : 0, 'percent')} total growth` },
      rows: [
        row('Value at the end', finalValue, 'money'),
        row('Growth', finalValue - principal, 'money', toneOf(finalValue - principal)),
      ],
      charts: [{ kind: 'area', title: 'Growth over time', xLabel: 'Year', yFormat: 'money', series: [{ name: 'Value', points: curve }] }],
      insights: doubling ? [`At ${ratePct}% a year your money doubles about every ${doubling.toFixed(1)} years (the rule of 72).`] : undefined,
    };
  },

  'apr-to-apy': (i) => {
    const aprPct = value(i, 'aprPct');
    const timesPerYear = Math.floor(value(i, 'timesPerYear'));
    if (!finite(aprPct) || !positive(timesPerYear)) return null;
    const apy = ((1 + aprPct / 100 / timesPerYear) ** timesPerYear - 1) * 100;
    return { rows: [row('Effective yearly rate (APY)', apy, 'percent')] };
  },

  'staking-rewards': (i) => {
    const amount = value(i, 'amount');
    const price = value(i, 'price');
    const aprPct = value(i, 'aprPct');
    const days = value(i, 'days');
    if (!positive(amount, days) || !finite(price, aprPct) || price < 0 || aprPct < 0) return null;
    const perDay = amount * (aprPct / 100) / 365;
    const reward = perDay * days;
    const steps = Math.min(Math.ceil(days), 12);
    const curve = Array.from({ length: steps + 1 }, (_, k) => ({ x: Math.round((days * k) / steps), y: perDay * ((days * k) / steps) }));
    return {
      headline: { label: 'Reward over the period', value: reward, format: 'coins', tone: 'gain', caption: `Worth ${formatValue(reward * price, 'money')}` },
      rows: [
        row('Reward in coins', reward, 'coins'),
        row('Reward value', reward * price, 'money'),
        row('Reward per day (coins)', perDay, 'coins'),
        row('Reward per month (coins)', perDay * 30, 'coins'),
      ],
      charts: [{ kind: 'line', title: 'Rewards building up', xLabel: 'Day', yFormat: 'coins', series: [{ name: 'Rewards', points: curve }] }],
      note: 'Simple interest. Staking rewards vary and are not guaranteed.' };
  },

  'coin-to-coin': (i) => {
    const amount = value(i, 'amount');
    const priceFrom = value(i, 'priceFrom');
    const priceTo = value(i, 'priceTo');
    if (!positive(amount, priceFrom, priceTo)) return null;
    return { rows: [
      row('You get', (amount * priceFrom) / priceTo, 'coins'),
      row('Value you give up', amount * priceFrom, 'money'),
    ] };
  },

  'fiat-to-coin': (i) => {
    const fiat = value(i, 'fiat');
    const price = value(i, 'price');
    const feePct = value(i, 'feePct');
    if (!positive(fiat, price) || !finite(feePct) || feePct < 0 || feePct >= 100) return null;
    return { rows: [
      row('Coins you get', (fiat * (1 - feePct / 100)) / price, 'coins'),
      row('Fee paid', fiat * (feePct / 100), 'money'),
    ] };
  },

  'btc-to-sats': (i) => {
    const btc = value(i, 'btc');
    if (!finite(btc) || btc < 0) return null;
    return { rows: [row('Satoshis', btc * 100_000_000, 'sats')] };
  },

  'market-cap': (i) => {
    const price = value(i, 'price');
    const circulating = value(i, 'circulating');
    const maxSupply = value(i, 'maxSupply');
    if (!positive(price, circulating) || !finite(maxSupply) || maxSupply < 0) return null;
    const rows = [row('Market cap', price * circulating, 'money')];
    if (maxSupply > 0) rows.push(row('Fully diluted value', price * maxSupply, 'money'));
    return { rows };
  },

  'market-share': (i) => {
    const coinCap = value(i, 'coinCap');
    const totalCap = value(i, 'totalCap');
    if (!finite(coinCap) || coinCap < 0 || !positive(totalCap)) return null;
    return { rows: [row('Share of total market value', (coinCap / totalCap) * 100, 'percent')] };
  },

  'average-cost': (i) => {
    const qty1 = value(i, 'qty1');
    const price1 = value(i, 'price1');
    const qty2 = value(i, 'qty2');
    const price2 = value(i, 'price2');
    if (!positive(qty1, price1, qty2, price2)) return null;
    const totalQty = qty1 + qty2;
    const totalCost = qty1 * price1 + qty2 * price2;
    return { rows: [
      row('Average cost per unit', totalCost / totalQty, 'price'),
      row('Total cost', totalCost, 'money'),
      row('Total amount', totalQty, 'coins'),
    ] };
  },
};
