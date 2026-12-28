import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { FiArrowDownLeft, FiArrowUpRight, FiX } from 'react-icons/fi';
import { useCrypto } from '../contexts/CryptoContext';
import { usePortfolio } from '../contexts/PortfolioContext';
import { cryptoService } from '../services/cryptoService';
import { CoinSelect, EmptyState, Ghosts, PageHead, Skel, Tabs, compact, num, pct, reveal, usd, useLocalState } from '../components/ui/kit';
import { SmartRouteIcon } from './Landing/FeatureIcons';

const RANGES = [
  { key: '1D', days: 1 },
  { key: '7D', days: 7 },
  { key: '30D', days: 30 },
  { key: '90D', days: 90 },
] as const;
type RangeKey = (typeof RANGES)[number]['key'];
type Side = 'buy' | 'sell';
type OrderType = 'Market' | 'Limit';
type OpenOrder = { id: string; coinId: string; symbol: string; side: Side; amount: number; price: number; created: number };
type Tick = { id: number; price: number; size: number; side: Side; time: string };

export const STARTING_CASH = 25000;

const usePriceHistory = (coinId: string, range: RangeKey, fallbackPrice: number) => {
  const [data, setData] = useState<Record<string, { t: number; p: number }[]>>({});
  const key = `${coinId}-${range}`;
  useEffect(() => {
    if (data[key] || !coinId) return;
    let cancelled = false;
    const days = RANGES.find((r) => r.key === range)!.days;
    cryptoService.getHistoricalData(coinId, days)
      .then((d: { prices: [number, number][] }) => !cancelled && setData((s) => ({ ...s, [key]: d.prices.map(([t, p]) => ({ t, p })) })))
      .catch(() => {
        if (cancelled || !fallbackPrice) return;
        const n = 60; const now = Date.now(); const step = (days * 864e5) / n;
        setData((s) => ({ ...s, [key]: Array.from({ length: n }, (_, i) => ({ t: now - (n - i) * step, p: fallbackPrice * (0.95 + 0.05 * (i / n) + 0.02 * Math.sin(i / 3) + 0.01 * Math.sin(i * 1.9)) })) }));
      });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, fallbackPrice > 0]);
  return data[key] ?? [];
};

