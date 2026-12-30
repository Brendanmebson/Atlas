import { formatValue } from './format';
import type { ChartPoint, Format, ToolCompute, ToolInputs, ToolResult, ToolRow, ToolTable } from './types';

// Formulas for the advanced tools. They run in the browser, like the rest.

const value = (inputs: ToolInputs, name: string): number => inputs[name] ?? Number.NaN;

const finite = (...numbers: number[]): boolean => numbers.every(Number.isFinite);

const positive = (...numbers: number[]): boolean => finite(...numbers) && numbers.every((n) => n > 0);

const nonNegative = (...numbers: number[]): boolean => finite(...numbers) && numbers.every((n) => n >= 0);

const toneOf = (amount: number): ToolRow['tone'] => (amount > 0 ? 'gain' : amount < 0 ? 'loss' : undefined);

const row = (label: string, amount: number, format: Format, tone?: ToolRow['tone']): ToolRow => ({ label, value: amount, format, tone });

const problem = (message: string): ToolResult => ({ rows: [], problem: message });

const money = (amount: number): string => formatValue(amount, 'money');

const share = (amount: number): string => formatValue(amount, 'share');

const missing = 'Some fields are empty or not numbers. Fill in every field.';

// ───────────────────────── Tax-lot optimizer ─────────────────────────

interface Lot { label: string; qty: number; price: number; days: number }

interface Piece { lot: string; qty: number; price: number; days: number }

const takeInOrder = (lots: Lot[], sellQty: number): Piece[] => {
  const pieces: Piece[] = [];
  let left = sellQty;
  lots.forEach((lot) => {
    if (left <= 0) return;
    const qty = Math.min(left, lot.qty);
    pieces.push({ lot: lot.label, qty, price: lot.price, days: lot.days });
    left -= qty;
  });
  return pieces;
};

const takeProportionally = (lots: Lot[], sellQty: number): Piece[] => {
  const total = lots.reduce((sum, lot) => sum + lot.qty, 0);
  const averagePrice = lots.reduce((sum, lot) => sum + lot.qty * lot.price, 0) / total;
  return lots.map((lot) => ({ lot: lot.label, qty: (lot.qty / total) * sellQty, price: averagePrice, days: lot.days }));
};

const taxOn = (shortGain: number, longGain: number, shortRate: number, longRate: number): number => {
  let s = shortGain;
  let l = longGain;
  // A loss in one bucket offsets a gain in the other.
  if (s < 0 && l > 0) { l = Math.max(0, l + s); s = 0; }
  else if (l < 0 && s > 0) { s = Math.max(0, s + l); l = 0; }
  return Math.max(0, s) * (shortRate / 100) + Math.max(0, l) * (longRate / 100);
};

const taxLots: ToolCompute = (i) => {
  const lotInputs = [1, 2, 3, 4].map((n) => ({
    label: `Lot ${n}`, qty: value(i, `lot${n}Qty`), price: value(i, `lot${n}Price`), days: value(i, `lot${n}Days`),
  }));
  const sellQty = value(i, 'sellQty');
  const sellPrice = value(i, 'sellPrice');
  const shortRate = value(i, 'shortRate');
  const longRate = value(i, 'longRate');
  const longDays = value(i, 'longDays');
  if (lotInputs.some((lot) => !nonNegative(lot.qty, lot.price, lot.days)) || !finite(sellQty, sellPrice, shortRate, longRate, longDays)) return problem(missing);

  const lots = lotInputs.filter((lot) => lot.qty > 0);
  if (lots.length === 0) return problem('Enter at least one lot with an amount above 0.');
  if (lots.some((lot) => lot.price <= 0)) return problem('Every lot you use needs a buy price above 0.');
  if (!(sellQty > 0) || sellPrice < 0) return problem('Enter the amount sold and a sell price.');
  const held = lots.reduce((sum, lot) => sum + lot.qty, 0);
  if (sellQty > held + 1e-9) return problem(`You are selling ${sellQty} but your lots hold only ${held}.`);

  const proceeds = sellQty * sellPrice;
  const methods = [
    { name: 'First in, first out', pieces: takeInOrder(lots, sellQty) },
    { name: 'Last in, first out', pieces: takeInOrder([...lots].reverse(), sellQty) },
    { name: 'Highest cost first', pieces: takeInOrder([...lots].sort((a, b) => b.price - a.price), sellQty) },
    { name: 'Average cost', pieces: takeProportionally(lots, sellQty) },
  ].map((method) => {
    let cost = 0;
    let shortGain = 0;
    let longGain = 0;
    method.pieces.forEach((piece) => {
      const gain = piece.qty * (sellPrice - piece.price);
      cost += piece.qty * piece.price;
      if (piece.days > longDays) longGain += gain; else shortGain += gain;
    });
    const gain = proceeds - cost;
    const tax = taxOn(shortGain, longGain, shortRate, longRate);
    return { ...method, cost, gain, shortGain, longGain, tax, afterTax: gain - tax };
  });

  const best = methods.reduce((a, b) => (b.tax < a.tax - 1e-9 ? b : a));
  const worst = methods.reduce((a, b) => (b.tax > a.tax + 1e-9 ? b : a));
  const saved = worst.tax - best.tax;

  const insights: string[] = [];
  if (saved > 0.005) {
    insights.push(`${best.name} gives the lowest estimated tax at ${money(best.tax)}. ${worst.name} gives the highest at ${money(worst.tax)}, so the choice is worth ${money(saved)}.`);
  } else {
    insights.push(`All four methods give the same estimated tax of ${money(best.tax)} for this sale.`);
  }
  if (best.gain < 0) insights.push(`This sale is at a loss of ${money(-best.gain)} under ${best.name}. A realised loss can often offset other gains. Check your local rules.`);
  best.pieces.forEach((piece) => {
    const toLong = longDays - piece.days + 1;
    const gain = piece.qty * (sellPrice - piece.price);
    if (piece.days <= longDays && toLong > 0 && toLong <= 120 && gain > 0 && shortRate > longRate) {
      insights.push(`${piece.lot} turns long term in ${toLong} day${toLong === 1 ? '' : 's'}. Waiting would cut tax on its ${money(gain)} gain by about ${money(gain * (shortRate - longRate) / 100)}.`);
    }
  });
  const bestGainMethod = methods.reduce((a, b) => (b.gain < a.gain ? b : a));
  if (bestGainMethod.name !== best.name && bestGainMethod.gain < best.gain - 0.005) {
    insights.push(`${bestGainMethod.name} shows the smallest gain (${money(bestGainMethod.gain)}), but not the smallest tax, because of how it splits short and long term.`);
  }

  return {
    headline: saved > 0.005
      ? { label: 'Tax you could save by choosing the best method', value: saved, format: 'money', tone: 'gain', caption: `Best: ${best.name}` }
      : { label: 'Estimated tax on this sale', value: best.tax, format: 'money', caption: 'Same under every method' },
    rows: [
      row('Sale proceeds', proceeds, 'money'),
      row(`Lowest estimated tax (${best.name})`, best.tax, 'money'),
      row(`Highest estimated tax (${worst.name})`, worst.tax, 'money'),
      row(`Profit after tax (${best.name})`, best.afterTax, 'money', toneOf(best.afterTax)),
    ],
    charts: [{
      kind: 'bar', title: 'Estimated tax and profit after tax, by method', yFormat: 'money',
      series: [
        { name: 'Estimated tax', points: methods.map((m) => ({ x: m.name, y: m.tax })) },
        { name: 'Profit after tax', points: methods.map((m) => ({ x: m.name, y: m.afterTax })) },
      ],
    }],
    tables: [
      {
        title: 'Every method on this sale',
        columns: [
          { label: 'Method' },
          { label: 'Cost basis', format: 'money' },
          { label: 'Gain', format: 'money', tone: true },
          { label: 'Short-term gain', format: 'money', tone: true },
          { label: 'Long-term gain', format: 'money', tone: true },
          { label: 'Estimated tax', format: 'money' },
          { label: 'Profit after tax', format: 'money', tone: true },
        ],
        rows: methods.map((m) => [m.name, m.cost, m.gain, m.shortGain, m.longGain, m.tax, m.afterTax]),
      },
      {
        title: `Lots sold under ${best.name}`,
        columns: [
          { label: 'Lot' },
          { label: 'Amount sold', format: 'coins' },
          { label: 'Buy price', format: 'price' },
          { label: 'Days held', format: 'number' },
          { label: 'Term' },
          { label: 'Gain', format: 'money', tone: true },
        ],
        rows: best.pieces.map((piece) => [piece.lot, piece.qty, piece.price, piece.days, piece.days > longDays ? 'Long term' : 'Short term', piece.qty * (sellPrice - piece.price)]),
      },
    ],
    insights,
    note: 'An estimate for planning. Tax rules differ by country, and rules such as wash sales and annual allowances are not modelled.',
  };
};

// ───────────────────────── Liquidity pool simulator ─────────────────────────

