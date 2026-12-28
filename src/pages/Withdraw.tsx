import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { FiAlertTriangle, FiArrowRight, FiCheck, FiCopy, FiShield } from 'react-icons/fi';
import { useCrypto } from '../contexts/CryptoContext';
import { usePortfolio } from '../contexts/PortfolioContext';
import { CoinSelect, Ghosts, Modal, PageHead, Tabs, num, reveal, usd, useLocalState } from '../components/ui/kit';
import { STARTING_CASH } from './Trade';

type Mode = 'Deposit' | 'Withdraw';
type Rail = 'Crypto' | 'Bank';

const NETWORKS: Record<string, { name: string; fee: number; eta: string }[]> = {
  bitcoin: [{ name: 'Bitcoin', fee: 0.00012, eta: '~30 min' }, { name: 'Lightning', fee: 0.000001, eta: 'Instant' }],
  ethereum: [{ name: 'Ethereum (ERC-20)', fee: 0.0009, eta: '~5 min' }, { name: 'Arbitrum', fee: 0.00006, eta: '~1 min' }, { name: 'Base', fee: 0.00004, eta: '~1 min' }],
  solana: [{ name: 'Solana', fee: 0.000005, eta: '~30 sec' }],
};
const defaultNets = [{ name: 'Native chain', fee: 0.001, eta: '~10 min' }];

/* Deterministic pseudo-address and QR-like matrix per asset/network */
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const addressFor = (coin: string, net: string) => {
  const r = rng(hash(coin + net));
  const hex = '0123456789abcdef';
  const b58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  if (coin === 'bitcoin') return 'bc1q' + Array.from({ length: 38 }, () => b58[Math.floor(r() * 32)].toLowerCase()).join('');
  if (coin === 'solana') return Array.from({ length: 44 }, () => b58[Math.floor(r() * b58.length)]).join('');
  return '0x' + Array.from({ length: 40 }, () => hex[Math.floor(r() * 16)]).join('');
};

const QR: React.FC<{ value: string }> = ({ value }) => {
  const N = 25;
  const r = rng(hash(value));
  const cells: [number, number][] = [];
  const finder = (x: number, y: number) => x < 7 && y < 7;
  const inFinder = (x: number, y: number) => finder(x, y) || finder(N - 1 - x, y) || finder(x, N - 1 - y);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!inFinder(x, y) && r() > 0.52) cells.push([x, y]);
  const F = ({ x, y }: { x: number; y: number }) => (
    <g transform={`translate(${x} ${y})`}><rect width="7" height="7" rx="1.6" fill="#0d0d10" /><rect x="1" y="1" width="5" height="5" rx="1" fill="#fff" /><rect x="2" y="2" width="3" height="3" rx=".6" fill="#0d0d10" /></g>
  );
  return (
    <svg viewBox={`0 0 ${N} ${N}`} shapeRendering="crispEdges" aria-label="Deposit address QR code" role="img">
      {cells.map(([x, y]) => <rect key={`${x}-${y}`} x={x + 0.08} y={y + 0.08} width=".84" height=".84" rx=".22" fill="#0d0d10" />)}
      <F x={0} y={0} /><F x={N - 7} y={0} /><F x={0} y={N - 7} />
    </svg>
  );
};

