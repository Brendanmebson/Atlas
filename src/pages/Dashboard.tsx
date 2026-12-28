import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  FiArrowDownLeft, FiArrowRight, FiArrowUpRight, FiEye, FiEyeOff, FiPlus, FiRepeat,
} from 'react-icons/fi';
import { useCrypto, CryptoCoin } from '../contexts/CryptoContext';
import { usePortfolio } from '../contexts/PortfolioContext';
import { cryptoService } from '../services/cryptoService';
import { ChainMapIcon, LedgerRingIcon, SignalIcon, YieldIcon } from './Landing/FeatureIcons';
import { Ghosts, MASK, Skel, Tabs, compact, num, pct, reveal, usd, useLocalState } from '../components/ui/kit';
import { STARTING_CASH } from './Trade';

/* ───────────── Helpers ───────────── */

const ALLOC_COLORS = ['#0d0d10', '#2348e8', '#6c63f6', '#f4c53d', '#9ca3af', '#16a34a'];
const WATCH_IDS = ['bitcoin', 'ethereum', 'solana', 'binancecoin'];
const RANGES = [
  { key: '24H', days: 1 },
  { key: '7D', days: 7 },
  { key: '30D', days: 30 },
  { key: '1Y', days: 365 },
] as const;
type RangeKey = (typeof RANGES)[number]['key'];

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
};

/* ───────────── Portfolio history ───────────── */

type Point = { t: number; v: number };

const usePortfolioHistory = (range: RangeKey, holdings: { id: string; amount: number }[], fallbackTotal: number) => {
  const [cache, setCache] = useState<Partial<Record<RangeKey, Point[]>>>({});
  const [loading, setLoading] = useState(false);
  const key = holdings.map((h) => `${h.id}:${h.amount}`).join('|');

  useEffect(() => {
    if (!holdings.length || cache[range]) return;
    let cancelled = false;
    const days = RANGES.find((r) => r.key === range)!.days;
    setLoading(true);
    Promise.all(holdings.map((h) => cryptoService.getHistoricalData(h.id, days).then((d: { prices: [number, number][] }) => d.prices)))
      .then((series) => {
        const len = Math.min(...series.map((s) => s.length));
        const pts: Point[] = Array.from({ length: len }, (_, i) => ({
          t: series[0][i][0],
          v: series.reduce((sum, s, j) => sum + s[i][1] * holdings[j].amount, 0),
        }));
        if (!cancelled) setCache((c) => ({ ...c, [range]: pts }));
      })
      .catch(() => {
        // CoinGecko rate-limits aggressively; draw a smooth approximation instead of an empty card.
        const n = 48;
        const now = Date.now();
        const step = (days * 864e5) / n;
        const base = fallbackTotal || 50000;
        const pts = Array.from({ length: n }, (_, i) => ({
          t: now - (n - i) * step,
          v: base * (0.94 + 0.06 * (i / n) + 0.025 * Math.sin(i / 3.2) + 0.012 * Math.sin(i * 1.7)),
        }));
        if (!cancelled) setCache((c) => ({ ...c, [range]: pts }));
      })
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range, key]);

  return { points: cache[range] ?? [], loading: loading && !cache[range] };
};

/* ───────────── Sections ───────────── */