const poolSimulator: ToolCompute = (i) => {
  const deposit = value(i, 'deposit');
  const change = value(i, 'priceChangePct');
  const feeApr = value(i, 'feeApr');
  const days = value(i, 'days');
  if (!finite(deposit, change, feeApr, days)) return problem(missing);
  if (!(deposit > 0) || !(days > 0) || feeApr < 0) return problem('Deposit and days must be above 0, and fee income cannot be negative.');
  if (change <= -100) return problem('A price change of -100% or lower is not possible. Use a value above -100.');

  const r = change / 100;
  const hold = (deposit * (2 + r)) / 2;
  const pool = deposit * Math.sqrt(1 + r);
  const lossPct = (pool / hold - 1) * 100;
  const lossMoney = pool - hold;
  const feePerDay = (pool * feeApr) / 100 / 365;
  const fees = feePerDay * days;
  const net = pool + fees - hold;
  const netReturn = ((pool + fees - deposit) / deposit) * 100;
  const breakEvenDays = lossMoney < 0 && feePerDay > 0 ? -lossMoney / feePerDay : 0;
  const aprNeeded = lossMoney < 0 ? (-lossMoney / pool) / (days / 365) * 100 : 0;

  const changes = [-90, -75, -60, -50, -40, -30, -20, -10, 0, 10, 20, 30, 50, 75, 100, 150, 200, 300, 400];
  if (!changes.includes(Math.round(change)) && change > -90 && change < 400) { changes.push(Math.round(change)); changes.sort((a, b) => a - b); }
  const curve: ChartPoint[] = changes.map((c) => ({ x: `${c > 0 ? '+' : ''}${c}%`, y: (2 * Math.sqrt(1 + c / 100)) / (2 + c / 100) * 100 - 100 }));

  const steps = Math.min(Math.ceil(days), 12);
  const dayPoints = Array.from({ length: steps + 1 }, (_, k) => (days * k) / steps);
  const timeline = (fn: (d: number) => number): ChartPoint[] => dayPoints.map((d) => ({ x: Math.round(d), y: fn(d) }));

  const insights: string[] = [];
  insights.push(`A ${share(Math.abs(change))} ${change >= 0 ? 'rise' : 'fall'} in one token leaves the pool ${money(Math.abs(lossMoney))} (${share(Math.abs(lossPct))}) behind simply holding, before fees.`);
  if (lossMoney >= 0) insights.push('At this price move there is no loss against holding.');
  else if (breakEvenDays > 0 && breakEvenDays <= days) insights.push(`Fees earn the loss back after about ${Math.ceil(breakEvenDays)} day${Math.ceil(breakEvenDays) === 1 ? '' : 's'}. After ${Math.round(days)} days you are ${money(net)} ${net >= 0 ? 'ahead of' : 'behind'} holding.`);
  else if (feePerDay > 0) insights.push(`At ${share(feeApr)} a year, fees need about ${Math.ceil(breakEvenDays)} days to cover the loss, longer than your ${Math.round(days)}-day plan. You would need about ${share(aprNeeded)} a year in fees to break even in time.`);
  else insights.push('With no fee income the loss is never earned back unless the price returns to where it was.');
  insights.push('The loss only becomes real when you withdraw. If the two prices return to their ratio at deposit, it disappears.');

  return {
    headline: { label: `Result vs simply holding after ${Math.round(days)} days`, value: net, format: 'money', tone: toneOf(net), caption: `${share(netReturn)} return on your deposit` },
    rows: [
      row('Value if you had just held', hold, 'money'),
      row('Pool value before fees', pool, 'money'),
      row('Impermanent loss', lossPct, 'percent', toneOf(lossPct)),
      row('Impermanent loss in money', lossMoney, 'money', toneOf(lossMoney)),
      row('Fees earned', fees, 'money', toneOf(fees)),
      row('Net result vs holding', net, 'money', toneOf(net)),
      ...(lossMoney < 0 ? [row('Fee rate needed to break even (% a year)', aprNeeded, 'share')] : []),
    ],
    charts: [
      {
        kind: 'line', title: 'Fees against the loss over time', xLabel: 'Days in the pool', yFormat: 'money',
        series: [
          { name: 'Fees earned', points: timeline((d) => feePerDay * d) },
          { name: 'Impermanent loss', points: timeline(() => lossMoney) },
          { name: 'Net vs holding', points: timeline((d) => lossMoney + feePerDay * d) },
        ],
      },
      { kind: 'bar', title: 'Impermanent loss at different price moves', xLabel: 'Price change of one token', yFormat: 'percent', series: [{ name: 'Loss vs holding', points: curve }] },
    ],
    insights,
    note: 'Assumes a 50/50 constant-product pool, that the price move happens right after you deposit, and that fee income stays at the rate you gave.',
  };
};

// ───────────────────────── Scenario and risk planner ─────────────────────────

const scenarioPlanner: ToolCompute = (i) => {
  const amount = value(i, 'amount');
  const entry = value(i, 'entry');
  const current = value(i, 'current');
  const cases = [
    { name: 'Bear', price: value(i, 'bearPrice'), prob: value(i, 'bearProb') },
    { name: 'Base', price: value(i, 'basePrice'), prob: value(i, 'baseProb') },
    { name: 'Bull', price: value(i, 'bullPrice'), prob: value(i, 'bullProb') },
  ];
  const stop = value(i, 'stopPrice');
  const target = value(i, 'targetPrice');
  if (!finite(amount, entry, current, stop, target) || cases.some((c) => !finite(c.price, c.prob))) return problem(missing);
  if (!positive(amount, entry, current)) return problem('Amount, buy price and current price must be above 0.');
  if (cases.some((c) => c.price < 0 || c.prob < 0)) return problem('Case prices and chances cannot be negative.');
  const probSum = cases.reduce((sum, c) => sum + c.prob, 0);
  if (Math.abs(probSum - 100) > 0.01) return problem(`Your three chances add up to ${probSum.toFixed(1)}%. They must add to 100%.`);
  if (stop < 0 || target < 0) return problem('Stop-loss and target cannot be negative.');
  if (stop > 0 && stop >= current) return problem('The stop-loss must be below the current price.');
  if (target > 0 && target <= current) return problem('The target must be above the current price.');

  const cost = amount * entry;
  const now = amount * current;
  const unrealized = now - cost;
  const expectedPrice = cases.reduce((sum, c) => sum + (c.prob / 100) * c.price, 0);
  const expectedValue = amount * expectedPrice;
  const expectedMove = (expectedPrice / current - 1) * 100;
  const chanceBelow = cases.filter((c) => c.price < current).reduce((sum, c) => sum + c.prob, 0);
  const recoverToEntry = (entry / current - 1) * 100;

  const moves = [-70, -50, -30, -20, -10, 0, 10, 20, 30, 50, 100, 200, 300];
  const ladder = moves.map((m) => {
    const price = current * (1 + m / 100);
    const v = amount * price;
    return { m, price, v, pnl: v - cost, pnlPct: (v / cost - 1) * 100, recover: m < 0 ? (1 / (1 + m / 100) - 1) * 100 : '—' };
  });

  const insights: string[] = [];
  insights.push(unrealized >= 0
    ? `You are up ${money(unrealized)} on this position. A fall of ${share((1 - entry / current) * 100)} would take you back to your buy price.`
    : `You are down ${money(-unrealized)}. The price must rise ${share(recoverToEntry)} to get back to your buy price.`);
  insights.push(`Your weighted outlook is ${money(expectedValue)}, a ${share(Math.abs(expectedMove))} ${expectedMove >= 0 ? 'rise' : 'fall'} from now. There is a ${share(chanceBelow)} chance of ending below today's price.`);
  const bear = cases[0];
  if (bear) insights.push(`In your bear case the position falls to ${money(amount * bear.price)}, a loss of ${money(amount * (current - bear.price))} from today. It then needs a ${share(bear.price > 0 ? (current / bear.price - 1) * 100 : Infinity)} rise to recover.`);

  const rows: ToolRow[] = [
    row('Position value now', now, 'money'),
    row('Unrealised profit or loss', unrealized, 'money', toneOf(unrealized)),
    row('Probability-weighted value', expectedValue, 'money'),
    row('Expected move from today', expectedMove, 'percent', toneOf(expectedMove)),
    row('Chance of ending below today', chanceBelow, 'share'),
  ];
  if (stop > 0) {
    rows.push(row('Loss from today if the stop is hit', -amount * (current - stop), 'money', 'loss'));
    rows.push(row('Result vs your buy price if the stop is hit', amount * (stop - entry), 'money', toneOf(stop - entry)));
  }
  if (target > 0) rows.push(row('Gain from today if the target is hit', amount * (target - current), 'money', 'gain'));
  if (stop > 0 && target > 0) {
    const rr = (target - current) / (current - stop);
    rows.push(row('Reward to risk', rr, 'number'));
    insights.push(`Reward to risk is ${rr.toFixed(2)} to 1. You need to be right ${share(100 / (1 + rr))} of the time just to break even on repeated trades like this.`);
  }

  return {
    headline: { label: 'Probability-weighted value of your position', value: expectedValue, format: 'money', tone: toneOf(expectedValue - now), caption: `Today: ${money(now)}` },
    rows,
    charts: [{ kind: 'bar', title: 'Profit or loss vs your buy price, by price move from today', xLabel: 'Move from current price', yFormat: 'money', series: [{ name: 'Profit or loss', points: ladder.map((l) => ({ x: `${l.m > 0 ? '+' : ''}${l.m}%`, y: l.pnl })) }] }],
    tables: [
      {
        title: 'Your three outcomes',
        columns: [{ label: 'Case' }, { label: 'Chance', format: 'share' }, { label: 'Price', format: 'price' }, { label: 'Position value', format: 'money' }, { label: 'Profit or loss vs buy', format: 'money', tone: true }, { label: 'Move from today', format: 'percent', tone: true }],
        rows: cases.map((c) => [c.name, c.prob, c.price, amount * c.price, amount * (c.price - entry), (c.price / current - 1) * 100]),
      },
      {
        title: 'Price ladder',
        columns: [{ label: 'Move' }, { label: 'Price', format: 'price' }, { label: 'Position value', format: 'money' }, { label: 'Profit or loss vs buy', format: 'money', tone: true }, { label: 'Return on cost', format: 'percent', tone: true }, { label: 'Rise needed to recover' }],
        rows: ladder.map((l) => [`${l.m > 0 ? '+' : ''}${l.m}%`, l.price, l.v, l.pnl, l.pnlPct, typeof l.recover === 'number' ? `+${l.recover.toFixed(0)}%` : l.recover]),
      },
    ],
    insights,
    note: 'The chances are your own estimates. The result is only as good as they are.',
  };
};

// ───────────────────────── Portfolio rebalancer ─────────────────────────

