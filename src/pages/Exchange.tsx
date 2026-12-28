import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { FiArrowRight, FiArrowUpRight, FiRepeat, FiSearch } from 'react-icons/fi';
import { useCrypto } from '../contexts/CryptoContext';
import { usePortfolio } from '../contexts/PortfolioContext';
import { CoinOption, CoinSelect, Ghosts, Modal, PageHead, Skel, num, pct, reveal, usd, useLocalState } from '../components/ui/kit';
import { SmartRouteIcon } from './Landing/FeatureIcons';
import { STARTING_CASH } from './Trade';

const USD: CoinOption = { id: 'usd', symbol: 'usd', name: 'US Dollar' };
const SLIPPAGE = [0.1, 0.5, 1] as const;

const Exchange: React.FC = () => {
  const [params] = useSearchParams();
  const { coins } = useCrypto();
  const { portfolio, addTransaction } = usePortfolio();
  const [cash, setCash] = useLocalState('meridianfi-cash', STARTING_CASH);
  const [from, setFrom] = useState(params.get('from') || 'usd');
  const [to, setTo] = useState(params.get('from') && params.get('from') !== 'ethereum' ? 'ethereum' : 'bitcoin');
  const [amount, setAmount] = useState('');
  const [slip, setSlip] = useState<number>(0.5);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState('');

  const priceOf = (id: string) => (id === 'usd' ? 1 : coins.find((c) => c.id === id)?.current_price ?? 0);
  const balanceOf = (id: string) => (id === 'usd' ? cash : portfolio.find((p) => p.id === id)?.amount ?? 0);

  const options: CoinOption[] = useMemo(() => [
    { ...USD, hint: usd(cash) },
    ...coins.slice(0, 40).map((c) => {
      const bal = portfolio.find((p) => p.id === c.id)?.amount;
      return { id: c.id, symbol: c.symbol, name: c.name, image: c.image, price: c.current_price, hint: bal ? `${num(bal, 4)} ${c.symbol.toUpperCase()}` : undefined };
    }),
  ], [coins, portfolio, cash]);

  const amt = parseFloat(amount) || 0;
  const pFrom = priceOf(from);
  const pTo = priceOf(to);
  const rate = pTo ? pFrom / pTo : 0;
  const fee = amt * pFrom * 0.0025;
  const out = pTo ? (amt * pFrom - fee) / pTo : 0;
  const minOut = out * (1 - slip / 100);
  const impact = Math.min(2.5, (amt * pFrom) / 2_000_000);
  const sym = (id: string) => (options.find((o) => o.id === id)?.symbol ?? '').toUpperCase();
  const insufficient = amt > balanceOf(from);

  const flip = () => { setFrom(to); setTo(from); setAmount(out ? String(+out.toFixed(6)) : ''); };

  const review = () => {
    if (from === to) return toast.error('Choose two different assets');
    if (amt <= 0) return toast.error('Enter an amount to swap');
    if (insufficient) return toast.error(`Insufficient ${sym(from)} balance`);
    setConfirm(true);
  };

  const execute = async () => {
    setBusy(true);
    await new Promise((r) => setTimeout(r, 900));
    if (from === 'usd') setCash((c) => c - amt);
    else addTransaction({ type: 'sell', coinId: from, amount: amt, price: pFrom, total: amt * pFrom, status: 'completed' });
    if (to === 'usd') setCash((c) => c + out);
    else addTransaction({ type: 'buy', coinId: to, amount: out, price: pTo, total: out * pTo, status: 'completed' });
    setBusy(false);
    setConfirm(false);
    setAmount('');
    toast.success(`Swapped ${num(amt)} ${sym(from)} for ${num(out)} ${sym(to)}`);
  };

  const markets = useMemo(() => {
    const s = q.trim().toLowerCase();
    return coins.filter((c) => !s || c.name.toLowerCase().includes(s) || c.symbol.toLowerCase().includes(s)).slice(0, 12);
  }, [coins, q]);

  return (
    <div className="ax-page">
      <PageHead eyebrow="Exchange" title="Swap anything, instantly." />

      <div className="ax-split">
        <motion.section className="ax-card" {...reveal(1)} style={{ padding: 28 }}>
          <Ghosts boxes={[{ right: 22, top: 22, width: 70, height: 70 }, { right: 100, top: 60, width: 36, height: 36 }]} />
          <div className="ax-card__head" style={{ position: 'relative', zIndex: 1 }}>
            <div><h2 className="ax-card__title">Swap</h2><p className="ax-card__sub">Best price routed across 14 venues</p></div>
          </div>

          <div className="ax-swap">
            <div className="ax-swap__box">
              <div className="ax-swap__top"><span>You pay</span><span>Balance {num(balanceOf(from), 6)} {sym(from)}</span></div>
              <div className="ax-swap__main">
                <input inputMode="decimal" placeholder="0" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))} aria-label="Amount to pay" />
                <CoinSelect label="Pay with" options={options} value={from} onChange={setFrom} compactTrigger />
              </div>
              <div className="ax-swap__top">
                <span>{usd(amt * pFrom)}</span>
                <span className="ax-seg" style={{ gap: 6 }}>
                  {[0.5, 1].map((f) => <button key={f} style={{ height: 30, fontSize: 12 }} onClick={() => setAmount(String(+(balanceOf(from) * f).toFixed(6)))}>{f === 1 ? 'Max' : 'Half'}</button>)}
                </span>
              </div>
            </div>
            <button className="ax-swap__flip" onClick={flip} aria-label="Flip assets"><FiRepeat /></button>
            <div className="ax-swap__box">
              <div className="ax-swap__top"><span>You receive</span><span>Balance {num(balanceOf(to), 6)} {sym(to)}</span></div>
              <div className="ax-swap__main">
                <input readOnly value={out ? num(out, 6) : '0'} aria-label="Amount received" />
                <CoinSelect label="Receive" options={options} value={to} onChange={setTo} compactTrigger />
              </div>
              <div className="ax-swap__top"><span>{usd(out * pTo)}</span><span /></div>
            </div>
          </div>

          <div style={{ display: 'grid', gap: 16, marginTop: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <span className="ax-label">Slippage tolerance</span>
              <div className="ax-seg">{SLIPPAGE.map((s) => <button key={s} className={slip === s ? 'is-active' : ''} onClick={() => setSlip(s)}>{s}%</button>)}</div>
            </div>
            <div className="ax-kv">
              <div><span>Rate</span><span>{rate ? `1 ${sym(from)} = ${num(rate, 6)} ${sym(to)}` : '—'}</span></div>
              <div><span>Network & routing fee (0.25%)</span><span>{usd(fee)}</span></div>
              <div><span>Price impact</span><span className={impact > 1 ? 'ax-down' : ''}>{impact.toFixed(2)}%</span></div>
              <div><span>Minimum received</span><span>{num(minOut, 6)} {sym(to)}</span></div>
            </div>
            <div className="ax-route"><SmartRouteIcon /><span>Route: {sym(from)} → Meridianfi Smart Router → {sym(to)}</span></div>
            <button className="ax-btn ax-btn--dark ax-btn--block" style={{ height: 56, fontSize: 16 }} onClick={review} disabled={!coins.length}>
              {insufficient ? `Insufficient ${sym(from)}` : <>Review swap <FiArrowRight className="ax-arrow" /></>}
            </button>
          </div>
        </motion.section>

        <motion.section className="ax-card" {...reveal(2)}>
          <div className="ax-card__head"><h2 className="ax-card__title">Markets</h2></div>
          <div style={{ position: 'relative', marginBottom: 12 }}>
            <FiSearch style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
            <input className="ax-input" style={{ paddingLeft: 42, borderRadius: 999 }} placeholder="Search markets" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search markets" />
          </div>
          <div className="ax-movers">
            {coins.length ? markets.map((c) => (
              <button key={c.id} className="ax-mover" onClick={() => { setTo(c.id); if (from === c.id) setFrom('usd'); toast(`Receiving ${c.symbol.toUpperCase()}`, { icon: <FiArrowUpRight /> }); }}>
                <img src={c.image} alt="" />
                <div>{c.name}<small>{c.symbol}</small></div>
                <div className="ax-mover__right">{usd(c.current_price)}<small className={c.price_change_percentage_24h >= 0 ? 'ax-up' : 'ax-down'}>{pct(c.price_change_percentage_24h)}</small></div>
              </button>
            )) : Array.from({ length: 6 }).map((_, i) => <div key={i} style={{ padding: '10px 12px' }}><Skel h={32} /></div>)}
          </div>
        </motion.section>
      </div>

      <Modal open={confirm} onClose={() => !busy && setConfirm(false)} title="Confirm swap">
        <div className="ax-kv" style={{ marginBottom: 20 }}>
          <div><span>You pay</span><span>{num(amt)} {sym(from)}</span></div>
          <div><span>You receive (est.)</span><span style={{ fontSize: 18 }}>{num(out)} {sym(to)}</span></div>
          <div><span>Minimum received</span><span>{num(minOut)} {sym(to)}</span></div>
          <div><span>Fee</span><span>{usd(fee)}</span></div>
          <div><span>Slippage</span><span>{slip}%</span></div>
        </div>
        <button className="ax-btn ax-btn--dark ax-btn--block" style={{ height: 54 }} onClick={execute} disabled={busy}>{busy ? 'Swapping…' : 'Confirm swap'}</button>
      </Modal>
    </div>
  );
};

export default Exchange;
