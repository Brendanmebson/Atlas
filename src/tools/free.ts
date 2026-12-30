import { calcDca, calcPnl, calcPositionSize } from '../utils/calculators';
import { formatValue } from './format';
import { ADVANCED_COMPUTE } from './advanced';
import type { Format, ToolCompute, ToolInputs, ToolRow } from './types';

const value = (inputs: ToolInputs, name: string): number => inputs[name] ?? Number.NaN;

const finite = (...numbers: number[]): boolean => numbers.every(Number.isFinite);

const positive = (...numbers: number[]): boolean => finite(...numbers) && numbers.every((n) => n > 0);

const toneOf = (amount: number): ToolRow['tone'] => (amount > 0 ? 'gain' : amount < 0 ? 'loss' : undefined);

const row = (label: string, amount: number, format: Format, tone?: ToolRow['tone']): ToolRow => ({ label, value: amount, format, tone });

const BASIC_COMPUTE: Record<string, ToolCompute> = {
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
    const accountSize = value(i, 'accountSize');
    const riskPct = value(i, 'riskPct');
    const entry = value(i, 'entry');
    const stop = value(i, 'stop');
    const result = calcPositionSize({ accountSize, riskPct, entry, stop });
    if (!result || !positive(accountSize, riskPct)) return null;
    const share = (result.positionValue / accountSize) * 100;
    const stopDistance = (Math.abs(entry - stop) / entry) * 100;
    const sizeAt = (pct: number) => calcPositionSize({ accountSize, riskPct: pct, entry, stop });
    const levels = Array.from(new Set([0.25, 0.5, 1, 2, 3, 5, riskPct])).sort((a, b) => a - b);
    const insights = [`This position is ${formatValue(share, 'share')} of your account, yet a stop-out costs only ${formatValue(result.riskAmount, 'money')}.`];
    insights.push(`Your stop sits ${formatValue(stopDistance, 'share')} from entry. A tighter stop allows a bigger position for the same risk, but normal price noise will hit it more often.`);
    if (share > 100) insights.push('The position is larger than your account, so it needs leverage. Check the margin you would have to put up.');
    if (riskPct > 2) insights.push('Risking more than 2% a trade means a short losing streak does real damage. Ten losses in a row at this size costs about ' + formatValue((1 - (1 - riskPct / 100) ** 10) * 100, 'share') + ' of the account.');
    return {
      headline: { label: 'Units to buy', value: result.units, format: 'coins', caption: `Worth ${formatValue(result.positionValue, 'money')}` },
      rows: [
        row('Amount you risk', result.riskAmount, 'money'),
        row('Units to buy', result.units, 'coins'),
        row('Position value', result.positionValue, 'money'),
        row('Share of your account', share, 'share'),
        row('Stop distance from entry', stopDistance, 'share'),
      ],
      charts: [{ kind: 'bar', title: 'Position value at different risk levels', yFormat: 'money', series: [{ name: 'Position value', points: levels.map((p) => ({ x: `${p}%`, y: sizeAt(p)?.positionValue ?? 0 })) }] }],
      tables: [{ title: 'Size at other risk levels', columns: [{ label: 'Risk per trade', format: 'share' }, { label: 'Amount at risk', format: 'money' }, { label: 'Units', format: 'coins' }, { label: 'Position value', format: 'money' }, { label: 'Share of account', format: 'share' }],
        rows: levels.map((p) => { const r = sizeAt(p); return [p, r?.riskAmount ?? 0, r?.units ?? 0, r?.positionValue ?? 0, r ? (r.positionValue / accountSize) * 100 : 0]; }) }],
      insights,
    };
  },

  'break-even': (i) => {
    const buyPrice = value(i, 'buyPrice');
    const feePct = value(i, 'feePct');
    if (!positive(buyPrice) || !finite(feePct) || feePct < 0 || feePct >= 100) return null;
    const at = (pct: number) => (buyPrice * (1 + pct / 100)) / (1 - pct / 100);
    const breakEven = at(feePct);
    const rise = (breakEven / buyPrice - 1) * 100;
    const fees = Array.from(new Set([0, 0.1, 0.25, 0.5, 1, 1.5, 2, feePct])).sort((a, b) => a - b);
    return {
      headline: { label: 'Break-even sell price', value: breakEven, format: 'price', caption: `${formatValue(rise, 'share')} above your buy price` },
      rows: [
        row('Break-even sell price', breakEven, 'price'),
        row('Price rise needed', rise, 'percent'),
        row('Fees on the buy side (per 1 unit)', buyPrice * (feePct / 100), 'price'),
      ],
      charts: [{ kind: 'line', title: 'Break-even price as the fee grows', xLabel: 'Fee per trade (%)', yFormat: 'price', series: [{ name: 'Break-even price', points: fees.map((f) => ({ x: f, y: at(f) })) }] }],
      tables: [{ title: 'Break-even at other fee levels', columns: [{ label: 'Fee per trade', format: 'share' }, { label: 'Break-even price', format: 'price' }, { label: 'Rise needed', format: 'percent' }],
        rows: fees.map((f) => [f, at(f), (at(f) / buyPrice - 1) * 100]) }],
      insights: [`Fees on both sides cost you ${formatValue(rise, 'share')} before you make a cent. Doubling the fee to ${formatValue(feePct * 2, 'share')} would push that to ${formatValue((at(feePct * 2) / buyPrice - 1) * 100, 'share')}.`],
      note: 'Assumes the same fee on the buy and the sell.',
    };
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
    const expectancy = (rate: number) => (rate / 100) * ratio - (1 - rate / 100);
    const rates = [30, 40, 50, 60, 70];
    const sane = (stop < entry && target > entry) || (stop > entry && target < entry);
    const insights = [
      `You risk 1 to make ${ratio.toFixed(2)}. You need to win ${formatValue(winRate, 'share')} of trades like this just to break even.`,
      ratio < 1 ? 'The reward is smaller than the risk. Most traders look for at least 1.5 to 2.' : 'The reward is larger than the risk, which gives you room to be wrong often.',
    ];
    if (!sane) insights.push('Your stop and target are on the same side of entry, so this is not a normal long or short setup. Check the prices.');
    return {
      headline: { label: 'Reward to risk', value: ratio, format: 'number', tone: ratio >= 2 ? 'gain' : ratio < 1 ? 'loss' : undefined, caption: `Break-even win rate: ${formatValue(winRate, 'share')}` },
      rows: [
        row('Risk per unit', risk, 'price'),
        row('Reward per unit', reward, 'price'),
        row('Risk as share of entry', (risk / entry) * 100, 'share'),
        row('Reward as share of entry', (reward / entry) * 100, 'share'),
        row('Reward to risk', ratio, 'number'),
        row('Win rate needed to break even', winRate, 'share'),
      ],
      charts: [{ kind: 'bar', title: 'Expected result per trade, in units of risk', yFormat: 'number', series: [{ name: 'Expected result', points: rates.map((r) => ({ x: `${r}% wins`, y: expectancy(r) })) }] }],
      tables: [{ title: 'What your win rate does to the result', columns: [{ label: 'Win rate', format: 'share' }, { label: 'Expected per trade (x risk)', format: 'number', tone: true }, { label: 'After 20 trades (x risk)', format: 'number', tone: true }],
        rows: rates.map((r) => [r, expectancy(r), expectancy(r) * 20]) }],
      insights,
    };
  },

  'liquidation-price': (i) => {
    const entry = value(i, 'entry');
    const leverage = value(i, 'leverage');
    const maintenancePct = value(i, 'maintenancePct');
    const isLong = value(i, 'isLong') === 1;
    if (!positive(entry) || !finite(leverage, maintenancePct) || leverage < 1 || maintenancePct < 0 || maintenancePct >= 100) return null;
    const margin = maintenancePct / 100;
    const liqAt = (lev: number) => (isLong ? entry * (1 - 1 / lev + margin) : entry * (1 + 1 / lev - margin));
    const liquidation = liqAt(leverage);
    const distance = Math.abs(liquidation / entry - 1) * 100;
    const levels = Array.from(new Set([1, 2, 3, 5, 10, 20, 50, leverage])).sort((a, b) => a - b);
    return {
      headline: { label: 'Estimated liquidation price', value: liquidation, format: 'price', tone: 'loss', caption: `${formatValue(distance, 'share')} ${isLong ? 'below' : 'above'} your entry` },
      rows: [
        row('Estimated liquidation price', liquidation, 'price'),
        row('Move that liquidates you', distance, 'share'),
        row('Margin as share of position', 100 / leverage, 'share'),
        row('Loss per 1% adverse move (of your margin)', leverage, 'share'),
      ],
      charts: [{ kind: 'bar', title: 'How far price can move against you, by leverage', yFormat: 'share', series: [{ name: 'Distance to liquidation', points: levels.map((l) => ({ x: `${l}x`, y: Math.abs(liqAt(l) / entry - 1) * 100 })) }] }],
      tables: [{ title: 'Liquidation at other leverage levels', columns: [{ label: 'Leverage', format: 'number' }, { label: 'Liquidation price', format: 'price' }, { label: 'Distance from entry', format: 'share' }],
        rows: levels.map((l) => [l, liqAt(l), Math.abs(liqAt(l) / entry - 1) * 100]) }],
      insights: [
        `A ${formatValue(distance, 'share')} move against you closes the position. At ${leverage}x, every 1% move changes your margin by ${leverage}%.`,
        leverage >= 10 ? 'At this leverage, normal daily swings in crypto can reach your liquidation price.' : 'Use a stop-loss well before this price so you choose the exit.',
      ],
      note: 'Simplified. Ignores fees, funding and the exchange’s own margin rules. Check your exchange before trading.',
    };
  },

  'recovery-needed': (i) => {
    const lossPct = value(i, 'lossPct');
    if (!finite(lossPct) || lossPct <= 0 || lossPct >= 100) return null;
    const need = (l: number) => (1 / (1 - l / 100) - 1) * 100;
    const needed = need(lossPct);
    const losses = [10, 20, 30, 40, 50, 60, 70, 80, 90];
    const curve = Array.from({ length: 19 }, (_, k) => 5 * (k + 1)).map((l) => ({ x: l, y: need(l) }));
    return {
      headline: { label: 'Gain needed to get back to even', value: needed, format: 'percent', caption: `After a ${formatValue(lossPct, 'share')} fall` },
      rows: [
        row('Gain needed to get back to even', needed, 'percent'),
        row('Left of your value', 100 - lossPct, 'share'),
        row('Multiple needed', 1 / (1 - lossPct / 100), 'number'),
      ],
      charts: [{ kind: 'line', title: 'The deeper the loss, the steeper the climb back', xLabel: 'Loss (%)', yFormat: 'percent', series: [{ name: 'Gain needed', points: curve }] }],
      tables: [{ title: 'Recovery at other loss levels', columns: [{ label: 'Loss', format: 'share' }, { label: 'Gain needed', format: 'percent' }],
        rows: losses.map((l) => [l, need(l)]) }],
      insights: [`Losing ${formatValue(lossPct, 'share')} needs a ${formatValue(needed, 'percent')} gain to recover, because the gain applies to a smaller balance.`],
    };
  },

  roi: (i) => {
    const invested = value(i, 'invested');
    const currentValue = value(i, 'currentValue');
    if (!positive(invested) || !finite(currentValue)) return null;
    const gain = currentValue - invested;
    const roi = (gain / invested) * 100;
    const multiple = currentValue / invested;
    const insights = [gain >= 0 ? `You have made ${formatValue(gain, 'money')} on ${formatValue(invested, 'money')}, a ${multiple.toFixed(2)}x multiple.` : `You are down ${formatValue(-gain, 'money')}. Getting back to even needs a ${formatValue((invested / Math.max(currentValue, 1e-9) - 1) * 100, 'percent')} gain from here.`];
    insights.push(`To double your original amount the value needs to reach ${formatValue(invested * 2, 'money')}.`);
    return {
      headline: { label: 'Return on investment', value: roi, format: 'percent', tone: toneOf(gain), caption: `${formatValue(gain, 'money')} ${gain >= 0 ? 'gain' : 'loss'}` },
      rows: [
        row('Gain or loss', gain, 'money', toneOf(gain)),
        row('Return on investment', roi, 'percent', toneOf(gain)),
        row('Multiple of your money', multiple, 'number'),
      ],
      charts: [{ kind: 'bar', title: 'Put in against worth now', yFormat: 'money', series: [{ name: 'Amount', points: [{ x: 'Invested', y: invested }, { x: 'Worth now', y: currentValue }, { x: 'Gain or loss', y: gain }] }] }],
      tables: [{ title: 'Where the value would put your return', columns: [{ label: 'Value', format: 'money' }, { label: 'Gain or loss', format: 'money', tone: true }, { label: 'Return', format: 'percent', tone: true }],
        rows: [0.5, 0.75, 1, 1.5, 2, 3].map((m) => [invested * m, invested * m - invested, (m - 1) * 100]) }],
      insights,
    };
  },

  'compound-growth': (i) => {
    const principal = value(i, 'principal');
    const ratePct = value(i, 'ratePct');
    const years = value(i, 'years');
    const timesPerYear = Math.floor(value(i, 'timesPerYear'));
    if (!positive(principal, timesPerYear) || !finite(ratePct, years) || years < 0) return null;
    const grow = (n: number, t: number) => principal * (1 + ratePct / 100 / n) ** (n * t);
    const finalValue = grow(timesPerYear, years);
    const simple = principal * (1 + (ratePct / 100) * years);
    const wholeYears = Math.max(1, Math.ceil(years));
    const ticks = Array.from({ length: wholeYears + 1 }, (_, y) => Math.min(y, years));
    const doubling = ratePct > 0 ? Math.log(2) / (timesPerYear * Math.log(1 + ratePct / 100 / timesPerYear)) : null;
    const frequencies: [string, number][] = [['Yearly', 1], ['Quarterly', 4], ['Monthly', 12], ['Daily', 365]];
    const insights: string[] = [];
    if (doubling) insights.push(`At ${ratePct}% a year your money doubles in about ${doubling.toFixed(1)} years (the rule of 72 says ${(72 / ratePct).toFixed(1)}).`);
    if (years > 0 && ratePct > 0) insights.push(`Compounding adds ${formatValue(finalValue - simple, 'money')} over simple interest. That gap widens the longer you wait.`);
    return {
      headline: { label: 'Value at the end', value: finalValue, format: 'money', tone: toneOf(finalValue - principal), caption: `${formatValue(principal > 0 ? (finalValue / principal - 1) * 100 : 0, 'percent')} total growth` },
      rows: [
        row('Value at the end', finalValue, 'money'),
        row('Growth', finalValue - principal, 'money', toneOf(finalValue - principal)),
        row('Same rate without compounding', simple, 'money'),
        row('Extra from compounding', finalValue - simple, 'money', toneOf(finalValue - simple)),
        row('Effective yearly rate', ((1 + ratePct / 100 / timesPerYear) ** timesPerYear - 1) * 100, 'percent'),
      ],
      charts: [{ kind: 'area', title: 'Compounded against simple growth', xLabel: 'Year', yFormat: 'money', series: [
        { name: 'Compounded', points: ticks.map((t, y) => ({ x: y, y: grow(timesPerYear, t) })) },
        { name: 'Simple interest', points: ticks.map((t, y) => ({ x: y, y: principal * (1 + (ratePct / 100) * t) })) },
      ] }],
      tables: [{ title: 'Same rate, different compounding', columns: [{ label: 'Compounding' }, { label: 'Value at the end', format: 'money' }, { label: 'Growth', format: 'money', tone: true }],
        rows: frequencies.map(([label, n]) => [label, grow(n, years), grow(n, years) - principal]) }],
      insights,
    };
  },

  'apr-to-apy': (i) => {
    const aprPct = value(i, 'aprPct');
    const timesPerYear = Math.floor(value(i, 'timesPerYear'));
    if (!finite(aprPct) || !positive(timesPerYear)) return null;
    const apyAt = (n: number) => ((1 + aprPct / 100 / n) ** n - 1) * 100;
    const apy = apyAt(timesPerYear);
    const frequencies: [string, number][] = [['Yearly', 1], ['Quarterly', 4], ['Monthly', 12], ['Weekly', 52], ['Daily', 365], ['Hourly', 8760]];
    return {
      headline: { label: 'Effective yearly rate (APY)', value: apy, format: 'percent', caption: `${formatValue(apy - aprPct, 'percent')} more than the stated ${formatValue(aprPct, 'share')}` },
      rows: [
        row('Effective yearly rate (APY)', apy, 'percent'),
        row('Extra from compounding', apy - aprPct, 'percent'),
        row('Continuous compounding limit', (Math.exp(aprPct / 100) - 1) * 100, 'percent'),
        row('Return on 1,000 after a year', 1000 * apy / 100, 'money'),
      ],
      charts: [{ kind: 'bar', title: 'APY by how often rewards compound', yFormat: 'percent', series: [{ name: 'APY', points: frequencies.map(([label, n]) => ({ x: label, y: apyAt(n) })) }] }],
      tables: [{ title: 'Same APR, different compounding', columns: [{ label: 'Compounding' }, { label: 'APY', format: 'percent' }, { label: 'On 1,000', format: 'money' }],
        rows: frequencies.map(([label, n]) => [label, apyAt(n), 1000 * apyAt(n) / 100]) }],
      insights: ['Compounding more often helps, but with diminishing returns. Going from daily to hourly adds almost nothing.', 'Compare products by APY, not APR. A high APR with no compounding can pay less than a lower APR that compounds.'],
    };
  },

  'staking-rewards': (i, picked = []) => {
    const sym = picked[0] ? ` (${picked[0]})` : '';
    const amount = value(i, 'amount');
    const price = value(i, 'price');
    const aprPct = value(i, 'aprPct');
    const days = value(i, 'days');
    if (!positive(amount, days) || !finite(price, aprPct) || price < 0 || aprPct < 0) return null;
    const perDay = amount * (aprPct / 100) / 365;
    const reward = perDay * days;
    const compounded = amount * ((1 + aprPct / 100 / 365) ** days - 1);
    const steps = Math.min(Math.ceil(days), 12);
    const at = (k: number) => Math.round((days * k) / steps);
    const curve = Array.from({ length: steps + 1 }, (_, k) => ({ x: at(k), y: perDay * at(k) }));
    const compCurve = Array.from({ length: steps + 1 }, (_, k) => ({ x: at(k), y: amount * ((1 + aprPct / 100 / 365) ** at(k) - 1) }));
    const periods: [string, number][] = [['1 week', 7], ['1 month', 30], ['3 months', 90], ['6 months', 180], ['1 year', 365]];
    return {
      headline: { label: `Reward over the period${sym}`, value: reward, format: 'coins', tone: 'gain', caption: `Worth ${formatValue(reward * price, 'money')}` },
      rows: [
        row('Reward in coins', reward, 'coins'),
        row('Reward value', reward * price, 'money'),
        row('Reward per day (coins)', perDay, 'coins'),
        row('Reward per month (coins)', perDay * 30, 'coins'),
        row('Reward if compounded daily (coins)', compounded, 'coins'),
        row('Extra from compounding (coins)', compounded - reward, 'coins'),
      ],
      charts: [{ kind: 'line', title: 'Rewards building up', xLabel: 'Day', yFormat: 'coins', series: [{ name: 'Simple', points: curve }, { name: 'Compounded daily', points: compCurve }] }],
      tables: [{ title: 'Rewards over other periods', columns: [{ label: 'Period' }, { label: 'Simple (coins)', format: 'coins' }, { label: 'Compounded (coins)', format: 'coins' }, { label: 'Value (simple)', format: 'money' }],
        rows: periods.map(([label, d]) => [label, perDay * d, amount * ((1 + aprPct / 100 / 365) ** d - 1), perDay * d * price]) }],
      insights: [`Staking ${formatValue(amount * price, 'money')} at ${aprPct}% earns about ${formatValue(perDay * price, 'money')} a day at today's price. If the coin falls ${formatValue(Math.min(aprPct, 100), 'share')}, a year of rewards is wiped out in value.`],
      note: 'Simple interest unless stated. Staking rewards vary and are not guaranteed.' };
  },

  'coin-to-coin': (i, coins = []) => {
    const amount = value(i, 'amount');
    const priceFrom = value(i, 'priceFrom');
    const priceTo = value(i, 'priceTo');
    if (!positive(amount, priceFrom, priceTo)) return null;
    const from = coins[0] || 'held coin';
    const to = coins[1] || 'wanted coin';
    const get = (target: number) => (amount * priceFrom) / target;
    const moves = [-50, -25, -10, 0, 10, 25, 50, 100];
    return {
      headline: { label: `You get (${to})`, value: get(priceTo), format: 'coins', caption: `For ${formatValue(amount, 'coins')} ${from}, worth ${formatValue(amount * priceFrom, 'money')}` },
      rows: [
        row(`You get (${to})`, get(priceTo), 'coins'),
        row(`Value you give up (${from})`, amount * priceFrom, 'money'),
        row(`1 ${from} buys (${to})`, priceFrom / priceTo, 'coins'),
        row(`1 ${to} costs (${from})`, priceTo / priceFrom, 'coins'),
      ],
      charts: [{ kind: 'line', title: `What you get as the price of ${to} moves`, xLabel: 'Price change (%)', yFormat: 'coins', series: [{ name: `${to} you get`, points: moves.map((m) => ({ x: m, y: get(priceTo * (1 + m / 100)) })) }] }],
      tables: [{ title: `If the price of ${to} changes`, columns: [{ label: 'Price change', format: 'percent' }, { label: 'Its price', format: 'price' }, { label: `${to} you get`, format: 'coins' }],
        rows: moves.map((m) => [m, priceTo * (1 + m / 100), get(priceTo * (1 + m / 100))]) }],
      insights: ['This uses market prices with no fee or slippage. Real swaps cost a little more, especially for large amounts.'],
    };
  },

  'fiat-to-coin': (i, picked = []) => {
    const sym = picked[0] ? ` (${picked[0]})` : '';
    const fiat = value(i, 'fiat');
    const price = value(i, 'price');
    const feePct = value(i, 'feePct');
    if (!positive(fiat, price) || !finite(feePct) || feePct < 0 || feePct >= 100) return null;
    const coinsAt = (f: number) => (fiat * (1 - f / 100)) / price;
    const coins = coinsAt(feePct);
    const fees = Array.from(new Set([0, 0.1, 0.5, 1, 1.5, 2, 3, feePct])).sort((a, b) => a - b);
    return {
      headline: { label: `Coins you get${sym}`, value: coins, format: 'coins', caption: `After ${formatValue(fiat * (feePct / 100), 'money')} in fees` },
      rows: [
        row(`Coins you get${sym}`, coins, 'coins'),
        row('Fee paid', fiat * (feePct / 100), 'money'),
        row('Spent on coins', fiat * (1 - feePct / 100), 'money'),
        row('Effective price per coin', fiat / coins, 'price'),
        row('Coins lost to the fee', coinsAt(0) - coins, 'coins'),
      ],
      charts: [{ kind: 'line', title: 'Coins you get as the fee rises', xLabel: 'Fee (%)', yFormat: 'coins', series: [{ name: 'Coins', points: fees.map((f) => ({ x: f, y: coinsAt(f) })) }] }],
      tables: [{ title: 'The same buy at other fees', columns: [{ label: 'Fee', format: 'share' }, { label: 'Fee paid', format: 'money' }, { label: 'Coins', format: 'coins' }, { label: 'Effective price', format: 'price' }],
        rows: fees.map((f) => [f, fiat * (f / 100), coinsAt(f), fiat / coinsAt(f)]) }],
      insights: [`The fee makes each coin effectively cost ${formatValue(fiat / coins, 'price')} instead of ${formatValue(price, 'price')}. The price has to rise ${formatValue((fiat / coins / price - 1) * 100, 'share')} before you are even.`],
    };
  },

  'btc-to-sats': (i) => {
    const btc = value(i, 'btc');
    if (!finite(btc) || btc < 0) return null;
    const sats = btc * 100_000_000;
    const ladder: [string, number][] = [['1 sat', 1], ['1,000 sats', 1000], ['100,000 sats', 100_000], ['1,000,000 sats', 1_000_000], ['0.1 BTC', 10_000_000], ['1 BTC', 100_000_000]];
    return {
      headline: { label: 'Satoshis', value: sats, format: 'sats', caption: `${formatValue(btc, 'coins')} BTC` },
      rows: [
        row('Satoshis', sats, 'sats'),
        row('Millibitcoin (mBTC)', btc * 1000, 'number'),
        row('Microbitcoin (bits)', btc * 1_000_000, 'number'),
        row('Share of one bitcoin', btc * 100, 'share'),
        row('Share of all bitcoin that will exist', (btc / 21_000_000) * 100, 'share'),
      ],
      charts: [{ kind: 'bar', title: 'Your amount against common sizes (in BTC)', yFormat: 'coins', series: [{ name: 'BTC', points: [{ x: '1,000 sats', y: 0.00001 }, { x: '100,000 sats', y: 0.001 }, { x: 'Yours', y: btc }, { x: '0.1 BTC', y: 0.1 }] }] }],
      tables: [{ title: 'Reference sizes', columns: [{ label: 'Amount' }, { label: 'Sats', format: 'sats' }, { label: 'BTC', format: 'coins' }],
        rows: ladder.map(([label, s]) => [label, s, s / 100_000_000]) }],
      insights: [`There are ${formatValue(21_000_000 * 1e8, 'sats')} sats in the final supply of 21 million bitcoin, so your amount is a tiny slice of it.`],
    };
  },

  'market-cap': (i) => {
    const price = value(i, 'price');
    const circulating = value(i, 'circulating');
    const maxSupply = value(i, 'maxSupply');
    if (!positive(price, circulating) || !finite(maxSupply) || maxSupply < 0) return null;
    const cap = price * circulating;
    const hasMax = maxSupply > 0;
    const fdv = hasMax ? price * maxSupply : cap;
    const unlocked = hasMax ? (circulating / maxSupply) * 100 : 100;
    const rows = [row('Market cap', cap, 'money')];
    if (hasMax) rows.push(row('Fully diluted value', fdv, 'money'), row('Supply already circulating', unlocked, 'share'), row('Supply still to enter circulation', Math.max(0, maxSupply - circulating), 'coins'));
    const insights: string[] = [];
    if (hasMax && unlocked < 50) insights.push(`Only ${formatValue(unlocked, 'share')} of supply is circulating. New coins coming into circulation can weigh on the price, so the fully diluted value of ${formatValue(fdv, 'money')} is the fairer size.`);
    else if (hasMax) insights.push(`${formatValue(unlocked, 'share')} of supply is already circulating, so dilution is a smaller worry here.`);
    else insights.push('With no maximum supply, the market cap is the only measure of size. New coins may keep being created.');
    const multiples = [0.5, 1, 2, 5, 10];
    return {
      headline: { label: 'Market cap', value: cap, format: 'money', caption: hasMax ? `Fully diluted ${formatValue(fdv, 'money')}` : undefined },
      rows,
      charts: hasMax ? [{ kind: 'bar', title: 'Market cap against fully diluted value', yFormat: 'money', series: [{ name: 'Value', points: [{ x: 'Market cap', y: cap }, { x: 'Fully diluted', y: fdv }] }] }] : undefined,
      tables: [{ title: 'If the price changes', columns: [{ label: 'Price multiple', format: 'number' }, { label: 'Price', format: 'price' }, { label: 'Market cap', format: 'money' }, ...(hasMax ? [{ label: 'Fully diluted', format: 'money' as const }] : [])],
        rows: multiples.map((m) => [m, price * m, price * m * circulating, ...(hasMax ? [price * m * maxSupply] : [])]) }],
      insights,
    };
  },

  'market-share': (i) => {
    const coinCap = value(i, 'coinCap');
    const totalCap = value(i, 'totalCap');
    if (!finite(coinCap) || coinCap < 0 || !positive(totalCap)) return null;
    const share = (coinCap / totalCap) * 100;
    const shareAfter = (m: number) => ((coinCap * m) / (totalCap - coinCap + coinCap * m)) * 100;
    const multiples = [0.5, 1, 2, 5, 10];
    return {
      headline: { label: 'Share of total market value', value: share, format: 'percent', caption: `${formatValue(coinCap, 'money')} of ${formatValue(totalCap, 'money')}` },
      rows: [
        row('Share of total market value', share, 'percent'),
        row('Rest of the market', Math.max(0, totalCap - coinCap), 'money'),
        row('Coin is this many times smaller than the market', coinCap > 0 ? totalCap / coinCap : 0, 'number'),
      ],
      charts: [{ kind: 'bar', title: 'This coin against the rest of the market', yFormat: 'money', series: [{ name: 'Market cap', points: [{ x: 'This coin', y: coinCap }, { x: 'Everything else', y: Math.max(0, totalCap - coinCap) }] }] }],
      tables: [{ title: 'If only this coin grew, with the rest flat', columns: [{ label: 'Coin grows by', format: 'number' }, { label: 'Its market cap', format: 'money' }, { label: 'New share', format: 'percent' }],
        rows: multiples.map((m) => [m, coinCap * m, shareAfter(m)]) }],
      insights: [coinCap > totalCap ? 'The coin is worth more than the total you entered, so the total is probably too small.' : `Growth gets harder as share rises: doubling this coin lifts its share to ${formatValue(shareAfter(2), 'share')}, not ${formatValue(share * 2, 'share')}, because the total grows too.`],
    };
  },

  'average-cost': (i, picked = []) => {
    const sym = picked[0] ? ` ${picked[0]}` : '';
    const qty1 = value(i, 'qty1');
    const price1 = value(i, 'price1');
    const qty2 = value(i, 'qty2');
    const price2 = value(i, 'price2');
    if (!positive(qty1, price1, qty2, price2)) return null;
    const totalQty = qty1 + qty2;
    const totalCost = qty1 * price1 + qty2 * price2;
    const average = totalCost / totalQty;
    const pnlAt = (p: number) => totalQty * p - totalCost;
    const lo = Math.min(price1, price2);
    const hi = Math.max(price1, price2);
    const prices = [lo * 0.5, lo * 0.75, lo, average, hi, hi * 1.25, hi * 1.5];
    return {
      headline: { label: `Average cost per${sym || ' unit'}`, value: average, format: 'price', caption: `${formatValue(totalQty, 'coins')} for ${formatValue(totalCost, 'money')}` },
      rows: [
        row(`Average cost per${sym || ' unit'}`, average, 'price'),
        row('Total cost', totalCost, 'money'),
        row('Total amount', totalQty, 'coins'),
        row('Share of money in the first buy', ((qty1 * price1) / totalCost) * 100, 'share'),
        row('Simple average of the two prices', (price1 + price2) / 2, 'price'),
        row('Break-even price', average, 'price'),
      ],
      charts: [{ kind: 'bar', title: 'Money put into each buy', yFormat: 'money', series: [{ name: 'Cost', points: [{ x: 'First buy', y: qty1 * price1 }, { x: 'Second buy', y: qty2 * price2 }] }] }],
      tables: [{ title: 'Profit or loss at different prices', columns: [{ label: 'Price', format: 'price' }, { label: 'Profit or loss', format: 'money', tone: true }, { label: 'Return', format: 'percent', tone: true }],
        rows: prices.map((p) => [p, pnlAt(p), (pnlAt(p) / totalCost) * 100]) }],
      insights: [`Your average is ${formatValue(average, 'price')}, not the plain midpoint ${formatValue((price1 + price2) / 2, 'price')}, because the ${qty1 * price1 > qty2 * price2 ? 'first' : 'second'} buy was the bigger one.`],
    };
  },
};

export const FREE_COMPUTE: Record<string, ToolCompute> = { ...BASIC_COMPUTE, ...ADVANCED_COMPUTE };