const rebalancer: ToolCompute = (i, coins = []) => {
  const all = [1, 2, 3, 4, 5].map((n) => ({ name: coins[n - 1] || `Holding ${n}`, value: value(i, `value${n}`), target: value(i, `target${n}`) }));
  const newCash = value(i, 'newCash');
  const feePct = value(i, 'feePct');
  const band = value(i, 'bandPct');
  if (all.some((h) => !finite(h.value, h.target)) || !finite(newCash, feePct, band)) return problem(missing);
  if (all.some((h) => h.value < 0 || h.target < 0) || newCash < 0 || feePct < 0 || band < 0) return problem('Values, targets, fees and bands cannot be negative.');
  const targetSum = all.reduce((sum, h) => sum + h.target, 0);
  if (Math.abs(targetSum - 100) > 0.01) return problem(`Your targets add up to ${targetSum.toFixed(1)}%. They must add to 100%.`);

  const holdings = all.filter((h) => h.value > 0 || h.target > 0);
  const current = holdings.reduce((sum, h) => sum + h.value, 0);
  const total = current + newCash;
  if (!(total > 0)) return problem('Enter at least one holding value or some new money.');

  const lines = holdings.map((h) => {
    const nowPct = current > 0 ? (h.value / current) * 100 : 0;
    const desired = (total * h.target) / 100;
    const trade = desired - h.value;
    return { ...h, nowPct, drift: nowPct - h.target, desired, trade };
  });
  const traded = lines.reduce((sum, l) => sum + Math.abs(l.trade), 0);
  const fees = traded * (feePct / 100);
  const maxDrift = lines.reduce((m, l) => Math.max(m, Math.abs(l.drift)), 0);
  const needed = maxDrift > band;

  const underTotal = lines.reduce((sum, l) => sum + Math.max(0, l.trade), 0);
  const buyOnly = lines.map((l) => ({ ...l, buy: underTotal > 0 ? (Math.max(0, l.trade) / underTotal) * newCash : 0 }));
  const buyOnlyAfter = buyOnly.map((l) => ({ ...l, afterPct: ((l.value + l.buy) / total) * 100 }));
  const buyOnlyMaxDrift = buyOnlyAfter.reduce((m, l) => Math.max(m, Math.abs(l.afterPct - l.target)), 0);

  const over = lines.reduce((a, b) => (b.drift > a.drift ? b : a));
  const under = lines.reduce((a, b) => (b.drift < a.drift ? b : a));
  const insights: string[] = [];
  insights.push(needed
    ? `Your biggest drift is ${share(maxDrift)} points, past your ${share(band)} band, so a rebalance is due.`
    : `Your biggest drift is ${share(maxDrift)} points, inside your ${share(band)} band. Trading now would mostly cost fees.`);
  if (over.drift > 0.05) insights.push(`${over.name} is overweight by ${share(over.drift)} points (${share(over.nowPct)} against a ${share(over.target)} target).`);
  if (under.drift < -0.05) insights.push(`${under.name} is underweight by ${share(-under.drift)} points.`);
  if (needed) insights.push(`A full rebalance moves ${money(traded)} and costs about ${money(fees)} in fees, ${share(total > 0 ? (fees / total) * 100 : 0)} of the portfolio.`);
  if (newCash > 0) insights.push(`Putting your ${money(newCash)} only into underweight holdings, with no selling, leaves a worst drift of ${share(buyOnlyMaxDrift)} points and costs about ${money(newCash * (feePct / 100))} in fees.`);

  const tables: ToolTable[] = [{
    title: 'Full rebalance',
    columns: [{ label: 'Holding' }, { label: 'Value now', format: 'money' as const }, { label: 'Now', format: 'share' as const }, { label: 'Target', format: 'share' as const }, { label: 'Drift (points)', format: 'number' as const, tone: true }, { label: 'Buy (+) or sell (−)', format: 'money' as const, tone: true }, { label: 'Value after', format: 'money' as const }],
    rows: lines.map((l) => [l.name, l.value, l.nowPct, l.target, l.drift, l.trade, l.desired]),
  }];
  if (newCash > 0) {
    tables.push({
      title: 'Buy-only plan with your new money',
      columns: [{ label: 'Holding' }, { label: 'Buy', format: 'money' as const }, { label: 'Value after', format: 'money' as const }, { label: 'Share after', format: 'share' as const }, { label: 'Target', format: 'share' as const }, { label: 'Drift left (points)', format: 'number' as const, tone: true }],
      rows: buyOnlyAfter.map((l) => [l.name, l.buy, l.value + l.buy, l.afterPct, l.target, l.afterPct - l.target]),
    });
  }

  return {
    headline: { label: needed ? 'Total to trade for a full rebalance' : 'Your portfolio is within your band', value: needed ? traded : maxDrift, format: needed ? 'money' : 'share', caption: needed ? `About ${money(fees)} in fees` : 'Biggest drift, in percentage points' },
    rows: [
      row('Portfolio value after adding new money', total, 'money'),
      row('Biggest drift (points)', maxDrift, 'number'),
      row('Amount to trade', traded, 'money'),
      row('Estimated fees', fees, 'money'),
    ],
    charts: [{ kind: 'bar', title: 'Where you are against where you want to be', yFormat: 'share', series: [
      { name: 'Now', points: lines.map((l) => ({ x: l.name, y: l.nowPct })) },
      { name: 'Target', points: lines.map((l) => ({ x: l.name, y: l.target })) },
    ] }],
    tables,
    insights,
    note: 'Ignores tax on sales. Selling a holding that has gained can trigger tax, so the buy-only plan may be cheaper overall.',
  };
};

// ───────────────────────── Long-term wealth planner ─────────────────────────

interface Projection { values: number[]; contributed: number[] }

const project = (start: number, monthly: number, raisePct: number, years: number, ratePct: number): Projection => {
  const monthlyRate = (1 + ratePct / 100) ** (1 / 12) - 1;
  const values = [start];
  const contributed = [start];
  let balance = start;
  let paid = start;
  for (let month = 0; month < years * 12; month += 1) {
    const add = monthly * (1 + raisePct / 100) ** Math.floor(month / 12);
    balance = balance * (1 + monthlyRate) + add;
    paid += add;
    if ((month + 1) % 12 === 0) { values.push(balance); contributed.push(paid); }
  }
  return { values, contributed };
};

const finalOf = (p: Projection): number => p.values[p.values.length - 1] ?? 0;

const longTermPlan: ToolCompute = (i) => {
  const start = value(i, 'start');
  const monthly = value(i, 'monthly');
  const raise = value(i, 'raisePct');
  const years = Math.floor(value(i, 'years'));
  const low = value(i, 'lowRate');
  const base = value(i, 'baseRate');
  const high = value(i, 'highRate');
  const inflation = value(i, 'inflation');
  const goal = value(i, 'goal');
  if (!finite(start, monthly, raise, years, low, base, high, inflation, goal)) return problem(missing);
  if (start < 0 || monthly < 0 || raise < 0 || inflation < 0 || goal < 0) return problem('Amounts, increases, inflation and the goal cannot be negative.');
  if (!(start + monthly > 0)) return problem('Enter a starting amount or a monthly amount.');
  if (years < 1 || years > 40) return problem('Years must be between 1 and 40.');
  if ([low, base, high].some((r) => r <= -100)) return problem('A yearly return of -100% or lower is not possible.');
  if (!(low <= base && base <= high)) return problem('Order your returns low, base, high. Low should not be above base, and base should not be above high.');

  const lowP = project(start, monthly, raise, years, low);
  const baseP = project(start, monthly, raise, years, base);
  const highP = project(start, monthly, raise, years, high);
  const real = (amount: number, year: number): number => amount / (1 + inflation / 100) ** year;
  const finalBase = finalOf(baseP);
  const paid = baseP.contributed[baseP.contributed.length - 1] ?? 0;
  const yearsAxis = baseP.values.map((_, y) => y);
  const series = (name: string, values: number[]) => ({ name, points: values.map((y, k) => ({ x: k, y })) });

  const insights: string[] = [];
  insights.push(`Of your base-case ${money(finalBase)}, ${money(paid)} is money you put in and ${money(finalBase - paid)} (${share(finalBase > 0 ? ((finalBase - paid) / finalBase) * 100 : 0)}) is growth.`);
  insights.push(`After ${share(inflation)} yearly inflation, that is worth ${money(real(finalBase, years))} in today's money.`);
  insights.push(`The gap between your low and high cases is ${money(finalOf(highP) - finalOf(lowP))}. Returns matter more than any one deposit.`);

  if (goal > 0) {
    const yearReached = (p: Projection): number => p.values.findIndex((v) => v >= goal);
    const label = (p: Projection, name: string): string => {
      const y = yearReached(p);
      return y < 0 ? `${name}: not reached in ${years} years` : `${name}: year ${y}`;
    };
    insights.push(`Goal of ${money(goal)}. ${label(lowP, 'Low')}. ${label(baseP, 'Base')}. ${label(highP, 'High')}.`);
    if (finalBase < goal) {
      let lo = monthly;
      let hi = Math.max(monthly * 2, 1000);
      while (finalOf(project(start, hi, raise, years, base)) < goal && hi < 1e9) hi *= 2;
      for (let step = 0; step < 60; step += 1) {
        const mid = (lo + hi) / 2;
        if (finalOf(project(start, mid, raise, years, base)) < goal) lo = mid; else hi = mid;
      }
      insights.push(`To reach ${money(goal)} in the base case you would need about ${money(hi)} a month, against ${money(monthly)} now.`);
    } else {
      insights.push('Your base case reaches the goal. The low case is the one to plan around.');
    }
  }

  return {
    headline: { label: `Base case after ${years} years`, value: finalBase, format: 'money', tone: 'gain', caption: `${money(real(finalBase, years))} in today's money` },
    rows: [
      row('You put in', paid, 'money'),
      row('Low case', finalOf(lowP), 'money'),
      row('Base case', finalBase, 'money'),
      row('High case', finalOf(highP), 'money'),
      row('Base case in today’s money', real(finalBase, years), 'money'),
      row('Base case growth', finalBase - paid, 'money', toneOf(finalBase - paid)),
    ],
    charts: [
      { kind: 'line', title: 'Three scenarios against what you put in', xLabel: 'Year', yFormat: 'money', series: [series('Low', lowP.values), series('Base', baseP.values), series('High', highP.values), series('You put in', baseP.contributed)] },
      { kind: 'area', title: 'Base case, before and after inflation', xLabel: 'Year', yFormat: 'money', series: [series('Base case', baseP.values), { name: 'In today’s money', points: baseP.values.map((v, y) => ({ x: y, y: real(v, y) })) }] },
    ],
    tables: [{
      title: 'Year by year',
      columns: [{ label: 'Year', format: 'number' }, { label: 'You put in', format: 'money' }, { label: 'Low', format: 'money' }, { label: 'Base', format: 'money' }, { label: 'High', format: 'money' }, { label: 'Base, today’s money', format: 'money' }],
      rows: yearsAxis.slice(1).map((y) => [y, baseP.contributed[y] ?? 0, lowP.values[y] ?? 0, baseP.values[y] ?? 0, highP.values[y] ?? 0, real(baseP.values[y] ?? 0, y)]),
    }],
    insights,
    note: 'Returns are compounded monthly from a yearly rate and contributions are added at the end of each month. Real returns, especially in crypto, are uneven.',
  };
};

// ───────────────────────── Exchange cost comparison ─────────────────────────