const Transfer: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const mode: Mode = params.get('tab') === 'deposit' ? 'Deposit' : 'Withdraw';
  const setMode = (m: Mode) => setParams(m === 'Deposit' ? { tab: 'deposit' } : {});
  const { coins } = useCrypto();
  const { portfolio, addTransaction } = usePortfolio();
  const [cash, setCash] = useLocalState('meridianfi-cash', STARTING_CASH);
  const [rail, setRail] = useState<Rail>('Crypto');
  const [coinId, setCoinId] = useState('bitcoin');
  const [netIdx, setNetIdx] = useState(0);
  const [address, setAddress] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [bank, setBank] = useState({ iban: '', name: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const options = useMemo(() => coins.slice(0, 30).map((c) => {
    const bal = portfolio.find((p) => p.id === c.id)?.amount;
    return { id: c.id, symbol: c.symbol, name: c.name, image: c.image, price: c.current_price, hint: bal ? `${num(bal, 4)} ${c.symbol.toUpperCase()}` : undefined };
  }), [coins, portfolio]);
  const coin = coins.find((c) => c.id === coinId);
  const nets = NETWORKS[coinId] ?? defaultNets;
  const net = nets[Math.min(netIdx, nets.length - 1)];
  const depositAddr = addressFor(coinId, net.name);
  const holding = portfolio.find((p) => p.id === coinId)?.amount ?? 0;
  const amt = parseFloat(amount) || 0;
  const sym = coin?.symbol.toUpperCase() ?? '';
  const available = rail === 'Bank' ? cash : holding;
  const fee = rail === 'Bank' ? 1.5 : net.fee;
  const receive = Math.max(0, amt - fee);

  const copy = async () => {
    try { await navigator.clipboard.writeText(depositAddr); } catch { /* clipboard blocked */ }
    setCopied(true);
    toast.success('Address copied');
    setTimeout(() => setCopied(false), 1600);
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (rail === 'Crypto') {
      const a = address.trim();
      const ok = coinId === 'bitcoin' ? /^(bc1|[13])[a-zA-HJ-NP-Z0-9]{25,62}$/.test(a)
        : coinId === 'solana' ? /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a)
          : /^0x[a-fA-F0-9]{40}$/.test(a);
      if (!ok) e.address = `That doesn't look like a valid ${coin?.name ?? ''} address`;
    } else {
      if (bank.name.trim().length < 2) e.name = 'Enter the account holder name';
      if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(bank.iban.replace(/\s/g, '').toUpperCase())) e.iban = 'Enter a valid IBAN';
    }
    if (amt <= 0) e.amount = 'Enter an amount';
    else if (amt > available) e.amount = `You only have ${rail === 'Bank' ? usd(available) : `${num(available)} ${sym}`}`;
    else if (amt <= fee) e.amount = 'Amount must be larger than the fee';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const send = async () => {
    setBusy(true);
    await new Promise((r) => setTimeout(r, 1000));
    if (rail === 'Bank') setCash((c) => c - amt);
    else addTransaction({ type: 'sell', coinId, amount: amt, price: coin?.current_price ?? 0, total: amt * (coin?.current_price ?? 0), status: 'completed' });
    setBusy(false);
    setReview(false);
    setAmount(''); setAddress(''); setNote('');
    toast.success(rail === 'Bank' ? `${usd(amt - fee)} is on its way to your bank` : `${num(receive)} ${sym} sent on ${net.name}`);
  };

  const field = (key: string, label: string, input: React.ReactNode, hint?: string) => (
    <div className={`ax-field ${errors[key] ? 'has-error' : ''}`}>
      <label>{label}</label>
      {input}
      {errors[key] ? <span className="ax-field__err">{errors[key]}</span> : hint ? <span className="ax-field__hint">{hint}</span> : null}
    </div>
  );

  return (
    <div className="ax-page">
      <PageHead eyebrow="Transfer" title={mode === 'Deposit' ? 'Bring your assets in.' : 'Send it anywhere.'} actions={<Tabs id="mode" items={['Deposit', 'Withdraw'] as const} value={mode} onChange={setMode} />} />

      <div className="ax-split">
        {mode === 'Deposit' ? (
          <motion.section key="dep" className="ax-card" {...reveal(1)}>
            <div className="ax-card__head"><div><h2 className="ax-card__title">Deposit crypto</h2><p className="ax-card__sub">Send only {sym || 'the selected asset'} on the network below</p></div></div>
            <div className="ax-form">
              <div className="ax-form__row">
                <div className="ax-field"><label>Asset</label><CoinSelect label="Asset" options={options} value={coinId} onChange={(id) => { setCoinId(id); setNetIdx(0); }} /></div>
                <div className="ax-field"><label>Network</label>
                  <select value={netIdx} onChange={(e) => setNetIdx(Number(e.target.value))}>{nets.map((n, i) => <option key={n.name} value={i}>{n.name} · {n.eta}</option>)}</select>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'auto minmax(0,1fr)', gap: 24, alignItems: 'center' }} className="ax-dep">
                <div className="ax-qr"><QR value={depositAddr} /></div>
                <div style={{ display: 'grid', gap: 12 }}>
                  <span className="ax-label">Your {sym} deposit address</span>
                  <div className="ax-addr"><span>{depositAddr}</span>
                    <button className="ax-icon-btn" style={{ width: 40, height: 40, flex: 'none' }} onClick={copy} aria-label="Copy address">{copied ? <FiCheck /> : <FiCopy />}</button>
                  </div>
                  <div className="ax-kv">
                    <div><span>Minimum deposit</span><span>{num(net.fee * 10)} {sym}</span></div>
                    <div><span>Expected arrival</span><span>{net.eta}</span></div>
                  </div>
                </div>
              </div>
              <div className="ax-note"><FiAlertTriangle /><span>Sending any other asset, or using a different network, can result in permanent loss. This is a demo address, so don't send real funds to it.</span></div>
            </div>
          </motion.section>
        ) : (
          <motion.section key="wd" className="ax-card" {...reveal(1)}>
            <div className="ax-card__head">
              <div><h2 className="ax-card__title">Withdraw</h2><p className="ax-card__sub">To an external wallet or your bank</p></div>
              <Tabs id="rail" items={['Crypto', 'Bank'] as const} value={rail} onChange={(r) => { setRail(r); setErrors({}); }} />
            </div>
            <form className="ax-form" onSubmit={(e) => { e.preventDefault(); if (validate()) setReview(true); }} noValidate>
              {rail === 'Crypto' ? (
                <>
                  <div className="ax-form__row">
                    <div className="ax-field"><label>Asset</label><CoinSelect label="Asset" options={options} value={coinId} onChange={(id) => { setCoinId(id); setNetIdx(0); setErrors({}); }} /></div>
                    <div className="ax-field"><label>Network</label>
                      <select value={netIdx} onChange={(e) => setNetIdx(Number(e.target.value))}>{nets.map((n, i) => <option key={n.name} value={i}>{n.name} · fee {n.fee} {sym}</option>)}</select>
                    </div>
                  </div>
                  {field('address', 'Recipient address', <input value={address} onChange={(e) => { setAddress(e.target.value); setErrors((x) => ({ ...x, address: '' })); }} placeholder={coinId === 'bitcoin' ? 'bc1q…' : coinId === 'solana' ? 'Solana address' : '0x…'} spellCheck={false} autoComplete="off" />)}
                </>
              ) : (
                <div className="ax-form__row">
                  {field('name', 'Account holder', <input value={bank.name} onChange={(e) => setBank((b) => ({ ...b, name: e.target.value }))} placeholder="Jordan Taylor" autoComplete="name" />)}
                  {field('iban', 'IBAN', <input value={bank.iban} onChange={(e) => setBank((b) => ({ ...b, iban: e.target.value }))} placeholder="GB29 NWBK 6016 1331 9268 19" autoComplete="off" />)}
                </div>
              )}
              {field('amount', 'Amount',
                <div className="ax-affix">
                  <input inputMode="decimal" value={amount} onChange={(e) => { setAmount(e.target.value.replace(/[^0-9.]/g, '')); setErrors((x) => ({ ...x, amount: '' })); }} placeholder="0.00" />
                  <div className="ax-affix__end"><span>{rail === 'Bank' ? 'USD' : sym}</span><button type="button" onClick={() => setAmount(String(+available.toFixed(rail === 'Bank' ? 2 : 8)))}>Max</button></div>
                </div>,
                `Available: ${rail === 'Bank' ? usd(available) : `${num(available)} ${sym}`}`)}
              {field('note', 'Note (optional)', <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="What's this for?" maxLength={140} />)}
              <button type="submit" className="ax-btn ax-btn--dark ax-btn--block" style={{ height: 54 }}>Review withdrawal <FiArrowRight className="ax-arrow" /></button>
            </form>
          </motion.section>
        )}

        <div className="ax-stack">
          <motion.section className="ax-card ax-card--dark" {...reveal(2)}>
            <Ghosts boxes={[{ right: 18, top: 18, width: 56, height: 56 }, { right: 82, top: 46, width: 28, height: 28 }]} />
            <h2 className="ax-card__title" style={{ position: 'relative' }}>Summary</h2>
            <div className="ax-kv" style={{ marginTop: 16 }}>
              {mode === 'Deposit' ? (
                <>
                  <div><span>Asset</span><span>{coin?.name ?? '—'}</span></div>
                  <div><span>Network</span><span>{net.name}</span></div>
                  <div><span>Deposit fee</span><span>Free</span></div>
                  <div><span>Current price</span><span>{coin ? usd(coin.current_price) : '—'}</span></div>
                </>
              ) : (
                <>
                  <div><span>Method</span><span>{rail === 'Bank' ? 'Bank transfer (SEPA)' : net.name}</span></div>
                  <div><span>Amount</span><span>{rail === 'Bank' ? usd(amt) : `${num(amt)} ${sym}`}</span></div>
                  <div><span>Fee</span><span>{rail === 'Bank' ? usd(fee) : `${fee} ${sym}`}</span></div>
                  <div><span>They receive</span><span style={{ color: '#fff', fontSize: 18 }}>{rail === 'Bank' ? usd(receive) : `${num(receive)} ${sym}`}</span></div>
                  <div><span>Arrives</span><span>{rail === 'Bank' ? '1 business day' : net.eta}</span></div>
                </>
              )}
            </div>
          </motion.section>
          <motion.section className="ax-card" {...reveal(3)}>
            <div className="ax-rows">
              <div className="ax-row"><div className="ax-row__ic"><FiShield /></div><div className="ax-row__txt"><b>Address allow-list</b><small>New withdrawal addresses are held for 24 hours before first use.</small></div></div>
              <div className="ax-row"><div className="ax-row__ic"><FiCheck /></div><div className="ax-row__txt"><b>Daily limit</b><small>{usd(250000)} remaining today · verified account</small></div></div>
            </div>
          </motion.section>
        </div>
      </div>

      <Modal open={review} onClose={() => !busy && setReview(false)} title="Confirm withdrawal">
        <div className="ax-kv" style={{ marginBottom: 20 }}>
          <div><span>To</span><span style={{ maxWidth: 220, wordBreak: 'break-all' }}>{rail === 'Bank' ? `${bank.name} · ${bank.iban}` : address}</span></div>
          <div><span>Network</span><span>{rail === 'Bank' ? 'SEPA' : net.name}</span></div>
          <div><span>Amount</span><span>{rail === 'Bank' ? usd(amt) : `${num(amt)} ${sym}`}</span></div>
          <div><span>Fee</span><span>{rail === 'Bank' ? usd(fee) : `${fee} ${sym}`}</span></div>
          <div><span>Recipient gets</span><span style={{ fontSize: 18 }}>{rail === 'Bank' ? usd(receive) : `${num(receive)} ${sym}`}</span></div>
          {note && <div><span>Note</span><span>{note}</span></div>}
        </div>
        <button className="ax-btn ax-btn--dark ax-btn--block" style={{ height: 54 }} onClick={send} disabled={busy}>{busy ? 'Sending…' : 'Confirm and send'}</button>
      </Modal>
    </div>
  );
};

export default Transfer;