const Trade: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const { coins } = useCrypto();
  const { portfolio, addTransaction } = usePortfolio();
  const [cash, setCash] = useLocalState('meridianfi-cash', STARTING_CASH);
  const [orders, setOrders] = useLocalState<OpenOrder[]>('meridianfi-open-orders', []);
  const coinId = params.get('coin') || 'bitcoin';
  const coin = coins.find((c) => c.id === coinId) ?? coins[0];
  const [range, setRange] = useState<RangeKey>('7D');
  const [side, setSide] = useState<Side>('buy');
  const [type, setType] = useState<OrderType>('Market');
  const [amount, setAmount] = useState('');
  const [limit, setLimit] = useState('');
  const [busy, setBusy] = useState(false);
  const [ticks, setTicks] = useState<Tick[]>([]);
  const [live, setLive] = useState(0);

  const price = live || coin?.current_price || 0;
  const history = usePriceHistory(coin?.id ?? '', range, coin?.current_price ?? 0);
  const holding = portfolio.find((p) => p.id === coin?.id)?.amount ?? 0;
  const amt = parseFloat(amount) || 0;
  const execPrice = type === 'Limit' ? parseFloat(limit) || 0 : price;
  const total = amt * execPrice;

  useEffect(() => { setLive(0); setTicks([]); setLimit(''); setAmount(''); }, [coin?.id]);

  // Simulated tape around the real price
  useEffect(() => {
    if (!coin) return;
    const base = coin.current_price;
    let last = base;
    const make = (): Tick => {
      last = last * (1 + (Math.random() - 0.5) * 0.0012);
      return { id: Date.now() + Math.random(), price: last, size: +(Math.random() * (5000 / base) + 0.0005).toFixed(5), side: Math.random() > 0.5 ? 'buy' : 'sell', time: new Date().toLocaleTimeString([], { hour12: false }) };
    };
    setTicks(Array.from({ length: 8 }, make).reverse());
    const t = window.setInterval(() => {
      const tick = make();
      setLive(tick.price);
      setTicks((prev) => [tick, ...prev].slice(0, 8));
    }, 2200);
    return () => window.clearInterval(t);
  }, [coin?.id, coin?.current_price]);

  const book = useMemo(() => {
    if (!price) return { asks: [], bids: [] };
    const lvl = (dir: 1 | -1) => Array.from({ length: 5 }, (_, i) => ({ price: price * (1 + dir * (i + 1) * 0.0007), size: ((Math.sin(price + i * 7) + 1.4) * 1200) / price }));
    return { asks: lvl(1).reverse(), bids: lvl(-1) };
  }, [price]);

  const options = useMemo(() => coins.slice(0, 40).map((c) => ({ id: c.id, symbol: c.symbol, name: c.name, image: c.image, price: c.current_price })), [coins]);

  const quick = (f: number) => {
    if (!execPrice) return;
    const v = side === 'buy' ? (cash * f) / execPrice : holding * f;
    setAmount(v ? String(+v.toFixed(6)) : '');
  };

  const submit = async () => {
    if (!coin) return;
    if (amt <= 0) return toast.error('Enter an amount');
    if (type === 'Limit' && execPrice <= 0) return toast.error('Enter a limit price');
    if (side === 'buy' && total > cash) return toast.error(`Not enough cash. Available: ${usd(cash)}`);
    if (side === 'sell' && amt > holding) return toast.error(`You hold ${num(holding)} ${coin.symbol.toUpperCase()}`);
    setBusy(true);
    await new Promise((r) => setTimeout(r, 600));
    if (type === 'Limit') {
      setOrders((o) => [{ id: String(Date.now()), coinId: coin.id, symbol: coin.symbol.toUpperCase(), side, amount: amt, price: execPrice, created: Date.now() }, ...o]);
      if (side === 'buy') setCash((c) => c - total);
      toast.success(`Limit ${side} placed: ${num(amt)} ${coin.symbol.toUpperCase()} @ ${usd(execPrice)}`);
    } else {
      addTransaction({ type: side, coinId: coin.id, amount: amt, price: execPrice, total, status: 'completed' });
      setCash((c) => c + (side === 'buy' ? -total : total));
      toast.success(`${side === 'buy' ? 'Bought' : 'Sold'} ${num(amt)} ${coin.symbol.toUpperCase()} for ${usd(total)}`);
    }
    setAmount('');
    setBusy(false);
  };

  const cancel = (o: OpenOrder) => {
    setOrders((list) => list.filter((x) => x.id !== o.id));
    if (o.side === 'buy') setCash((c) => c + o.amount * o.price);
    toast('Order cancelled');
  };

  const first = history[0]?.p ?? 0;
  const last = history[history.length - 1]?.p ?? 0;
  const up = last >= first;
  const days = RANGES.find((r) => r.key === range)!.days;
  const stroke = up ? '#16a34a' : '#dc2626';

  return (
    <div className="ax-page">
      <PageHead
        eyebrow="Trade"
        title="Move with the market."
        actions={coin && <CoinSelect label="Choose asset" options={options} value={coin.id} onChange={(id) => setParams({ coin: id })} />}
      />

      <div className="ax-split">
        <div className="ax-stack">
          <motion.section className="ax-card" {...reveal(1)}>
            <Ghosts boxes={[{ right: 24, top: 96, width: 80, height: 80 }, { right: 112, top: 140, width: 40, height: 40 }]} />
            <div className="ax-card__head" style={{ position: 'relative', zIndex: 1 }}>
              <div>
                <div className="ax-pair">
                  {coin ? <img src={coin.image} alt="" style={{ width: 44, height: 44, borderRadius: '50%' }} /> : <Skel w={44} h={44} />}
                  <div>
                    <div style={{ fontSize: 18, fontWeight: 500 }}>{coin?.name ?? '—'} <span style={{ color: 'var(--muted)', fontSize: 14 }}>{coin?.symbol.toUpperCase()}/USD</span></div>
                    {coin && <span className={`ax-chip ${coin.price_change_percentage_24h >= 0 ? 'ax-chip--up' : 'ax-chip--down'}`} style={{ marginTop: 6 }}>{pct(coin.price_change_percentage_24h)} 24h</span>}
                  </div>
                </div>
                <div className="ax-pair__price ax-num" style={{ marginTop: 18 }}>
                  {price ? usd(price) : <Skel w={240} h={52} />}
                </div>
              </div>
              <Tabs id="trade-range" items={RANGES.map((r) => r.key)} value={range} onChange={setRange} />
            </div>

            <div className="ax-chart" style={{ height: 320 }}>
              {history.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={history} margin={{ top: 10, right: 8, left: 8, bottom: 0 }}>
                    <defs>
                      <linearGradient id="ax-trade" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={stroke} stopOpacity={0.16} />
                        <stop offset="100%" stopColor={stroke} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="t" axisLine={false} tickLine={false} minTickGap={56} dy={8} tick={{ fill: '#6c6c76', fontSize: 12 }}
                      tickFormatter={(t) => (days <= 1 ? new Date(t).toLocaleTimeString([], { hour: 'numeric' }) : new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric' }))} />
                    <YAxis hide domain={['dataMin', 'dataMax']} />
                    <Tooltip cursor={{ stroke: '#0d0d10', strokeDasharray: '4 4' }} content={({ active, payload }) => active && payload?.length ? (
                      <div className="ax-tip"><span>{new Date(payload[0].payload.t).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span><b>{usd(payload[0].value as number)}</b></div>
                    ) : null} />
                    <Area type="monotone" dataKey="p" stroke={stroke} strokeWidth={2.5} fill="url(#ax-trade)" activeDot={{ r: 5, fill: stroke, stroke: '#fff', strokeWidth: 2 }} isAnimationActive={false} />
                  </AreaChart>
                </ResponsiveContainer>
              ) : <div style={{ padding: '0 8px' }}><Skel h={300} /></div>}
            </div>

            <div className="ax-statgrid" style={{ marginTop: 28 }}>
              <div><span>24h high</span><b>{coin ? usd(coin.high_24h) : '—'}</b></div>
              <div><span>24h low</span><b>{coin ? usd(coin.low_24h) : '—'}</b></div>
              <div><span>24h volume</span><b>{coin ? compact(coin.total_volume) : '—'}</b></div>
              <div><span>Market cap</span><b>{coin ? compact(coin.market_cap) : '—'}</b></div>
            </div>
          </motion.section>

          <div className="ax-two">
            <motion.section className="ax-card" {...reveal(3)}>
              <div className="ax-card__head"><h2 className="ax-card__title">Order book</h2><span className="ax-card__sub" style={{ margin: 0 }}>Spread 0.14%</span></div>
              <div className="ax-book">
                <div className="ax-book__row ax-book__head"><span>Price</span><span>Size</span><span>Total</span></div>
                {book.asks.map((l, i) => <div key={`a${i}`} className="ax-book__row"><span className="ax-down">{usd(l.price)}</span><span>{num(l.size, 4)}</span><span>{compact(l.size * l.price)}</span></div>)}
                <div className="ax-book__row" style={{ padding: '12px 0', fontSize: 17, fontWeight: 500 }}><span>{price ? usd(price) : '—'}</span><span /><span /></div>
                {book.bids.map((l, i) => <div key={`b${i}`} className="ax-book__row"><span className="ax-up">{usd(l.price)}</span><span>{num(l.size, 4)}</span><span>{compact(l.size * l.price)}</span></div>)}
              </div>
            </motion.section>
            <motion.section className="ax-card" {...reveal(4)}>
              <div className="ax-card__head"><h2 className="ax-card__title">Market trades</h2><span className="ax-card__sub" style={{ margin: 0 }}>Simulated feed</span></div>
              <div className="ax-book">
                <div className="ax-book__row ax-book__head"><span>Price</span><span>Size</span><span>Time</span></div>
                <AnimatePresence initial={false}>
                  {ticks.map((t) => (
                    <motion.div layout key={t.id} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="ax-book__row ax-flash">
                      <span className={t.side === 'buy' ? 'ax-up' : 'ax-down'}>{usd(t.price)}</span><span>{num(t.size, 5)}</span><span>{t.time}</span>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </motion.section>
          </div>
        </div>

        <div className="ax-stack">
          <motion.section className="ax-card ax-card--dark" {...reveal(2)}>
            <div className="ax-side-tabs" role="tablist">
              {(['buy', 'sell'] as Side[]).map((s) => (
                <button key={s} role="tab" aria-selected={side === s} className={side === s ? 'is-active' : ''} onClick={() => setSide(s)}>
                  {side === s && <motion.span layoutId="side-bg" className="ax-side-tabs__bg" style={{ background: s === 'buy' ? 'var(--accent)' : 'var(--red)' }} transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
                  <span>{s === 'buy' ? 'Buy' : 'Sell'}</span>
                </button>
              ))}
            </div>
            <div className="ax-seg" style={{ marginBottom: 18 }}>
              {(['Market', 'Limit'] as OrderType[]).map((t) => (
                <button key={t} className={type === t ? 'is-active' : ''} style={type === t ? { background: '#fff', color: 'var(--ink)', borderColor: '#fff' } : { background: 'none', borderColor: '#26262c', color: '#a1a1aa' }} onClick={() => setType(t)}>{t}</button>
              ))}
            </div>
            <div className="ax-form">
              <div className="ax-dark-field">
                <label htmlFor="t-price">Price</label>
                <div className="ax-dark-input">
                  <input id="t-price" inputMode="decimal" disabled={type === 'Market'} value={type === 'Market' ? (price ? price.toFixed(2) : '') : limit}
                    placeholder={price ? price.toFixed(2) : '0.00'} onChange={(e) => setLimit(e.target.value.replace(/[^0-9.]/g, ''))} />
                  <span>{type === 'Market' ? 'Market' : 'USD'}</span>
                </div>
              </div>
              <div className="ax-dark-field">
                <label htmlFor="t-amt">Amount</label>
                <div className="ax-dark-input">
                  <input id="t-amt" inputMode="decimal" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))} />
                  <span>{coin?.symbol.toUpperCase()}</span>
                </div>
              </div>
              <div className="ax-quick">{[0.25, 0.5, 0.75, 1].map((f) => <button key={f} onClick={() => quick(f)}>{f === 1 ? 'Max' : `${f * 100}%`}</button>)}</div>
              <div className="ax-kv">
                <div><span>Available</span><span>{side === 'buy' ? usd(cash) : `${num(holding)} ${coin?.symbol.toUpperCase() ?? ''}`}</span></div>
                <div><span>Fee (0.10%)</span><span>{usd(total * 0.001)}</span></div>
                <div><span>Total</span><span style={{ fontSize: 20, color: '#fff' }}>{usd(total)}</span></div>
              </div>
              <button className="ax-btn ax-btn--block" style={{ height: 54, background: side === 'buy' ? 'var(--accent)' : 'var(--red)', color: '#fff' }} disabled={busy || !coin} onClick={submit}>
                {busy ? 'Placing…' : <>{side === 'buy' ? <FiArrowDownLeft /> : <FiArrowUpRight />}{side === 'buy' ? 'Buy' : 'Sell'} {coin?.symbol.toUpperCase()}</>}
              </button>
            </div>
          </motion.section>

          <motion.section className="ax-card" {...reveal(3)}>
            <div className="ax-card__head"><h2 className="ax-card__title">Open orders</h2><span className="ax-card__sub" style={{ margin: 0 }}>{orders.length}</span></div>
            {orders.length ? (
              <div className="ax-acts">
                <AnimatePresence initial={false}>
                  {orders.map((o) => (
                    <motion.div layout key={o.id} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 20 }} className="ax-act">
                      <div className="ax-act__ic" style={{ color: o.side === 'buy' ? 'var(--accent)' : 'var(--red)' }}>{o.side === 'buy' ? <FiArrowDownLeft /> : <FiArrowUpRight />}</div>
                      <div><b>{o.side === 'buy' ? 'Buy' : 'Sell'} {num(o.amount)} {o.symbol}</b><small>Limit @ {usd(o.price)}</small></div>
                      <button className="ax-pill-btn" style={{ marginLeft: 'auto' }} onClick={() => cancel(o)} aria-label="Cancel order"><FiX /> Cancel</button>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            ) : (
              <EmptyState icon={<SmartRouteIcon />} title="No open orders" body="Limit orders you place will wait here until you cancel them." />
            )}
          </motion.section>
        </div>
      </div>
    </div>
  );
};

export default Trade;