const exchangeFees: ToolCompute = (i) => {
  const trades = value(i, 'tradesPerMonth');
  const size = value(i, 'tradeSize');
  const takerShare = value(i, 'takerShare');
  const withdrawals = value(i, 'withdrawalsPerMonth');
  const exchanges = ['A', 'B', 'C'].map((name) => ({
    name: `Exchange ${name}`, maker: value(i, `feeMaker${name}`), taker: value(i, `feeTaker${name}`), spread: value(i, `spread${name}`), withdraw: value(i, `withdraw${name}`),
  }));
  if (!finite(trades, size, takerShare, withdrawals) || exchanges.some((e) => !finite(e.maker, e.taker, e.spread, e.withdraw))) return problem(missing);
  if (trades < 0 || size < 0 || withdrawals < 0 || exchanges.some((e) => e.maker < 0 || e.taker < 0 || e.spread < 0 || e.withdraw < 0)) return problem('Fees, spreads and trade counts cannot be negative.');
  if (takerShare < 0 || takerShare > 100) return problem('The market-order share must be between 0 and 100.');

  const volume = trades * 12 * size;
  const t = takerShare / 100;
  const costs = exchanges.map((e) => {
    const variableRate = t * (e.taker / 100 + e.spread / 20000) + (1 - t) * (e.maker / 100);
    const tradingFees = volume * (t * (e.taker / 100) + (1 - t) * (e.maker / 100));
    const spreadCost = volume * t * (e.spread / 20000);
    const withdrawalFees = withdrawals * 12 * e.withdraw;
    const total = tradingFees + spreadCost + withdrawalFees;
    return { ...e, variableRate, fixed: withdrawalFees, tradingFees, spreadCost, withdrawalFees, total };
  });
  const sorted = [...costs].sort((a, b) => a.total - b.total);
  const cheapest = sorted[0];
  const priciest = sorted[sorted.length - 1];
  const second = sorted[1];
  if (!cheapest || !priciest || !second) return problem(missing);
  const saving = priciest.total - cheapest.total;

  const insights: string[] = [];
  insights.push(`${cheapest.name} is cheapest for your pattern at ${money(cheapest.total)} a year. ${priciest.name} costs ${money(priciest.total)}, so picking well saves ${money(saving)} a year.`);
  if (volume > 0) insights.push(`You trade about ${money(volume)} a year. ${cheapest.name} costs ${share((cheapest.total / volume) * 100)} of that, ${priciest.name} ${share((priciest.total / volume) * 100)}.`);
  const rateGap = second.variableRate - cheapest.variableRate;
  const fixedGap = cheapest.fixed - second.fixed;
  if (Math.abs(rateGap) > 1e-12 && fixedGap / rateGap > 0) {
    const crossover = fixedGap / rateGap;
    const lowRate = rateGap > 0 ? cheapest : second;
    const highRate = rateGap > 0 ? second : cheapest;
    insights.push(`${cheapest.name} and ${second.name} swap places at about ${money(crossover)} of yearly volume. ${lowRate.name} is cheaper above that, ${highRate.name} below it.`);
  }
  if (takerShare > 50) insights.push('Most of your trades are market orders. Placing limit orders instead would use the lower maker fee and avoid paying the spread.');

  return {
    headline: { label: 'Yearly saving, cheapest vs most expensive', value: saving, format: 'money', tone: 'gain', caption: `${cheapest.name} is cheapest` },
    rows: [
      row('Yearly trading volume', volume, 'money'),
      ...costs.map((c) => row(`${c.name}: cost per year`, c.total, 'money')),
    ],
    charts: [{ kind: 'bar', stacked: true, title: 'Yearly cost, by type', yFormat: 'money', series: [
      { name: 'Trading fees', points: costs.map((c) => ({ x: c.name, y: c.tradingFees })) },
      { name: 'Spread', points: costs.map((c) => ({ x: c.name, y: c.spreadCost })) },
      { name: 'Withdrawals', points: costs.map((c) => ({ x: c.name, y: c.withdrawalFees })) },
    ] }],
    tables: [{
      title: 'Yearly cost compared',
      columns: [{ label: 'Exchange' }, { label: 'Trading fees', format: 'money' }, { label: 'Spread', format: 'money' }, { label: 'Withdrawals', format: 'money' }, { label: 'Total a year', format: 'money' }, { label: 'Share of volume', format: 'share' }, { label: 'Extra vs cheapest', format: 'money' }],
      rows: costs.map((c) => [c.name, c.tradingFees, c.spreadCost, c.withdrawalFees, c.total, volume > 0 ? (c.total / volume) * 100 : 0, c.total - cheapest.total]),
    }],
    insights,
    note: 'Spread cost is counted on market orders only, at half the quoted spread. Check each exchange’s current fee tiers before moving funds.',
  };
};

// ───────────────────────── DCA risk simulator ─────────────────────────