const BalanceCard: React.FC<{ hidden: boolean; onToggle: () => void }> = ({ hidden, onToggle }) => {
  const { portfolio, totalValue, totalPnL, totalChange } = usePortfolio();
  const [range, setRange] = useState<RangeKey>('7D');
  const holdings = useMemo(() => portfolio.map((p) => ({ id: p.id, amount: p.amount })), [portfolio]);
  const { points, loading } = usePortfolioHistory(range, holdings, totalValue);

  const first = points[0]?.v ?? 0;
  const last = points[points.length - 1]?.v ?? 0;
  const rangeChange = first ? ((last - first) / first) * 100 : totalChange;
  const days = RANGES.find((r) => r.key === range)!.days;
  const fmtTick = (t: number) =>
    days <= 1
      ? new Date(t).toLocaleTimeString([], { hour: 'numeric' })
      : new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric' });

  const sorted = [...portfolio].sort((a, b) => b.value - a.value);

  return (
    <section className="ax-card">
      <Ghosts boxes={[{ right: 24, top: 90, width: 90, height: 90 }, { right: 124, top: 140, width: 48, height: 48 }]} />
      <div className="ax-balance">
        <div>
          <div className="ax-balance__label">
            Total balance
            <button onClick={onToggle} aria-label={hidden ? 'Show balances' : 'Hide balances'}>{hidden ? <FiEyeOff /> : <FiEye />}</button>
          </div>
          <div className="ax-balance__num ax-num">
            {totalValue ? (hidden ? MASK : usd(totalValue)) : <Skel w={280} h={64} />}
          </div>
          <div className="ax-balance__meta">
            <span className={`ax-chip ${rangeChange >= 0 ? 'ax-chip--up' : 'ax-chip--down'}`}>
              {rangeChange >= 0 ? <FiArrowUpRight /> : <FiArrowDownLeft />}{pct(rangeChange)}
            </span>
            <span>past {range.toLowerCase()}</span>
            <span>·</span>
            <span>All-time P&L <b className={totalPnL >= 0 ? 'ax-up' : 'ax-down'} style={{ fontWeight: 500 }}>{hidden ? MASK : `${totalPnL >= 0 ? '+' : ''}${usd(totalPnL)}`}</b></span>
          </div>
        </div>
        <Tabs id="range" items={RANGES.map((r) => r.key)} value={range} onChange={setRange} />
      </div>

      <div className="ax-chart">
        {loading || !points.length ? (
          <div style={{ padding: '0 8px', height: '100%' }}><Skel h={260} /></div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={points} margin={{ top: 10, right: 8, left: 8, bottom: 0 }}>
              <defs>
                <linearGradient id="ax-bal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2348e8" stopOpacity={0.18} />
                  <stop offset="100%" stopColor="#2348e8" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="t" tickFormatter={fmtTick} axisLine={false} tickLine={false} minTickGap={48} tick={{ fill: '#6c6c76', fontSize: 12 }} dy={8} />
              <YAxis hide domain={['dataMin', 'dataMax']} />
              <Tooltip
                cursor={{ stroke: '#0d0d10', strokeDasharray: '4 4', strokeWidth: 1 }}
                content={({ active, payload }) =>
                  active && payload?.length ? (
                    <div className="ax-tip">
                      <span>{new Date(payload[0].payload.t).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>
                      <b className="ax-num">{hidden ? MASK : usd(payload[0].value as number)}</b>
                    </div>
                  ) : null
                }
              />
              <Area type="monotone" dataKey="v" stroke="#2348e8" strokeWidth={2.5} fill="url(#ax-bal)" activeDot={{ r: 5, fill: '#2348e8', stroke: '#fff', strokeWidth: 2 }} animationDuration={900} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {totalValue > 0 && (
        <>
          <div className="ax-alloc" aria-label="Allocation">
            {sorted.map((a, i) => (
              <motion.span key={a.id} initial={{ width: 0 }} animate={{ width: `${(a.value / totalValue) * 100}%` }} transition={{ duration: 0.8, delay: 0.1 * i }} style={{ background: ALLOC_COLORS[i % ALLOC_COLORS.length] }} />
            ))}
          </div>
          <div className="ax-legend">
            {sorted.map((a, i) => (
              <span key={a.id}><i style={{ background: ALLOC_COLORS[i % ALLOC_COLORS.length] }} />{a.name} <b>{((a.value / totalValue) * 100).toFixed(1)}%</b></span>
            ))}
          </div>
        </>
      )}
    </section>
  );
};

const StatTiles: React.FC<{ hidden: boolean }> = ({ hidden }) => {
  const { portfolio, totalPnL, totalValue, totalChange } = usePortfolio();
  const best = [...portfolio].sort((a, b) => b.change_24h - a.change_24h)[0];
  const dayDelta = (totalValue * totalChange) / 100;

  const tiles = [
    { label: '24h change', value: hidden ? MASK : `${dayDelta >= 0 ? '+' : ''}${usd(dayDelta)}`, sub: pct(totalChange), up: totalChange >= 0, icon: <SignalIcon />, cls: '' },
    { label: 'All-time P&L', value: hidden ? MASK : `${totalPnL >= 0 ? '+' : ''}${compact(totalPnL)}`, sub: totalValue ? pct((totalPnL / (totalValue - totalPnL)) * 100) : '—', up: totalPnL >= 0, icon: <LedgerRingIcon />, cls: '' },
    { label: 'Assets held', value: String(portfolio.length), sub: 'across 3 networks', icon: <ChainMapIcon />, cls: 'ax-card--dark' },
    { label: 'Top performer', value: best && totalValue ? best.symbol.toUpperCase() : '—', sub: best && totalValue ? `${pct(best.change_24h)} today` : 'Waiting for prices', icon: <YieldIcon />, cls: 'ax-card--accent' },
  ];

  const ready = totalValue > 0;

  return (
    <div className="ax-stats">
      {tiles.map((t, i) => (i < 2 && !ready) ? (
        <div key={t.label} className="ax-card ax-stat">
          <div className="ax-stat__top">{t.icon}</div>
          <div><div className="ax-stat__label">{t.label}</div><div style={{ marginTop: 10 }}><Skel w={120} h={28} /></div></div>
        </div>
      ) : (
        <motion.div key={t.label} className={`ax-card ax-stat ${t.cls}`} {...reveal(i)}>
          <div className="ax-stat__top">
            {t.icon}
            {t.up !== undefined && (
              <span className={`ax-chip ${t.up ? 'ax-chip--up' : 'ax-chip--down'}`} style={{ fontSize: 12 }}>{t.sub}</span>
            )}
          </div>
          <div>
            <div className="ax-stat__label">{t.label}</div>
            <div className="ax-stat__num ax-num">{t.value}</div>
            {t.up === undefined && <div className="ax-stat__label" style={{ marginTop: 8 }}>{t.sub}</div>}
          </div>
        </motion.div>
      ))}
    </div>
  );
};

const Watchlist: React.FC<{ coins: CryptoCoin[]; loading: boolean }> = ({ coins, loading }) => {
  const navigate = useNavigate();
  const list = WATCH_IDS.map((id) => coins.find((c) => c.id === id)).filter(Boolean) as CryptoCoin[];

  return (
    <section className="ax-card">
      <div className="ax-card__head">
        <div>
          <h2 className="ax-card__title">Watchlist</h2>
          <p className="ax-card__sub">Live prices with today's trading range</p>
        </div>
        <button className="ax-link" onClick={() => navigate('/trade')}>All markets <FiArrowRight /></button>
      </div>
      <div className="ax-watch">
        {loading && !list.length
          ? Array.from({ length: 4 }).map((_, i) => <div key={i} className="ax-coin"><Skel h={34} /><Skel h={22} w="60%" /><Skel h={30} /></div>)
          : list.map((c) => {
            const span = c.high_24h - c.low_24h;
            const pos = span > 0 ? Math.min(100, Math.max(0, ((c.current_price - c.low_24h) / span) * 100)) : 50;
            return (
              <button key={c.id} className="ax-coin" onClick={() => navigate(`/trade?coin=${c.id}`)}>
                <div className="ax-coin__head">
                  <img src={c.image} alt="" />
                  <div><b>{c.name}</b><small>{c.symbol}</small></div>
                </div>
                <div>
                  <div className="ax-coin__price ax-num">{usd(c.current_price)}</div>
                  <div className={c.price_change_percentage_24h >= 0 ? 'ax-up' : 'ax-down'} style={{ fontSize: 14, marginTop: 2 }}>{pct(c.price_change_percentage_24h)}</div>
                </div>
                <div className="ax-range">
                  <div className="ax-range__bar"><span className="ax-range__dot" style={{ left: `${pos}%` }} /></div>
                  <div className="ax-range__lbl ax-num"><span>L {usd(c.low_24h, 0)}</span><span>H {usd(c.high_24h, 0)}</span></div>
                </div>
              </button>
            );
          })}
      </div>
    </section>
  );
};

const Holdings: React.FC<{ hidden: boolean }> = ({ hidden }) => {
  const navigate = useNavigate();
  const { portfolio, totalValue } = usePortfolio();
  const rows = [...portfolio].sort((a, b) => b.value - a.value);

  return (
    <section className="ax-card">
      <div className="ax-card__head">
        <div>
          <h2 className="ax-card__title">Holdings</h2>
          <p className="ax-card__sub">{portfolio.length} assets · updated live</p>
        </div>
        <button className="ax-link" onClick={() => navigate('/portfolio')}>Open wallet <FiArrowRight /></button>
      </div>
      <div className="ax-table-wrap">
        <table className="ax-table">
          <thead>
            <tr><th>Asset</th><th>Price</th><th>Holdings</th><th>Allocation</th><th>P&L</th><th aria-label="Actions" /></tr>
          </thead>
          <tbody>
            {rows.map((a) => {
              const share = totalValue ? (a.value / totalValue) * 100 : 0;
              return (
                <tr key={a.id}>
                  <td><div className="ax-asset"><img src={a.image} alt="" /><div>{a.name}<small>{a.symbol}</small></div></div></td>
                  <td>{a.currentPrice ? usd(a.currentPrice) : <Skel w={70} />}</td>
                  <td>
                    {hidden ? MASK : a.value ? usd(a.value) : <Skel w={80} />}
                    <small style={{ display: 'block', color: 'var(--muted)', fontSize: 12 }}>{hidden ? MASK : `${a.amount.toLocaleString()} ${a.symbol.toUpperCase()}`}</small>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div className="ax-bar"><span style={{ width: `${share}%` }} /></div>
                      <span style={{ color: 'var(--muted)', fontSize: 13 }}>{share.toFixed(1)}%</span>
                    </div>
                  </td>
                  <td className={a.pnl >= 0 ? 'ax-up' : 'ax-down'}>{hidden ? MASK : pct(a.pnlPercentage)}</td>
                  <td style={{ textAlign: 'right' }}><button className="ax-pill-btn" onClick={() => navigate(`/trade?coin=${a.id}`)}>Trade <FiArrowUpRight /></button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};

const ConvertCard: React.FC<{ coins: CryptoCoin[] }> = ({ coins }) => {
  const { addTransaction, portfolio } = usePortfolio();
  const [cash, setCash] = useLocalState('meridianfi-cash', STARTING_CASH);
  const options = useMemo(() => [{ id: 'usd', symbol: 'USD', price: 1 }, ...coins.slice(0, 20).map((c) => ({ id: c.id, symbol: c.symbol.toUpperCase(), price: c.current_price }))], [coins]);
  const [from, setFrom] = useState('usd');
  const [to, setTo] = useState('ethereum');
  const [amount, setAmount] = useState('1000');
  const [busy, setBusy] = useState(false);

  const fromOpt = options.find((o) => o.id === from);
  const toOpt = options.find((o) => o.id === to);
  const amt = parseFloat(amount) || 0;
  const out = fromOpt && toOpt && toOpt.price ? (amt * fromOpt.price) / toOpt.price : 0;
  const rate = fromOpt && toOpt && toOpt.price ? fromOpt.price / toOpt.price : 0;

  const swap = () => { setFrom(to); setTo(from); };

  const submit = async () => {
    if (!fromOpt || !toOpt) return;
    if (amt <= 0) { toast.error('Enter an amount to convert'); return; }
    if (from === to) { toast.error('Pick two different assets'); return; }
    const balance = from === 'usd' ? cash : portfolio.find((p) => p.id === from)?.amount ?? 0;
    if (amt > balance) { toast.error(`Not enough ${fromOpt.symbol}. Available: ${from === 'usd' ? usd(balance) : num(balance)}`); return; }
    setBusy(true);
    await new Promise((r) => setTimeout(r, 700));
    if (from === 'usd') setCash((c) => c - amt);
    else addTransaction({ type: 'sell', coinId: from, amount: amt, price: fromOpt.price, total: amt * fromOpt.price, status: 'completed' });
    if (to === 'usd') setCash((c) => c + out);
    else addTransaction({ type: 'buy', coinId: to, amount: out, price: toOpt.price, total: amt * fromOpt.price, status: 'completed' });
    setBusy(false);
    toast.success(`Converted ${amt.toLocaleString()} ${fromOpt.symbol} → ${out.toLocaleString(undefined, { maximumFractionDigits: 6 })} ${toOpt.symbol}`);
  };

  return (
    <section className="ax-card ax-card--dark">
      <Ghosts boxes={[{ right: 18, top: 18, width: 56, height: 56 }, { right: 82, top: 46, width: 30, height: 30 }]} />
      <div className="ax-card__head" style={{ position: 'relative' }}>
        <div>
          <h2 className="ax-card__title">Convert</h2>
          <p className="ax-card__sub">Zero-fee swaps at live rates</p>
        </div>
      </div>
      <div className="ax-conv">
        <div className="ax-conv__box">
          <div>
            <label htmlFor="cv-amt">You pay</label>
            <input id="cv-amt" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))} />
          </div>
          <select aria-label="From asset" value={from} onChange={(e) => setFrom(e.target.value)}>
            {options.map((o) => <option key={o.id} value={o.id}>{o.symbol}</option>)}
          </select>
        </div>
        <button className="ax-conv__swap" onClick={swap} aria-label="Swap assets"><FiRepeat /></button>
        <div className="ax-conv__box">
          <div>
            <label>You receive</label>
            <input readOnly value={out ? out.toLocaleString(undefined, { maximumFractionDigits: 6 }) : '0'} aria-label="You receive" />
          </div>
          <select aria-label="To asset" value={to} onChange={(e) => setTo(e.target.value)}>
            {options.map((o) => <option key={o.id} value={o.id}>{o.symbol}</option>)}
          </select>
        </div>
      </div>
      <div className="ax-conv__rate ax-num">
        <span>1 {fromOpt?.symbol} = {rate ? rate.toLocaleString(undefined, { maximumFractionDigits: 6 }) : '—'} {toOpt?.symbol}</span>
        <span>Fee $0.00</span>
      </div>
      <button className="ax-btn ax-btn--white ax-btn--block" onClick={submit} disabled={busy || !coins.length}>
        {busy ? 'Converting…' : <>Convert <FiArrowRight className="ax-arrow" /></>}
      </button>
    </section>
  );
};

const Movers: React.FC<{ coins: CryptoCoin[] }> = ({ coins }) => {
  const navigate = useNavigate();
  const [tab, setTab] = useState<'Gainers' | 'Losers'>('Gainers');
  const list = useMemo(() => {
    const sorted = [...coins].filter((c) => Number.isFinite(c.price_change_percentage_24h))
      .sort((a, b) => b.price_change_percentage_24h - a.price_change_percentage_24h);
    return (tab === 'Gainers' ? sorted : sorted.reverse()).slice(0, 5);
  }, [coins, tab]);

  return (
    <section className="ax-card">
      <div className="ax-card__head">
        <h2 className="ax-card__title">Movers</h2>
        <Tabs id="movers" items={['Gainers', 'Losers'] as const} value={tab} onChange={setTab} />
      </div>
      <div className="ax-movers">
        <AnimatePresence mode="popLayout" initial={false}>
          {list.length ? list.map((c) => (
            <motion.button layout key={`${tab}-${c.id}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="ax-mover" onClick={() => navigate(`/trade?coin=${c.id}`)}>
              <img src={c.image} alt="" />
              <div>{c.name}<small>{c.symbol}</small></div>
              <div className="ax-mover__right">
                {usd(c.current_price)}
                <small className={c.price_change_percentage_24h >= 0 ? 'ax-up' : 'ax-down'}>{pct(c.price_change_percentage_24h)}</small>
              </div>
            </motion.button>
          )) : Array.from({ length: 5 }).map((_, i) => <div key={i} style={{ padding: '10px 12px' }}><Skel h={32} /></div>)}
        </AnimatePresence>
      </div>
    </section>
  );
};

const SEED_ACTIVITY = [
  { kind: 'in', title: 'Received BTC', sub: 'From Ledger · 2h ago', amount: '+0.0420 BTC' },
  { kind: 'swap', title: 'Swapped USDT → ETH', sub: 'Meridianfi Convert · Yesterday', amount: '+0.612 ETH' },
  { kind: 'out', title: 'Sent SOL', sub: 'To Phantom · 3 days ago', amount: '−12.5 SOL' },
  { kind: 'yield', title: 'Staking reward', sub: 'ETH vault · 4 days ago', amount: '+0.0041 ETH' },
];

const Activity: React.FC = () => {
  const navigate = useNavigate();
  const { transactions } = usePortfolio();
  const { coins } = useCrypto();
  const live = transactions.slice(0, 3).map((t) => {
    const sym = coins.find((c) => c.id === t.coinId)?.symbol.toUpperCase() ?? t.coinId;
    return { kind: t.type === 'sell' ? 'out' : t.type === 'swap' ? 'swap' : 'in', title: `${t.type === 'buy' ? 'Bought' : t.type === 'sell' ? 'Sold' : 'Swapped to'} ${sym}`, sub: 'Just now', amount: `+${t.amount.toLocaleString(undefined, { maximumFractionDigits: 5 })} ${sym}` };
  });
  const items = [...live, ...SEED_ACTIVITY].slice(0, 5);
  const icon = (k: string) => (k === 'in' ? <FiArrowDownLeft /> : k === 'out' ? <FiArrowUpRight /> : k === 'swap' ? <FiRepeat /> : <FiPlus />);

  return (
    <section className="ax-card">
      <div className="ax-card__head">
        <h2 className="ax-card__title">Recent activity</h2>
        <button className="ax-link" onClick={() => navigate('/notifications')}>View all <FiArrowRight /></button>
      </div>
      <div className="ax-acts">
        <AnimatePresence initial={false}>
          {items.map((a, i) => (
            <motion.div key={`${a.title}-${a.amount}-${i}`} layout initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="ax-act">
              <div className="ax-act__ic">{icon(a.kind)}</div>
              <div><b>{a.title}</b><small>{a.sub}</small></div>
              <div className={`ax-act__right ${a.amount.startsWith('−') ? '' : 'ax-up'}`}>{a.amount}</div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </section>
  );
};

const PromoCard: React.FC = () => {
  const navigate = useNavigate();
  return (
    <section className="ax-card ax-card--dark ax-promo">
      <img src="https://images.unsplash.com/photo-1639762681485-074b7f938ba0?auto=format&fit=crop&w=800&q=80" alt="" loading="lazy" />
      <div className="ax-promo__body">
        <h3>Earn up to 7.2% APY</h3>
        <p>Put idle assets to work in vetted staking vaults. Withdraw any time.</p>
        <button className="ax-btn ax-btn--white" onClick={() => navigate('/portfolio')}>Start earning <FiArrowRight className="ax-arrow" /></button>
      </div>
    </section>
  );
};

/* ───────────── Page ───────────── */

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { coins, loading, error } = useCrypto();
  const [hidden, setHidden] = useLocalState('meridianfi-hide-balances-v2', false);
  const toggleHidden = () => setHidden((h) => !h);

  useEffect(() => {
    if (error && !coins.length) toast.error('Live prices are unavailable right now. Retrying shortly.', { id: 'prices' });
  }, [error, coins.length]);

  return (
    <div className="ax-dash">
      <motion.div className="ax-hello" {...reveal(0)}>
        <div>
          <p className="ax-hello__eyebrow">{greeting()}, Jordan</p>
          <h1>Your wealth, mapped.</h1>
        </div>
        <div className="ax-hello__cta">
          <button className="ax-btn ax-btn--light" onClick={() => navigate('/withdraw')}><FiArrowDownLeft /> Deposit</button>
          <button className="ax-btn ax-btn--dark" onClick={() => navigate('/trade')}>Trade <FiArrowRight className="ax-arrow" /></button>
        </div>
      </motion.div>

      <div className="ax-grid">
        <div className="ax-col">
          <motion.div {...reveal(1)}><BalanceCard hidden={hidden} onToggle={toggleHidden} /></motion.div>
          <StatTiles hidden={hidden} />
          <motion.div {...reveal(3)}><Watchlist coins={coins} loading={loading} /></motion.div>
          <motion.div {...reveal(4)}><Holdings hidden={hidden} /></motion.div>
        </div>
        <div className="ax-col ax-side-col">
          <motion.div {...reveal(2)}><ConvertCard coins={coins} /></motion.div>
          <motion.div {...reveal(3)}><Movers coins={coins} /></motion.div>
          <motion.div {...reveal(4)}><Activity /></motion.div>
          <motion.div {...reveal(5)}><PromoCard /></motion.div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
