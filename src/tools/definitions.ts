import type { ToolMeta } from './types';

// Tool descriptions and inputs. The formulas live in free.ts (browser) and
// server/paidTools.ts (server only), so paid formulas never ship to the browser.
export const TOOLS: ToolMeta[] = [
  {
    id: 'dca', name: 'Dollar-cost averaging', category: 'Returns', paid: false,
    description: 'See what regular buys add up to, with an optional growth rate.',
    fields: [
      { name: 'perPeriod', label: 'Amount per month', defaultValue: 100, min: 0 },
      { name: 'periods', label: 'Number of months', defaultValue: 12, min: 1, step: 1, range: [1, 120] },
      { name: 'annualRate', label: 'Expected annual return (%)', defaultValue: 0, help: 'Use 0 to see only what you invest.', range: [-20, 100] },
    ],
  },
  {
    id: 'pnl', name: 'Profit and loss', category: 'Returns', paid: false,
    description: 'The result of one trade, after fees on both sides.',
    fields: [
      { name: 'buyPrice', label: 'Buy price', defaultValue: 100, min: 0 },
      { name: 'sellPrice', label: 'Sell price', defaultValue: 120, min: 0, fill: { source: 'price' } },
      { name: 'amount', label: 'Amount', defaultValue: 10, min: 0 },
      { name: 'feePct', label: 'Fee per trade (%)', defaultValue: 0.25, min: 0, range: [0, 2] },
    ],
  },
  {
    id: 'position-size', name: 'Position size', category: 'Position and risk', paid: false,
    description: 'Size a trade so that hitting your stop loses only the amount you chose to risk.',
    fields: [
      { name: 'accountSize', label: 'Account size', defaultValue: 10000, min: 0 },
      { name: 'riskPct', label: 'Risk per trade (%)', defaultValue: 1, min: 0, range: [0.1, 5] },
      { name: 'entry', label: 'Entry price', defaultValue: 50, min: 0, fill: { source: 'price' } },
      { name: 'stop', label: 'Stop-loss price', defaultValue: 45, min: 0, fill: { source: 'price', scale: 0.9 } },
    ],
  },
  {
    id: 'break-even', name: 'Break-even price', category: 'Position and risk', paid: false,
    description: 'The sell price you need to cover the fees on a buy and a sell.',
    fields: [
      { name: 'buyPrice', label: 'Buy price', defaultValue: 100, min: 0, fill: { source: 'price' } },
      { name: 'feePct', label: 'Fee per trade (%)', defaultValue: 0.5, min: 0, range: [0, 2] },
    ],
  },
  {
    id: 'risk-reward', name: 'Risk to reward', category: 'Position and risk', paid: false,
    description: 'Compare how much a trade risks against how much it could gain.',
    fields: [
      { name: 'entry', label: 'Entry price', defaultValue: 50, min: 0, fill: { source: 'price' } },
      { name: 'stop', label: 'Stop-loss price', defaultValue: 45, min: 0, fill: { source: 'price', scale: 0.9 } },
      { name: 'target', label: 'Target price', defaultValue: 65, min: 0, fill: { source: 'price', scale: 1.2 } },
    ],
  },
  {
    id: 'liquidation-price', name: 'Liquidation price (estimate)', category: 'Position and risk', paid: false,
    description: 'Roughly where a leveraged position would be closed. Ignores fees and funding.',
    fields: [
      { name: 'entry', label: 'Entry price', defaultValue: 100, min: 0, fill: { source: 'price' } },
      { name: 'leverage', label: 'Leverage (x)', defaultValue: 5, min: 1, range: [1, 50] },
      { name: 'maintenancePct', label: 'Maintenance margin (%)', defaultValue: 0.5, min: 0, range: [0, 5] },
      { name: 'isLong', label: 'Direction', defaultValue: 1, options: [{ value: 1, label: 'Long (you profit if price rises)' }, { value: 0, label: 'Short (you profit if price falls)' }] },
    ],
  },
  {
    id: 'recovery-needed', name: 'Gain needed to recover', category: 'Position and risk', paid: false,
    description: 'How much a holding must rise to get back to where it was after a fall.',
    fields: [
      { name: 'lossPct', label: 'Loss so far (%)', defaultValue: 50, min: 0, range: [1, 99] },
    ],
  },
  {
    id: 'roi', name: 'Return on investment', category: 'Returns', paid: false,
    description: 'Gain and ROI from what you paid and what it is worth now.',
    fields: [
      { name: 'invested', label: 'Amount invested', defaultValue: 1000, min: 0 },
      { name: 'currentValue', label: 'Current value', defaultValue: 1250, min: 0 },
    ],
  },
  {
    id: 'compound-growth', name: 'Compound growth', category: 'Returns', paid: false,
    description: 'What a lump sum grows to with compounding.',
    fields: [
      { name: 'principal', label: 'Starting amount', defaultValue: 1000, min: 0 },
      { name: 'ratePct', label: 'Annual rate (%)', defaultValue: 10, range: [0, 50] },
      { name: 'years', label: 'Years', defaultValue: 5, min: 0, range: [1, 40] },
      { name: 'timesPerYear', label: 'Compounding periods per year', defaultValue: 12, min: 1, step: 1 },
    ],
  },
  {
    id: 'apr-to-apy', name: 'APR to APY', category: 'Staking and yield', paid: false,
    description: 'Convert a stated yearly rate into the effective yearly rate once compounding is counted.',
    fields: [
      { name: 'aprPct', label: 'APR (%)', defaultValue: 12, range: [0, 100] },
      { name: 'timesPerYear', label: 'Compounding periods per year', defaultValue: 365, min: 1, step: 1 },
    ],
  },
  {
    id: 'staking-rewards', name: 'Staking rewards', category: 'Staking and yield', paid: false,
    description: 'Estimate rewards from a staked amount at a fixed yearly rate (simple, not compounded).',
    fields: [
      { name: 'amount', label: 'Amount staked (coins)', defaultValue: 10, min: 0 },
      { name: 'price', label: 'Coin price', defaultValue: 100, min: 0, fill: { source: 'price' } },
      { name: 'aprPct', label: 'Reward rate (% a year)', defaultValue: 5, min: 0, range: [0, 30] },
      { name: 'days', label: 'Days staked', defaultValue: 90, min: 1, range: [1, 730] },
    ],
  },
  {
    id: 'coin-to-coin', name: 'Coin to coin', category: 'Converters', paid: false,
    description: 'How many of one coin you get for another, from their prices.',
    fields: [
      { name: 'amount', label: 'Amount you hold', defaultValue: 1, min: 0 },
      { name: 'priceFrom', label: 'Price of the coin you hold', defaultValue: 100, min: 0 },
      { name: 'priceTo', label: 'Price of the coin you want', defaultValue: 20, min: 0 },
    ],
  },
  {
    id: 'fiat-to-coin', name: 'Fiat to coin', category: 'Converters', paid: false,
    description: 'How many coins a fiat amount buys after a trading fee.',
    fields: [
      { name: 'fiat', label: 'Amount to spend', defaultValue: 1000, min: 0 },
      { name: 'price', label: 'Coin price', defaultValue: 100, min: 0, fill: { source: 'price' } },
      { name: 'feePct', label: 'Trading fee (%)', defaultValue: 1, min: 0, range: [0, 5] },
    ],
  },
  {
    id: 'btc-to-sats', name: 'BTC to sats', category: 'Converters', paid: false,
    description: 'Convert bitcoin into satoshis (1 BTC = 100,000,000 sats).',
    fields: [
      { name: 'btc', label: 'Amount in BTC', defaultValue: 0.5, min: 0, step: 0.00000001 },
    ],
  },
  {
    id: 'market-cap', name: 'Market cap and FDV', category: 'Market', paid: false,
    description: 'Market cap from circulating supply, and fully diluted value from maximum supply.',
    fields: [
      { name: 'price', label: 'Coin price', defaultValue: 2, min: 0, fill: { source: 'price' } },
      { name: 'circulating', label: 'Circulating supply', defaultValue: 1000000, min: 0, fill: { source: 'circulating' } },
      { name: 'maxSupply', label: 'Maximum supply (0 if none)', defaultValue: 2000000, min: 0, fill: { source: 'totalSupply' } },
    ],
  },
  {
    id: 'market-share', name: 'Market share', category: 'Market', paid: false,
    description: 'What share of the total market value one coin makes up.',
    fields: [
      { name: 'coinCap', label: 'Coin market cap', defaultValue: 1000000, min: 0, fill: { source: 'marketCap' } },
      { name: 'totalCap', label: 'Total market cap', defaultValue: 100000000, min: 1 },
    ],
  },
  {
    id: 'average-cost', name: 'Average cost of two buys', category: 'Position and risk', paid: false,
    description: 'Your average price across two buys at different prices.',
    fields: [
      { name: 'qty1', label: 'First buy: amount', defaultValue: 1, min: 0 },
      { name: 'price1', label: 'First buy: price', defaultValue: 100, min: 0 },
      { name: 'qty2', label: 'Second buy: amount', defaultValue: 2, min: 0 },
      { name: 'price2', label: 'Second buy: price', defaultValue: 130, min: 0 },
    ],
  },
  {
    id: 'tax-lots', name: 'Tax-lot optimizer', category: 'Advanced', paid: true, tracker: 'lots',
    description: 'Sell from several purchase lots and see the gain, holding period and estimated tax under FIFO, LIFO, highest-cost-first and average cost.',
    highlights: [
      'Compares four cost-basis methods on the same sale, side by side',
      'Splits gains into short and long term and estimates the tax on each',
      'Shows which lots each method sells, so you can match your records',
    ],
    presets: [
      { label: 'Mixed lots, half sold', values: { lot1Qty: 1, lot1Price: 20000, lot1Days: 500, lot2Qty: 1, lot2Price: 60000, lot2Days: 300, lot3Qty: 1, lot3Price: 30000, lot3Days: 90, lot4Qty: 0, lot4Price: 0, lot4Days: 0, sellQty: 1.5, sellPrice: 45000 } },
      { label: 'Selling at a loss', values: { lot1Qty: 2, lot1Price: 60000, lot1Days: 400, lot2Qty: 1, lot2Price: 25000, lot2Days: 100, lot3Qty: 0, lot3Price: 0, lot3Days: 0, lot4Qty: 0, lot4Price: 0, lot4Days: 0, sellQty: 1.5, sellPrice: 40000 } },
    ],
    fields: [
      { name: 'lot1Qty', label: 'Lot 1: amount', defaultValue: 1, min: 0, group: 'Your purchase lots (leave unused lots at 0)' },
      { name: 'lot1Price', label: 'Lot 1: buy price', defaultValue: 20000, min: 0 },
      { name: 'lot1Days', label: 'Lot 1: days held', defaultValue: 500, min: 0, step: 1 },
      { name: 'lot2Qty', label: 'Lot 2: amount', defaultValue: 1, min: 0 },
      { name: 'lot2Price', label: 'Lot 2: buy price', defaultValue: 60000, min: 0 },
      { name: 'lot2Days', label: 'Lot 2: days held', defaultValue: 300, min: 0, step: 1 },
      { name: 'lot3Qty', label: 'Lot 3: amount', defaultValue: 1, min: 0 },
      { name: 'lot3Price', label: 'Lot 3: buy price', defaultValue: 30000, min: 0 },
      { name: 'lot3Days', label: 'Lot 3: days held', defaultValue: 90, min: 0, step: 1 },
      { name: 'lot4Qty', label: 'Lot 4: amount', defaultValue: 0, min: 0 },
      { name: 'lot4Price', label: 'Lot 4: buy price', defaultValue: 0, min: 0 },
      { name: 'lot4Days', label: 'Lot 4: days held', defaultValue: 0, min: 0, step: 1 },
      { name: 'sellQty', label: 'Amount sold', defaultValue: 1.5, min: 0, group: 'The sale' },
      { name: 'sellPrice', label: 'Sell price', defaultValue: 45000, min: 0 },
      { name: 'shortRate', label: 'Short-term tax rate (%)', defaultValue: 35, min: 0, max: 100, group: 'Tax rules (check your country)', range: [0, 50] },
      { name: 'longRate', label: 'Long-term tax rate (%)', defaultValue: 15, min: 0, max: 100, range: [0, 40] },
      { name: 'longDays', label: 'Days to count as long term', defaultValue: 365, min: 0, step: 1 },
    ],
  },
  {
    id: 'liquidity-pool', name: 'Liquidity pool simulator', category: 'Advanced', paid: true,
    description: 'Compare providing liquidity with simply holding: impermanent loss, fee income, the day you break even and the full loss curve.',
    highlights: [
      'Impermanent loss measured in money, not just a percentage',
      'Fee income over time against the loss, with your break-even day',
      'The full loss curve across price moves, plus the fee rate you would need',
    ],
    presets: [
      { label: 'Volatile pair, high fees', values: { deposit: 10000, priceChangePct: 150, feeApr: 60, days: 90 } },
      { label: 'Stable pair', values: { deposit: 10000, priceChangePct: 5, feeApr: 8, days: 180 } },
    ],
    fields: [
      { name: 'deposit', label: 'Total deposited (both sides)', defaultValue: 10000, min: 0, group: 'Your position' },
      { name: 'priceChangePct', label: 'Price change of one token vs the other (%)', defaultValue: 100, min: -99, help: 'Assumes the move happens right after you deposit.', range: [-90, 500] },
      { name: 'feeApr', label: 'Fee income for providers (% a year)', defaultValue: 25, min: 0, group: 'Pool earnings', range: [0, 200] },
      { name: 'days', label: 'Days in the pool', defaultValue: 90, min: 1, step: 1, range: [1, 730] },
    ],
  },
  {
    id: 'scenario-planner', name: 'Scenario and risk planner', category: 'Advanced', paid: true, tracker: 'position',
    description: 'Stress-test a holding: a full ladder of price moves, weighted bear, base and bull outcomes, and the cost of your stop-loss.',
    highlights: [
      'A ladder of price moves from -70% to +300% with the gain needed to recover',
      'Probability-weighted expected value from your own bear, base and bull view',
      'Stop-loss and target math: what you lose, what you make, reward to risk',
    ],
    presets: [
      { label: 'Cautious holder', values: { amount: 2, entry: 60000, current: 52000, bearPrice: 30000, bearProb: 30, basePrice: 60000, baseProb: 50, bullPrice: 110000, bullProb: 20, stopPrice: 45000, targetPrice: 90000 } },
    ],
    fields: [
      { name: 'amount', label: 'Amount held', defaultValue: 10, min: 0, group: 'Your position' },
      { name: 'entry', label: 'Your average buy price', defaultValue: 100, min: 0 },
      { name: 'current', label: 'Current price', defaultValue: 90, min: 0, fill: { source: 'price' } },
      { name: 'bearPrice', label: 'Bear case price', defaultValue: 50, min: 0, group: 'Your outlook', fill: { source: 'price', scale: 0.5 } },
      { name: 'bearProb', label: 'Bear case chance (%)', defaultValue: 30, min: 0, max: 100, range: [0, 100] },
      { name: 'basePrice', label: 'Base case price', defaultValue: 100, min: 0, fill: { source: 'price' } },
      { name: 'baseProb', label: 'Base case chance (%)', defaultValue: 50, min: 0, max: 100, range: [0, 100] },
      { name: 'bullPrice', label: 'Bull case price', defaultValue: 180, min: 0, fill: { source: 'price', scale: 1.8 } },
      { name: 'bullProb', label: 'Bull case chance (%)', defaultValue: 20, min: 0, max: 100, help: 'The three chances must add to 100.', range: [0, 100] },
      { name: 'stopPrice', label: 'Stop-loss price (0 for none)', defaultValue: 75, min: 0, group: 'Exit plan', fill: { source: 'price', scale: 0.85 } },
      { name: 'targetPrice', label: 'Target price (0 for none)', defaultValue: 140, min: 0, fill: { source: 'price', scale: 1.4 } },
    ],
  },
  {
    id: 'rebalancer', name: 'Portfolio rebalancer', category: 'Advanced', paid: true, tracker: 'holdings',
    description: 'Bring up to five holdings back to your target split, by selling and buying or by directing new money only, with fees counted.',
    highlights: [
      'Exact buy and sell amounts for up to five holdings',
      'A buy-only plan that uses new money so you avoid selling',
      'Drift bands, so you only trade when it is worth the fees',
    ],
    presets: [
      { label: 'Crypto-heavy drift', values: { value1: 9000, target1: 40, value2: 2500, target2: 25, value3: 1500, target3: 20, value4: 600, target4: 10, value5: 400, target5: 5, newCash: 0, feePct: 0.1, bandPct: 5 } },
      { label: 'Adding new money', values: { value1: 5000, target1: 50, value2: 3000, target2: 30, value3: 2000, target3: 20, value4: 0, target4: 0, value5: 0, target5: 0, newCash: 2000, feePct: 0.1, bandPct: 5 } },
    ],
    fields: [
      { name: 'value1', label: 'Holding 1: value', defaultValue: 5000, min: 0, group: 'Your holdings (value now, then target %)' },
      { name: 'target1', label: 'Holding 1: target (%)', defaultValue: 40, min: 0, max: 100 },
      { name: 'value2', label: 'Holding 2: value', defaultValue: 3000, min: 0 },
      { name: 'target2', label: 'Holding 2: target (%)', defaultValue: 25, min: 0, max: 100 },
      { name: 'value3', label: 'Holding 3: value', defaultValue: 1500, min: 0 },
      { name: 'target3', label: 'Holding 3: target (%)', defaultValue: 20, min: 0, max: 100 },
      { name: 'value4', label: 'Holding 4: value', defaultValue: 400, min: 0 },
      { name: 'target4', label: 'Holding 4: target (%)', defaultValue: 10, min: 0, max: 100 },
      { name: 'value5', label: 'Holding 5: value', defaultValue: 100, min: 0 },
      { name: 'target5', label: 'Holding 5: target (%)', defaultValue: 5, min: 0, max: 100, help: 'Targets must add to 100.' },
      { name: 'newCash', label: 'New money to add', defaultValue: 0, min: 0, group: 'Rules' },
      { name: 'feePct', label: 'Trading fee (%)', defaultValue: 0.1, min: 0, range: [0, 2] },
      { name: 'bandPct', label: 'Only rebalance if drift exceeds (%)', defaultValue: 5, min: 0, range: [0, 20] },
    ],
  },
  {
    id: 'long-term-plan', name: 'Long-term wealth planner', category: 'Advanced', paid: true, tracker: 'start-value',
    description: 'Project savings for up to 40 years with low, base and high returns, rising contributions, inflation and a goal.',
    highlights: [
      'Three return scenarios on one chart, with your contributions underneath',
      'Value in today’s money after inflation, year by year',
      'Tells you the monthly amount needed to reach your goal',
    ],
    presets: [
      { label: 'Retirement-style', values: { start: 5000, monthly: 400, raisePct: 3, years: 25, lowRate: 3, baseRate: 8, highRate: 12, inflation: 3, goal: 500000 } },
      { label: 'Aggressive crypto', values: { start: 2000, monthly: 300, raisePct: 5, years: 8, lowRate: -5, baseRate: 25, highRate: 60, inflation: 4, goal: 100000 } },
    ],
    fields: [
      { name: 'start', label: 'Starting amount', defaultValue: 1000, min: 0, group: 'Your plan' },
      { name: 'monthly', label: 'Amount added each month', defaultValue: 200, min: 0 },
      { name: 'raisePct', label: 'Yearly increase in monthly amount (%)', defaultValue: 0, min: 0, range: [0, 15] },
      { name: 'years', label: 'Years', defaultValue: 10, min: 1, max: 40, step: 1, range: [1, 40] },
      { name: 'lowRate', label: 'Low case return (% a year)', defaultValue: 3, group: 'Return scenarios', range: [-10, 30] },
      { name: 'baseRate', label: 'Base case return (% a year)', defaultValue: 8, range: [-10, 50] },
      { name: 'highRate', label: 'High case return (% a year)', defaultValue: 14, range: [-10, 100] },
      { name: 'inflation', label: 'Inflation (% a year)', defaultValue: 3, min: 0, group: 'Reality check', range: [0, 15] },
      { name: 'goal', label: 'Goal amount (0 for none)', defaultValue: 0, min: 0 },
    ],
  },
  {
    id: 'exchange-fees', name: 'Exchange cost comparison', category: 'Advanced', paid: true, tracker: 'trading-pattern',
    description: 'The real yearly cost of three exchanges for how you trade: maker and taker fees, spread and withdrawal fees.',
    highlights: [
      'Trading fees, spread and withdrawals added up for a full year',
      'Ranks three exchanges for your own trading pattern',
      'Shows the volume where the cheapest exchange changes',
    ],
    presets: [
      { label: 'Active trader', values: { tradesPerMonth: 60, tradeSize: 2000, takerShare: 80, withdrawalsPerMonth: 2, feeMakerA: 0.1, feeTakerA: 0.2, spreadA: 5, withdrawA: 5, feeMakerB: 0.02, feeTakerB: 0.05, spreadB: 8, withdrawB: 15, feeMakerC: 0, feeTakerC: 0.5, spreadC: 20, withdrawC: 0 } },
    ],
    fields: [
      { name: 'tradesPerMonth', label: 'Trades per month', defaultValue: 20, min: 0, group: 'How you trade', range: [0, 300] },
      { name: 'tradeSize', label: 'Average trade size', defaultValue: 1000, min: 0 },
      { name: 'takerShare', label: 'Share of trades that are market orders (%)', defaultValue: 70, min: 0, max: 100, range: [0, 100] },
      { name: 'withdrawalsPerMonth', label: 'Withdrawals per month', defaultValue: 1, min: 0 },
      { name: 'feeMakerA', label: 'A: maker fee (%)', defaultValue: 0.1, min: 0, group: 'Exchange A' },
      { name: 'feeTakerA', label: 'A: taker fee (%)', defaultValue: 0.2, min: 0 },
      { name: 'spreadA', label: 'A: typical spread (basis points)', defaultValue: 5, min: 0 },
      { name: 'withdrawA', label: 'A: withdrawal fee (flat)', defaultValue: 5, min: 0 },
      { name: 'feeMakerB', label: 'B: maker fee (%)', defaultValue: 0.02, min: 0, group: 'Exchange B' },
      { name: 'feeTakerB', label: 'B: taker fee (%)', defaultValue: 0.05, min: 0 },
      { name: 'spreadB', label: 'B: typical spread (basis points)', defaultValue: 8, min: 0 },
      { name: 'withdrawB', label: 'B: withdrawal fee (flat)', defaultValue: 15, min: 0 },
      { name: 'feeMakerC', label: 'C: maker fee (%)', defaultValue: 0, min: 0, group: 'Exchange C' },
      { name: 'feeTakerC', label: 'C: taker fee (%)', defaultValue: 0.5, min: 0 },
      { name: 'spreadC', label: 'C: typical spread (basis points)', defaultValue: 20, min: 0 },
      { name: 'withdrawC', label: 'C: withdrawal fee (flat)', defaultValue: 0, min: 0 },
    ],
  },
  {
    id: 'dca-simulator', name: 'DCA risk simulator', category: 'Advanced', paid: true,
    description: 'Run 2,000 random price paths for a monthly buying plan and see the range of outcomes, not just one average.',
    highlights: [
      'A fan of 10th, 50th and 90th percentile outcomes over time',
      'Your chance of finishing below what you put in',
      'How often buying monthly beats investing it all on day one',
    ],
    presets: [
      { label: 'Bitcoin-like', values: { start: 0, monthly: 300, years: 5, expectedReturn: 40, volatility: 70 } },
      { label: 'Altcoin-like', values: { start: 0, monthly: 300, years: 5, expectedReturn: 40, volatility: 110 } },
      { label: 'Index-like', values: { start: 0, monthly: 300, years: 5, expectedReturn: 8, volatility: 16 } },
    ],
    fields: [
      { name: 'start', label: 'Starting amount', defaultValue: 0, min: 0, group: 'Your plan' },
      { name: 'monthly', label: 'Amount bought each month', defaultValue: 300, min: 0 },
      { name: 'years', label: 'Years', defaultValue: 5, min: 1, max: 20, step: 1, range: [1, 20] },
      { name: 'expectedReturn', label: 'Expected return (% a year)', defaultValue: 30, min: -90, group: 'The asset', range: [-50, 150] },
      { name: 'volatility', label: 'Volatility (% a year)', defaultValue: 70, min: 1, max: 300, help: 'Bitcoin has often been 50 to 80. Smaller coins run higher.', range: [10, 200] },
    ],
  },
];

export const findTool = (id: string): ToolMeta | undefined => TOOLS.find((tool) => tool.id === id);