const mulberry32 = (seed: number) => () => {
  let t = (seed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const percentile = (sorted: number[], p: number): number => {
  const index = Math.min(sorted.length - 1, Math.max(0, Math.round((p / 100) * (sorted.length - 1))));
  return sorted[index] ?? 0;
};

const RUNS = 2000;

const dcaSimulator: ToolCompute = (i) => {
  const start = value(i, 'start');
  const monthly = value(i, 'monthly');
  const years = Math.floor(value(i, 'years'));
  const expected = value(i, 'expectedReturn');
  const vol = value(i, 'volatility');
  if (!finite(start, monthly, years, expected, vol)) return problem(missing);
  if (start < 0 || monthly < 0 || !(start + monthly > 0)) return problem('Enter a starting amount or a monthly amount. Neither can be negative.');
  if (years < 1 || years > 20) return problem('Years must be between 1 and 20.');
  if (expected <= -100) return problem('Expected return must be above -100%.');
  if (vol <= 0 || vol > 300) return problem('Volatility must be above 0 and at most 300.');

  const months = years * 12;
  const sigma = vol / 100;
  const drift = (Math.log(1 + expected / 100) - (sigma * sigma) / 2) / 12;
  const monthlySigma = sigma / Math.sqrt(12);
  const random = mulberry32(Math.floor(start * 31 + monthly * 17 + years * 13 + expected * 7 + vol * 3) >>> 0);
  const gaussian = (): number => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());

  const checkpoints: number[] = [0];
  for (let m = 3; m <= months; m += 3) checkpoints.push(m);
  if (checkpoints[checkpoints.length - 1] !== months) checkpoints.push(months);
  const grid = checkpoints.map(() => new Float64Array(RUNS));
  const finals = new Float64Array(RUNS);
  const lumps = new Float64Array(RUNS);
  const invested = start + monthly * months;

  for (let run = 0; run < RUNS; run += 1) {
    let price = 1;
    let units = start;
    let cp = 0;
    const record = (month: number) => {
      while (cp < checkpoints.length && checkpoints[cp] === month) { (grid[cp] as Float64Array)[run] = units * price; cp += 1; }
    };
    record(0);
    for (let m = 0; m < months; m += 1) {
      units += monthly / price;
      price *= Math.exp(drift + monthlySigma * gaussian());
      record(m + 1);
    }
    finals[run] = units * price;
    lumps[run] = invested * price;
  }

  const sortedFinals = Array.from(finals).sort((a, b) => a - b);
  const sortedLumps = Array.from(lumps).sort((a, b) => a - b);
  const belowInvested = sortedFinals.filter((f) => f < invested).length / RUNS * 100;
  let dcaWins = 0;
  for (let run = 0; run < RUNS; run += 1) if ((finals[run] ?? 0) > (lumps[run] ?? 0)) dcaWins += 1;
  const dcaWinPct = (dcaWins / RUNS) * 100;
  const p10 = percentile(sortedFinals, 10);
  const p50 = percentile(sortedFinals, 50);
  const p90 = percentile(sortedFinals, 90);

  const band = (p: number): ChartPoint[] => checkpoints.map((m, k) => ({ x: Math.round((m / 12) * 100) / 100, y: percentile(Array.from(grid[k] as Float64Array).sort((a, b) => a - b), p) }));
  const investedLine: ChartPoint[] = checkpoints.map((m) => ({ x: Math.round((m / 12) * 100) / 100, y: start + monthly * m }));

  const insights: string[] = [];
  insights.push(`Across ${RUNS.toLocaleString('en-US')} simulated paths, the middle outcome is ${money(p50)} on ${money(invested)} put in. The bad case (1 in 10) is ${money(p10)} and the good case (1 in 10) is ${money(p90)}.`);
  insights.push(belowInvested >= 1
    ? `${share(belowInvested)} of paths end below what you put in. That is the loss risk this plan carries even though you buy steadily.`
    : 'Almost no paths end below what you put in at these settings. If that feels too easy, check your expected return and volatility.');
  insights.push(`Buying monthly beat investing everything on day one in ${share(dcaWinPct)} of paths. In the bad case, monthly buying ends at ${money(p10)} against ${money(percentile(sortedLumps, 10))} for the lump sum.`);
  if (expected > 0) insights.push(`Higher volatility widens the fan without changing the middle much. Try the presets to see how a more volatile asset changes your bad case.`);

  return {
    headline: { label: 'Middle outcome', value: p50, format: 'money', tone: toneOf(p50 - invested), caption: `On ${money(invested)} put in. Range: ${money(p10)} to ${money(p90)}` },
    rows: [
      row('You put in', invested, 'money'),
      row('Bad case (10th percentile)', p10, 'money', toneOf(p10 - invested)),
      row('Middle case (median)', p50, 'money', toneOf(p50 - invested)),
      row('Good case (90th percentile)', p90, 'money', toneOf(p90 - invested)),
      row('Chance of ending below what you put in', belowInvested, 'share'),
      row('Chance monthly buying beats a lump sum', dcaWinPct, 'share'),
    ],
    charts: [{ kind: 'line', title: 'Range of outcomes over time', xLabel: 'Year', yFormat: 'money', series: [
      { name: 'Good case (90th)', points: band(90) },
      { name: 'Middle (median)', points: band(50) },
      { name: 'Bad case (10th)', points: band(10) },
      { name: 'You put in', points: investedLine },
    ] }],
    tables: [{
      title: 'Where the plan could end',
      columns: [{ label: 'Percentile' }, { label: 'Final value', format: 'money' }, { label: 'Return on what you put in', format: 'percent', tone: true }, { label: 'Lump sum instead', format: 'money' }],
      rows: [5, 10, 25, 50, 75, 90, 95].map((p) => {
        const v = percentile(sortedFinals, p);
        return [`${p}th`, v, invested > 0 ? (v / invested - 1) * 100 : 0, percentile(sortedLumps, p)];
      }),
    }],
    insights,
    note: 'A simple model with steady volatility and random monthly moves. Real markets have sharper crashes and long slumps. Read it as a range of plausible outcomes, not a forecast. The same inputs always give the same result.',
  };
};

// ───────────────────────── Options pricer and Greeks ─────────────────────────

const normPdf = (x: number): number => Math.exp((-x * x) / 2) / Math.sqrt(2 * Math.PI);

const normCdf = (x: number): number => {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const tail = normPdf(x) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return x >= 0 ? 1 - tail : tail;
};

interface Bs { price: number; delta: number; gamma: number; thetaDay: number; vega: number; rho: number; itmChance: number }

const blackScholes = (spot: number, strike: number, years: number, ratePct: number, volPct: number, isCall: boolean): Bs => {
  const r = ratePct / 100;
  const sigma = volPct / 100;
  if (years <= 0) {
    const intrinsic = Math.max(0, isCall ? spot - strike : strike - spot);
    return { price: intrinsic, delta: intrinsic > 0 ? (isCall ? 1 : -1) : 0, gamma: 0, thetaDay: 0, vega: 0, rho: 0, itmChance: intrinsic > 0 ? 100 : 0 };
  }
  const root = Math.sqrt(years);
  const d1 = (Math.log(spot / strike) + (r + (sigma * sigma) / 2) * years) / (sigma * root);
  const d2 = d1 - sigma * root;
  const discount = Math.exp(-r * years);
  const decay = (-spot * normPdf(d1) * sigma) / (2 * root);
  const price = isCall ? spot * normCdf(d1) - strike * discount * normCdf(d2) : strike * discount * normCdf(-d2) - spot * normCdf(-d1);
  return {
    price,
    delta: isCall ? normCdf(d1) : normCdf(d1) - 1,
    gamma: normPdf(d1) / (spot * sigma * root),
    thetaDay: (isCall ? decay - r * strike * discount * normCdf(d2) : decay + r * strike * discount * normCdf(-d2)) / 365,
    vega: (spot * normPdf(d1) * root) / 100,
    rho: ((isCall ? 1 : -1) * strike * years * discount * normCdf(isCall ? d2 : -d2)) / 100,
    itmChance: normCdf(isCall ? d2 : -d2) * 100,
  };
};

const optionsGreeks: ToolCompute = (i) => {
  const spot = value(i, 'spot');
  const strike = value(i, 'strike');
  const days = value(i, 'days');
  const vol = value(i, 'volatility');
  const rate = value(i, 'rate');
  const isCall = value(i, 'isCall') !== 0;
  const units = value(i, 'units');
  const paid = value(i, 'premium');
  if (!finite(spot, strike, days, vol, rate, units, paid)) return problem(missing);
  if (!positive(spot, strike, units)) return problem('Spot price, strike price and number of units must be above zero.');
  if (days < 1 || days > 1500) return problem('Days to expiry must be between 1 and 1,500.');
  if (vol < 1 || vol > 400) return problem('Volatility must be between 1% and 400%.');
  if (paid < 0) return problem('Premium cannot be negative.');

  const years = days / 365;
  const now = blackScholes(spot, strike, years, rate, vol, isCall);
  const cost = paid > 0 ? paid : now.price;
  const breakEven = isCall ? strike + cost : strike - cost;
  const kind = isCall ? 'call' : 'put';

  const low = spot * 0.4;
  const high = spot * 1.8;
  const steps = 36;
  const grid = Array.from({ length: steps + 1 }, (_, k) => low + ((high - low) * k) / steps);
  const label = (x: number): number => Math.round(x * 100) / 100;
  const atExpiry = (x: number): number => (Math.max(0, isCall ? x - strike : strike - x) - cost) * units;
  const today = (x: number): number => (blackScholes(x, strike, years, rate, vol, isCall).price - cost) * units;
  const half = (x: number): number => (blackScholes(x, strike, years / 2, rate, vol, isCall).price - cost) * units;

  const moves = [-40, -25, -10, 0, 10, 25, 50, 100];
  const rows = moves.map((m) => {
    const x = spot * (1 + m / 100);
    return [`${m > 0 ? '+' : ''}${m}%`, x, today(x), half(x), atExpiry(x)];
  });
  const maxLoss = cost * units;
  const insights: string[] = [];
  insights.push(`At ${money(spot)} spot, the ${money(strike)} ${kind} is worth about ${money(now.price)} per unit by the Black-Scholes model. Its delta of ${now.delta.toFixed(2)} means ${money(Math.abs(now.delta) * units)} of price exposure moves with each 1.00 the market moves, per ${units} units.`);
  insights.push(`Time decay costs about ${money(Math.abs(now.thetaDay) * units)} a day on the whole position, and it speeds up as expiry gets close. A 1 point rise in volatility adds about ${money(now.vega * units)}.`);
  insights.push(`You need the price ${isCall ? 'above' : 'below'} ${money(breakEven)} at expiry to profit, a move of ${share(Math.abs(breakEven / spot - 1) * 100)}. The model gives about a ${share(now.itmChance)} chance of finishing in the money, which is not the same as a chance of profit.`);
  insights.push(`The most you can lose as a buyer is the ${money(maxLoss)} premium. Selling the same option would reverse every sign here and carry a much larger risk.`);

  return {
    headline: { label: `Model price per unit (${kind})`, value: now.price, format: 'price', caption: `${money(now.price * units)} for ${units} units` },
    rows: [
      row('Premium used for profit and loss', cost, 'price'),
      row('Delta', now.delta, 'number'),
      row('Gamma', now.gamma, 'number'),
      row('Theta (per day, whole position)', now.thetaDay * units, 'money', toneOf(now.thetaDay * units)),
      row('Vega (per 1 volatility point, whole position)', now.vega * units, 'money'),
      row('Rho (per 1% rate, whole position)', now.rho * units, 'money'),
      row('Chance of finishing in the money', now.itmChance, 'share'),
      row('Break-even price at expiry', breakEven, 'price'),
      row('Most you can lose (buyer)', maxLoss, 'money', 'loss'),
    ],
    charts: [{ kind: 'line', title: 'Profit or loss by price', xLabel: 'Price of the coin', yFormat: 'money', series: [
      { name: 'At expiry', points: grid.map((x) => ({ x: label(x), y: atExpiry(x) })) },
      { name: 'Halfway to expiry', points: grid.map((x) => ({ x: label(x), y: half(x) })) },
      { name: 'Today', points: grid.map((x) => ({ x: label(x), y: today(x) })) },
    ] }],
    tables: [{
      title: 'What the position is worth if the price moves',
      columns: [{ label: 'Price move' }, { label: 'Price', format: 'price' }, { label: 'Profit or loss today', format: 'money', tone: true }, { label: 'At half the time', format: 'money', tone: true }, { label: 'At expiry', format: 'money', tone: true }],
      rows,
    }],
    insights,
    note: 'Black-Scholes assumes constant volatility, no jumps and a European option that can only be exercised at expiry. Crypto moves in jumps and real prices include a volatility smile, so treat the model price as a reference, not a quote. Rates are entered as a yearly percentage.',
  };
};

// ───────────────────────── Portfolio risk ─────────────────────────

const portfolioRisk: ToolCompute = (i, coins = []) => {
  const names = ['A', 'B', 'C'];
  const values = names.map((_, k) => value(i, `value${k + 1}`));
  const vols = names.map((_, k) => value(i, `vol${k + 1}`));
  const returns = names.map((_, k) => value(i, `ret${k + 1}`));
  const c12 = value(i, 'corr12');
  const c13 = value(i, 'corr13');
  const c23 = value(i, 'corr23');
  const rf = value(i, 'riskFree');
  const horizon = Math.floor(value(i, 'months'));
  if (!finite(...values, ...vols, ...returns, c12, c13, c23, rf, horizon)) return problem(missing);
  if (values.some((v) => v < 0) || !(values.reduce((a, b) => a + b, 0) > 0)) return problem('Enter positive values for at least one holding. None can be negative.');
  if (vols.some((v) => v <= 0 || v > 400)) return problem('Volatility must be above 0 and at most 400 for every asset.');
  if ([c12, c13, c23].some((c) => c < -1 || c > 1)) return problem('Correlations must be between -1 and 1.');
  if (1 + 2 * c12 * c13 * c23 - c12 * c12 - c13 * c13 - c23 * c23 < -1e-9) return problem('These correlations cannot all be true together. For example, A and B cannot both track C closely while moving opposite to each other. Soften one of them.');
  if (horizon < 1 || horizon > 60) return problem('Horizon must be between 1 and 60 months.');

  const total = values.reduce((a, b) => a + b, 0);
  const w = values.map((v) => v / total);
  const sigma = vols.map((v) => v / 100);
  const corr = [[1, c12, c13], [c12, 1, c23], [c13, c23, 1]];
  const cov = corr.map((line, a) => line.map((c, b) => c * (sigma[a] as number) * (sigma[b] as number)));
  const covW = cov.map((line) => line.reduce((sum, c, b) => sum + c * (w[b] as number), 0));
  const variance = w.reduce((sum, wi, a) => sum + wi * (covW[a] as number), 0);
  const portVol = Math.sqrt(variance);
  const portRet = w.reduce((sum, wi, a) => sum + wi * (returns[a] as number), 0);
  const riskShare = w.map((wi, a) => (variance > 0 ? ((wi * (covW[a] as number)) / variance) * 100 : 0));
  const weightedVol = w.reduce((sum, wi, a) => sum + wi * (sigma[a] as number), 0);
  const diversification = portVol > 0 ? weightedVol / portVol : 1;
  const sharpe = portVol > 0 ? (portRet - rf) / (portVol * 100) : 0;
  const z = 1.645;
  const tailFactor = normPdf(z) / 0.05;
  const lossAt = (months: number, vol: number, mean: number): number => Math.max(0, total * (z * vol * Math.sqrt(months / 12) - (mean / 100) * (months / 12)));
  const var95 = lossAt(horizon, portVol, portRet);
  const cvar95 = Math.max(var95, total * (tailFactor * portVol * Math.sqrt(horizon / 12) - (portRet / 100) * (horizon / 12)));

  const label = (a: number): string => coins[a] || `Asset ${names[a]}`;
  const topRisk = riskShare.indexOf(Math.max(...riskShare));
  const insights: string[] = [];
  insights.push(`Together the mix has ${share(portVol * 100)} yearly volatility, against ${share(weightedVol * 100)} if the assets moved in lockstep. The diversification ratio is ${diversification.toFixed(2)}, so spreading the money removes about ${share((1 - 1 / diversification) * 100)} of the risk you would otherwise carry.`);
  insights.push(`${label(topRisk)} is ${share((w[topRisk] as number) * 100)} of your money but ${share(riskShare[topRisk] as number)} of your risk. Shares of risk, not money, show where a crash would come from.`);
  insights.push(`Over ${horizon} month${horizon === 1 ? '' : 's'}, in 1 case out of 20 you would lose at least ${money(var95)}. When it does go that badly, the average loss is about ${money(cvar95)}.`);
  const high = [c12, c13, c23].filter((c) => c > 0.8).length;
  if (high > 0) insights.push('Some pairs are highly correlated (above 0.8). In a sell-off, crypto assets tend to move together even more than they do on a calm day, so real diversification may be worse than shown.');

  return {
    headline: { label: 'Portfolio volatility (yearly)', value: portVol * 100, format: 'share', caption: `Expected return ${share(portRet)} a year, Sharpe ${sharpe.toFixed(2)}` },
    rows: [
      row('Total value', total, 'money'),
      row('Expected return (yearly)', portRet, 'percent', toneOf(portRet)),
      row('Volatility (yearly)', portVol * 100, 'share'),
      row('Return per unit of risk (Sharpe)', sharpe, 'number', toneOf(sharpe)),
      row('Diversification ratio', diversification, 'number'),
      row(`Loss in 1 case in 20, over ${horizon} months`, var95, 'money', var95 > 0 ? 'loss' : undefined),
      row('Average loss in that worst 5%', cvar95, 'money', cvar95 > 0 ? 'loss' : undefined),
    ],
    charts: [
      { kind: 'bar', title: 'Share of money against share of risk', yFormat: 'share', series: [
        { name: 'Share of money', points: names.map((_, a) => ({ x: label(a), y: (w[a] as number) * 100 })) },
        { name: 'Share of risk', points: names.map((_, a) => ({ x: label(a), y: riskShare[a] as number })) },
      ] },
      { kind: 'line', title: 'Loss in 1 case in 20, by time held', xLabel: 'Months', yFormat: 'money', series: [
        { name: 'Whole portfolio', points: Array.from({ length: Math.min(horizon, 24) }, (_, k) => ({ x: k + 1, y: lossAt(k + 1, portVol, portRet) })) },
      ] },
    ],
    tables: [{
      title: 'Each asset on its own',
      columns: [{ label: 'Asset' }, { label: 'Value', format: 'money' }, { label: 'Share of money', format: 'share' }, { label: 'Share of risk', format: 'share' }, { label: 'Volatility', format: 'share' }, { label: `Loss in 1 in 20 (${horizon}m)`, format: 'money' }],
      rows: names.map((_, a) => [label(a), values[a] as number, (w[a] as number) * 100, riskShare[a] as number, vols[a] as number, lossAt(horizon, sigma[a] as number, returns[a] as number) * (w[a] as number)]),
    }],
    insights,
    note: 'Assumes returns follow a normal distribution with fixed volatility and correlations. Real crypto returns have fatter tails, so the loss figures are likely too small in a true crash. Correlations rise in sell-offs. Historical volatilities are a starting point, not a promise.',
  };
};

// ───────────────────────── Strategy risk of ruin ─────────────────────────

interface StrategyRun { finals: number[]; ruinPct: number; curves: number[][]; marks: number[]; worstDd: number[] }

const simulateStrategy = (winRate: number, reward: number, riskPct: number, trades: number, ruinDd: number, runs: number, seed: number): StrategyRun => {
  const random = mulberry32(seed >>> 0);
  const step = Math.max(1, Math.round(trades / 25));
  const marks: number[] = [0];
  for (let t = step; t < trades; t += step) marks.push(t);
  marks.push(trades);
  const grid = marks.map(() => new Float64Array(runs));
  const finals = new Array<number>(runs).fill(0);
  const worstDd = new Array<number>(runs).fill(0);
  let ruined = 0;
  for (let run = 0; run < runs; run += 1) {
    let equity = 1;
    let peak = 1;
    let deepest = 0;
    let cp = 0;
    const record = (t: number) => { while (cp < marks.length && marks[cp] === t) { (grid[cp] as Float64Array)[run] = equity; cp += 1; } };
    record(0);
    for (let t = 1; t <= trades; t += 1) {
      equity *= random() < winRate ? 1 + (riskPct / 100) * reward : 1 - riskPct / 100;
      peak = Math.max(peak, equity);
      deepest = Math.max(deepest, 1 - equity / peak);
      record(t);
    }
    finals[run] = equity;
    worstDd[run] = deepest;
    if (deepest * 100 >= ruinDd) ruined += 1;
  }
  return { finals: finals.sort((a, b) => a - b), ruinPct: (ruined / runs) * 100, curves: grid.map((g) => Array.from(g).sort((a, b) => a - b)), marks, worstDd: worstDd.sort((a, b) => a - b) };
};

const strategyRisk: ToolCompute = (i) => {
  const winPct = value(i, 'winRate');
  const reward = value(i, 'reward');
  const riskPct = value(i, 'riskPct');
  const trades = Math.floor(value(i, 'trades'));
  const ruinDd = value(i, 'ruinDrawdown');
  const equity = value(i, 'equity');
  if (!finite(winPct, reward, riskPct, trades, ruinDd, equity)) return problem(missing);
  if (winPct <= 0 || winPct >= 100) return problem('Win rate must be between 0 and 100, not including either end.');
  if (reward <= 0 || reward > 50) return problem('Average win must be above 0 and at most 50 times your risk.');
  if (riskPct <= 0 || riskPct >= 100) return problem('Risk per trade must be above 0% and below 100%.');
  if (trades < 10 || trades > 1000) return problem('Number of trades must be between 10 and 1,000.');
  if (ruinDd < 5 || ruinDd >= 100) return problem('Drawdown that counts as ruin must be between 5% and 99%.');
  if (equity <= 0) return problem('Starting equity must be above zero.');

  const p = winPct / 100;
  const expectancy = p * reward - (1 - p);
  const kelly = (p - (1 - p) / reward) * 100;
  const runs = 2000;
  const seed = Math.floor(winPct * 101 + reward * 53 + riskPct * 29 + trades * 7 + ruinDd * 3);
  const main = simulateStrategy(p, reward, riskPct, trades, ruinDd, runs, seed);
  const at = (q: number): number => percentile(main.finals, q) * equity;
  const p10 = at(10);
  const p50 = at(50);
  const p90 = at(90);
  const typicalDd = percentile(main.worstDd, 50) * 100;
  const badDd = percentile(main.worstDd, 90) * 100;
  const lossChance = (main.finals.filter((f) => f < 1).length / runs) * 100;

  const levels = Array.from(new Set([0.5, 1, 2, 3, 5, 10, riskPct])).sort((a, b) => a - b);
  const sizes = levels.map((level) => {
    const r = level === riskPct ? main : simulateStrategy(p, reward, level, trades, ruinDd, 600, seed + Math.round(level * 10));
    return [`${level}%${level === riskPct ? ' (yours)' : ''}`, percentile(r.finals, 10) * equity, percentile(r.finals, 50) * equity, percentile(r.finals, 90) * equity, r.ruinPct];
  });

  const insights: string[] = [];
  insights.push(expectancy > 0
    ? `Each trade is worth ${expectancy.toFixed(2)} times what you risk, on average. That edge is real only if your win rate and average win hold up in live trading, and small samples fool people.`
    : `Each trade loses ${Math.abs(expectancy).toFixed(2)} times what you risk, on average. With no edge, sizing cannot save the account. It only changes how fast it goes.`);
  insights.push(`Over ${trades} trades, ${share(main.ruinPct)} of simulated accounts fall ${ruinDd}% or more from a peak at some point. A typical run suffers a ${share(typicalDd)} drawdown, and 1 run in 10 suffers ${share(badDd)} or worse.`);
  insights.push(kelly > 0
    ? `Full Kelly sizing is ${share(kelly)} per trade. It maximises growth on paper but gives brutal drawdowns, and a bad estimate of your edge makes it dangerous. Many traders use a half or a quarter of it, here ${share(kelly / 2)} or ${share(kelly / 4)}.`
    : 'The Kelly formula says to risk nothing at these numbers, because the edge is negative.');
  if (kelly > 0 && riskPct > kelly) insights.push(`You are risking more than full Kelly (${share(kelly)}). Past that point expected growth falls as risk rises, so you take more risk for a worse result.`);

  return {
    headline: { label: 'Middle outcome', value: p50, format: 'money', tone: toneOf(p50 - equity), caption: `From ${money(equity)} after ${trades} trades. Range: ${money(p10)} to ${money(p90)}` },
    rows: [
      row('Edge per trade (in units of risk)', expectancy, 'number', toneOf(expectancy)),
      row('Kelly size (% of equity per trade)', kelly, 'share'),
      row('Bad case (10th percentile)', p10, 'money', toneOf(p10 - equity)),
      row('Middle case (median)', p50, 'money', toneOf(p50 - equity)),
      row('Good case (90th percentile)', p90, 'money', toneOf(p90 - equity)),
      row('Chance of ending below the start', lossChance, 'share'),
      row(`Chance of a ${ruinDd}% drawdown at some point`, main.ruinPct, 'share'),
      row('Typical worst drawdown', typicalDd, 'share'),
    ],
    charts: [{ kind: 'line', title: 'Range of account values', xLabel: 'Trade number', yFormat: 'money', series: [
      { name: 'Good case (90th)', points: main.marks.map((t, k) => ({ x: t, y: percentile(main.curves[k] as number[], 90) * equity })) },
      { name: 'Middle (median)', points: main.marks.map((t, k) => ({ x: t, y: percentile(main.curves[k] as number[], 50) * equity })) },
      { name: 'Bad case (10th)', points: main.marks.map((t, k) => ({ x: t, y: percentile(main.curves[k] as number[], 10) * equity })) },
    ] }],
    tables: [{
      title: 'The same strategy at different risk sizes',
      columns: [{ label: 'Risk per trade' }, { label: 'Bad case', format: 'money' }, { label: 'Middle', format: 'money' }, { label: 'Good case', format: 'money' }, { label: `Chance of ${ruinDd}% drawdown`, format: 'share' }],
      rows: sizes,
    }],
    insights,
    note: 'Assumes every trade has the same win chance and the same size of win, which real trading does not. Streaks of losses in live trading are usually longer than a model with independent trades suggests. The same inputs always give the same result.',
  };
};

// ───────────────────────── Shared random walk ─────────────────────────

const gaussianFrom = (random: () => number) => (): number => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());

// ───────────────────────── Leveraged position simulator ─────────────────────────

interface LevRun { liqPct: number; finals: number[]; fundingPaid: number }

const STEPS_PER_DAY = 4;

const simulateLeverage = (o: { margin: number; leverage: number; direction: 1 | -1; maintenance: number; fundingPer8h: number; days: number; vol: number; drift: number; runs: number; seed: number }): LevRun => {
  const gaussian = gaussianFrom(mulberry32(o.seed >>> 0));
  const steps = o.days * STEPS_PER_DAY;
  const dt = 1 / (365 * STEPS_PER_DAY);
  const sigma = o.vol / 100;
  const mu = Math.log(1 + o.drift / 100);
  const units = (o.margin * o.leverage) / 1;
  const fundingStep = (o.fundingPer8h / 100) * 3 / STEPS_PER_DAY;
  const finals: number[] = [];
  let liquidated = 0;
  let funding = 0;
  for (let run = 0; run < o.runs; run += 1) {
    let price = 1;
    let paid = 0;
    let dead = false;
    for (let t = 0; t < steps; t += 1) {
      price *= Math.exp((mu - (sigma * sigma) / 2) * dt + sigma * Math.sqrt(dt) * gaussian());
      paid += o.direction * units * price * fundingStep;
      const equity = o.margin + o.direction * units * (price - 1) - paid;
      if (equity <= o.maintenance * units * price) { dead = true; break; }
    }
    if (dead) { liquidated += 1; finals.push(0); }
    else finals.push(o.margin + o.direction * units * (price - 1) - paid);
    funding += paid;
  }
  return { liqPct: (liquidated / o.runs) * 100, finals: finals.sort((a, b) => a - b), fundingPaid: funding / o.runs };
};

const leverageSim: ToolCompute = (i) => {
  const margin = value(i, 'margin');
  const leverage = value(i, 'leverage');
  const entry = value(i, 'entry');
  const isLong = value(i, 'isLong') !== 0;
  const maintenancePct = value(i, 'maintenancePct');
  const funding = value(i, 'funding');
  const days = Math.floor(value(i, 'days'));
  const vol = value(i, 'volatility');
  const drift = value(i, 'drift');
  if (!finite(margin, leverage, entry, maintenancePct, funding, days, vol, drift)) return problem(missing);
  if (!positive(margin, entry)) return problem('Margin and entry price must be above zero.');
  if (leverage < 1 || leverage > 125) return problem('Leverage must be between 1 and 125.');
  if (maintenancePct < 0 || maintenancePct >= 100 / leverage) return problem('Maintenance margin must be at least 0 and less than 100 divided by your leverage, or the position opens already liquidated.');
  if (days < 1 || days > 180) return problem('Days must be between 1 and 180.');
  if (vol <= 0 || vol > 300) return problem('Volatility must be above 0 and at most 300.');
  if (drift <= -100) return problem('Expected drift must be above -100%.');

  const dir: 1 | -1 = isLong ? 1 : -1;
  const mm = maintenancePct / 100;
  const notional = margin * leverage;
  const units = notional / entry;
  const liqPrice = isLong ? (entry * (1 - 1 / leverage)) / (1 - mm) : (entry * (1 + 1 / leverage)) / (1 + mm);
  const distance = (Math.abs(liqPrice - entry) / entry) * 100;
  const seed = Math.floor(margin * 3 + leverage * 101 + vol * 7 + days * 13 + funding * 1000);
  const base = { margin, direction: dir, maintenance: mm, fundingPer8h: funding, days, vol, drift, seed };
  const main = simulateLeverage({ ...base, leverage, runs: 2000 });
  const at = (q: number): number => percentile(main.finals, q);
  const expectedEquity = main.finals.reduce((a, b) => a + b, 0) / main.finals.length;
  const dailyFunding = dir * notional * (funding / 100) * 3;

  const levels = Array.from(new Set([1, 2, 3, 5, 10, 20, leverage])).filter((l) => l * mm < 1 && mm < 1 / l).sort((a, b) => a - b);
  const table = levels.map((l) => {
    const r = l === leverage ? main : simulateLeverage({ ...base, leverage: l, runs: 600, seed: seed + l });
    const lp = isLong ? (entry * (1 - 1 / l)) / (1 - mm) : (entry * (1 + 1 / l)) / (1 + mm);
    return [`${l}x${l === leverage ? ' (yours)' : ''}`, l === 1 && !isLong ? Number.NaN : lp, r.liqPct, percentile(r.finals, 50), percentile(r.finals, 90)] as (number | string)[];
  }).map((r) => r.map((c) => (typeof c === 'number' && Number.isNaN(c) ? 0 : c)));

  const moves = Array.from({ length: 21 }, (_, k) => -50 + k * 5);
  const roe = (lev: number, m: number): number => {
    const lp = isLong ? (1 - 1 / lev) / (1 - mm) - 1 : (1 + 1 / lev) / (1 + mm) - 1;
    const hit = isLong ? m / 100 <= lp : m / 100 >= lp;
    return hit ? -100 : dir * (m / 100) * lev * 100;
  };
  const curveLevels = Array.from(new Set([1, 3, 10, leverage])).sort((a, b) => a - b).filter((l) => mm < 1 / l);

  const insights: string[] = [];
  insights.push(`At ${leverage}x, the position is liquidated if the price ${isLong ? 'falls' : 'rises'} ${share(distance)} to ${money(liqPrice)}. A ${share(100 / leverage)} move against you wipes out your margin before the maintenance requirement is counted.`);
  insights.push(`Over ${days} days at ${vol}% volatility, ${share(main.liqPct)} of simulated paths hit liquidation. Price swings inside a day count, so the position can die on a spike and the price can recover afterwards.`);
  insights.push(funding === 0 ? 'Funding is set to zero. Real perpetual futures charge or pay funding every 8 hours.' : `Funding ${dailyFunding >= 0 ? 'costs' : 'pays'} about ${money(Math.abs(dailyFunding))} a day on this position, ${money(Math.abs(dailyFunding) * days)} over ${days} days, which ${dailyFunding >= 0 ? 'moves the liquidation price closer over time' : 'gives you a small cushion'}.`);
  insights.push(`The average account value at the end is ${money(expectedEquity)} on ${money(margin)} of margin. Liquidation caps the loss at your margin, but it also locks in the loss, which is the main reason leverage hurts more than a spot position that can wait.`);

  return {
    headline: { label: 'Liquidation price', value: liqPrice, format: 'price', tone: 'loss', caption: `${share(distance)} ${isLong ? 'below' : 'above'} entry. ${share(main.liqPct)} chance of liquidation in ${days} days` },
    rows: [
      row('Position size', notional, 'money'),
      row('Units of the coin', units, 'number'),
      row('Chance of liquidation in the period', main.liqPct, 'share'),
      row('Bad case account value (10th percentile)', at(10), 'money', toneOf(at(10) - margin)),
      row('Middle case account value', at(50), 'money', toneOf(at(50) - margin)),
      row('Good case account value (90th percentile)', at(90), 'money', toneOf(at(90) - margin)),
      row('Average account value', expectedEquity, 'money', toneOf(expectedEquity - margin)),
      row('Funding per day', dailyFunding, 'money', dailyFunding > 0 ? 'loss' : toneOf(-dailyFunding)),
    ],
    charts: [{ kind: 'line', title: 'Return on margin by price move', xLabel: 'Price move (%)', yFormat: 'percent', series: curveLevels.map((l) => ({ name: `${l}x${l === leverage ? ' (yours)' : ''}`, points: moves.map((m) => ({ x: m, y: roe(l, m) })) })) }],
    tables: [{
      title: 'The same trade at different leverage',
      columns: [{ label: 'Leverage' }, { label: 'Liquidation price', format: 'price' }, { label: 'Chance of liquidation', format: 'share' }, { label: 'Middle account value', format: 'money' }, { label: 'Good case (90th)', format: 'money' }],
      rows: table,
    }],
    insights,
    note: 'Price is simulated four times a day with steady volatility. Real exchanges use a mark price, charge fees and a liquidation penalty, and use tiered maintenance rates for large positions. Check yours. A liquidation penalty makes the real loss slightly larger than shown.',
  };
};

// ───────────────────────── Crypto-backed loan health ─────────────────────────

const simulateLoan = (o: { coins: number; borrow: number; threshold: number; apr: number; days: number; vol: number; drift: number; runs: number; seed: number }): { liqPct: number; byDay: number[] } => {
  const gaussian = gaussianFrom(mulberry32(o.seed >>> 0));
  const dt = 1 / 365;
  const sigma = o.vol / 100;
  const mu = Math.log(1 + o.drift / 100);
  const hit = new Array<number>(o.days + 1).fill(0);
  let liquidated = 0;
  for (let run = 0; run < o.runs; run += 1) {
    let price = 1;
    let debt = o.borrow;
    for (let d = 1; d <= o.days; d += 1) {
      price *= Math.exp((mu - (sigma * sigma) / 2) * dt + sigma * Math.sqrt(dt) * gaussian());
      debt *= 1 + (o.apr / 100) * dt;
      if (o.coins * price * o.threshold < debt) { liquidated += 1; hit[d] = (hit[d] ?? 0) + 1; break; }
    }
  }
  let running = 0;
  return { liqPct: (liquidated / o.runs) * 100, byDay: hit.map((h) => { running += h; return (running / o.runs) * 100; }) };
};

const loanHealth: ToolCompute = (i) => {
  const coins = value(i, 'coins');
  const price = value(i, 'price');
  const borrow = value(i, 'borrow');
  const thresholdPct = value(i, 'threshold');
  const apr = value(i, 'apr');
  const days = Math.floor(value(i, 'days'));
  const vol = value(i, 'volatility');
  const drift = value(i, 'drift');
  if (!finite(coins, price, borrow, thresholdPct, apr, days, vol, drift)) return problem(missing);
  if (!positive(coins, price, borrow)) return problem('Collateral, price and amount borrowed must be above zero.');
  if (thresholdPct <= 0 || thresholdPct >= 100) return problem('Liquidation threshold must be between 0 and 100.');
  if (apr < 0 || apr > 200) return problem('Borrow rate must be between 0 and 200.');
  if (days < 1 || days > 730) return problem('Days must be between 1 and 730.');
  if (vol <= 0 || vol > 300) return problem('Volatility must be above 0 and at most 300.');
  if (drift <= -100) return problem('Expected drift must be above -100%.');

  const threshold = thresholdPct / 100;
  const collateral = coins * price;
  const health = (collateral * threshold) / borrow;
  if (health <= 1) return problem(`This loan is already below the liquidation line. Its health factor is ${health.toFixed(2)}. Borrow less or add collateral.`);
  const liqPrice = borrow / (coins * threshold);
  const dropToLiq = (1 - liqPrice / price) * 100;
  const capacity = collateral * threshold;
  const debtAfter = borrow * (1 + apr / 100 * (days / 365));
  const interest = debtAfter - borrow;
  const seed = Math.floor(coins * 11 + borrow * 3 + vol * 17 + days * 5);
  const base = { threshold, apr, days, vol, drift, seed };
  // The simulated price starts at 1, so the collateral is passed as its dollar value.
  const normalised = simulateLoan({ ...base, coins: collateral, borrow, runs: 2000 });
  const liqPct = normalised.liqPct;

  const targets = [1.25, 1.5, 2, 2.5, 3];
  const targetRows = targets.map((hf) => {
    const maxBorrow = capacity / hf;
    const r = simulateLoan({ ...base, coins: collateral, borrow: maxBorrow, runs: 600, seed: seed + Math.round(hf * 10) });
    return [hf.toFixed(2), maxBorrow, (maxBorrow / collateral) * 100, maxBorrow / (coins * threshold), r.liqPct];
  });

  const drops = [-10, -20, -30, -40, -50, -60];
  const insights: string[] = [];
  insights.push(`The loan is liquidated if the price falls to ${money(liqPrice)}, a ${share(dropToLiq)} drop. Your health factor is ${health.toFixed(2)}. Below 1.00 the lender sells your collateral.`);
  insights.push(`Over ${days} days at ${vol}% volatility, ${share(liqPct)} of simulated paths are liquidated. Interest of ${money(interest)} adds to the debt, so the safe price slowly rises even if the market goes sideways.`);
  insights.push(liqPct >= 10
    ? 'That is a high chance of being forced to sell at a bad price. Look at the table: borrowing less or adding collateral moves you to a much safer row.'
    : 'The chance is modest, but a crash can move faster than you can add collateral. Set an alert well above the liquidation price.');
  insights.push(`In a real liquidation the lender also takes a penalty, often 5 to 10 percent of the collateral sold, so the loss is bigger than the debt alone.`);

  const step = Math.max(1, Math.round(days / 30));
  const curve: ChartPoint[] = [];
  for (let d = 0; d <= days; d += step) curve.push({ x: d, y: normalised.byDay[d] ?? 0 });
  if ((curve[curve.length - 1]?.x ?? 0) !== days) curve.push({ x: days, y: normalised.byDay[days] ?? 0 });

  return {
    headline: { label: 'Chance of liquidation', value: liqPct, format: 'share', tone: liqPct >= 10 ? 'loss' : undefined, caption: `Health factor ${health.toFixed(2)}. Liquidated at ${money(liqPrice)}` },
    rows: [
      row('Collateral value', collateral, 'money'),
      row('Loan to value', (borrow / collateral) * 100, 'share'),
      row('Health factor', health, 'number'),
      row('Liquidation price', liqPrice, 'price', 'loss'),
      row('Drop that triggers liquidation', dropToLiq, 'share'),
      row(`Interest over ${days} days`, interest, 'money', 'loss'),
      row('Most you could borrow at the threshold', capacity, 'money'),
    ],
    charts: [{ kind: 'area', title: 'Chance of liquidation by day', xLabel: 'Day', yFormat: 'share', series: [{ name: 'Cumulative chance', points: curve }] }],
    tables: [
      {
        title: 'Health factor after a price drop',
        columns: [{ label: 'Price move' }, { label: 'Price', format: 'price' }, { label: 'Health factor', format: 'number' }, { label: 'Status' }],
        rows: drops.map((d) => {
          const hf = (collateral * (1 + d / 100) * threshold) / borrow;
          return [`${d}%`, price * (1 + d / 100), hf, hf > 1.25 ? 'Safe' : hf > 1 ? 'Danger' : 'Liquidated'];
        }),
      },
      {
        title: 'How much to borrow',
        columns: [{ label: 'Target health factor' }, { label: 'Borrow', format: 'money' }, { label: 'Loan to value', format: 'share' }, { label: 'Liquidation price', format: 'price' }, { label: `Chance in ${days} days`, format: 'share' }],
        rows: targetRows,
      },
    ],
    insights,
    note: 'Collateral price is simulated daily with steady volatility, and interest accrues daily. It ignores falling prices that happen within a day, liquidation penalties, changing borrow rates and lender-specific rules. Treat the chance as a rough guide.',
  };
};

// ───────────────────────── Withdrawal sustainability ─────────────────────────

const simulateWithdrawals = (o: { start: number; spend: number; years: number; ret: number; vol: number; inflation: number; runs: number; seed: number; track?: boolean }) => {
  const gaussian = gaussianFrom(mulberry32(o.seed >>> 0));
  const sigma = o.vol / 100;
  const mu = Math.log(1 + o.ret / 100);
  const monthlyDrift = (mu - (sigma * sigma) / 2) / 12;
  const monthlySigma = sigma / Math.sqrt(12);
  const months = o.years * 12;
  const balances = Array.from({ length: o.years + 1 }, () => new Float64Array(o.runs));
  const finals: number[] = [];
  const depletedYears: number[] = [];
  let ok = 0;
  for (let run = 0; run < o.runs; run += 1) {
    let balance = o.start;
    let spend = o.spend / 12;
    let failedAt = -1;
    (balances[0] as Float64Array)[run] = balance;
    for (let m = 1; m <= months; m += 1) {
      balance -= spend;
      if (balance <= 0) { balance = 0; failedAt = failedAt < 0 ? m / 12 : failedAt; }
      else balance *= Math.exp(monthlyDrift + monthlySigma * gaussian());
      if (m % 12 === 0) { spend *= 1 + o.inflation / 100; (balances[m / 12] as Float64Array)[run] = balance; }
    }
    if (failedAt < 0) ok += 1; else depletedYears.push(failedAt);
    finals.push(balance);
  }
  return { successPct: (ok / o.runs) * 100, finals: finals.sort((a, b) => a - b), balances, depletedYears: depletedYears.sort((a, b) => a - b) };
};

const withdrawalPlan: ToolCompute = (i) => {
  const start = value(i, 'start');
  const spend = value(i, 'spend');
  const years = Math.floor(value(i, 'years'));
  const ret = value(i, 'expectedReturn');
  const vol = value(i, 'volatility');
  const inflation = value(i, 'inflation');
  if (!finite(start, spend, years, ret, vol, inflation)) return problem(missing);
  if (!positive(start, spend)) return problem('Portfolio and yearly spending must be above zero.');
  if (years < 1 || years > 60) return problem('Years must be between 1 and 60.');
  if (ret <= -100) return problem('Expected return must be above -100%.');
  if (vol <= 0 || vol > 200) return problem('Volatility must be above 0 and at most 200.');
  if (inflation < -10 || inflation > 50) return problem('Inflation must be between -10 and 50.');

  const seed = Math.floor(start / 100 + spend / 10 + years * 31 + ret * 7 + vol * 3 + inflation * 11);
  const rate = (spend / start) * 100;
  const main = simulateWithdrawals({ start, spend, years, ret, vol, inflation, runs: 2000, seed });
  const f = (q: number): number => percentile(main.finals, q);
  const band = (q: number): ChartPoint[] => main.balances.map((b, y) => ({ x: y, y: percentile(Array.from(b).sort((a, c) => a - c), q) }));
  const realFactor = Math.pow(1 + inflation / 100, years);
  const medianDepleted = main.depletedYears.length ? percentile(main.depletedYears, 50) : 0;

  const rates = Array.from(new Set([2, 3, 4, 5, 6, 8, Math.round(rate * 10) / 10])).sort((a, b) => a - b);
  const rows = rates.map((r) => {
    const sim = Math.abs(r - rate) < 0.06 ? main : simulateWithdrawals({ start, spend: (start * r) / 100, years, ret, vol, inflation, runs: 600, seed: seed + Math.round(r * 10) });
    return [`${r}%${Math.abs(r - rate) < 0.06 ? ' (yours)' : ''}`, (start * r) / 100, sim.successPct, percentile(sim.finals, 50)] as (string | number)[];
  });

  const insights: string[] = [];
  insights.push(`Withdrawing ${money(spend)} a year is ${share(rate)} of the starting amount, raised for ${share(inflation)} inflation. In ${share(main.successPct)} of ${years}-year simulations, the money lasts the whole time.`);
  insights.push(main.successPct < 100
    ? `In the paths that fail, the money typically runs out around year ${medianDepleted.toFixed(0)}. The early years matter most: a crash soon after you start withdrawing does the most damage, because you sell more coins at low prices.`
    : 'No simulated path ran out. That can happen at low withdrawal rates, but check that your volatility and return are not too generous.');
  insights.push(`The middle outcome ends at ${money(f(50))}, which buys about ${money(f(50) / realFactor)} in today's terms. The bad case (1 in 10) ends at ${money(f(10))}.`);
  insights.push('Crypto is more volatile than the stock and bond mixes that the classic 4% rule was built on. Rates that look safe for a traditional portfolio can fail here, so test your own numbers.');

  return {
    headline: { label: 'Chance the money lasts', value: main.successPct, format: 'share', tone: main.successPct < 80 ? 'loss' : main.successPct >= 95 ? 'gain' : undefined, caption: `${share(rate)} withdrawal rate over ${years} years` },
    rows: [
      row('Starting withdrawal rate', rate, 'share'),
      row('Chance the money lasts', main.successPct, 'share'),
      row('Bad case ending balance (10th percentile)', f(10), 'money'),
      row('Middle case ending balance', f(50), 'money'),
      row('Good case ending balance (90th percentile)', f(90), 'money'),
      row('Middle case in today\'s money', f(50) / realFactor, 'money'),
      row('Typical year the money runs out, when it does', medianDepleted, 'number'),
    ],
    charts: [{ kind: 'line', title: 'Range of balances over time', xLabel: 'Year', yFormat: 'money', series: [
      { name: 'Good case (90th)', points: band(90) },
      { name: 'Middle (median)', points: band(50) },
      { name: 'Bad case (10th)', points: band(10) },
    ] }],
    tables: [{
      title: 'Different withdrawal rates',
      columns: [{ label: 'Rate' }, { label: 'Spend per year', format: 'money' }, { label: 'Chance it lasts', format: 'share' }, { label: 'Middle ending balance', format: 'money' }],
      rows,
    }],
    insights,
    note: 'Withdrawals are taken monthly and rise with inflation each year. Returns are random with steady volatility, and taxes and fees are not counted. Real markets have long slumps that this model underplays. The same inputs always give the same result.',
  };
};

export const ADVANCED_COMPUTE: Record<string, ToolCompute> = {
  'tax-lots': taxLots,
  'liquidity-pool': poolSimulator,
  'scenario-planner': scenarioPlanner,
  rebalancer,
  'long-term-plan': longTermPlan,
  'exchange-fees': exchangeFees,
  'dca-simulator': dcaSimulator,
  'options-greeks': optionsGreeks,
  'portfolio-risk': portfolioRisk,
  'strategy-risk': strategyRisk,
  'leverage-sim': leverageSim,
  'loan-health': loanHealth,
  'withdrawal-plan': withdrawalPlan,
};
