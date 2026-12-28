import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { FiBell, FiCheck, FiShield, FiTrash2, FiX, FiZap } from 'react-icons/fi';
import { useCrypto } from '../contexts/CryptoContext';
import { CoinSelect, EmptyState, Ghosts, PageHead, Tabs, reveal, usd, useLocalState } from '../components/ui/kit';
import { ChainMapIcon, SignalIcon } from './Landing/FeatureIcons';

type Kind = 'security' | 'price' | 'account' | 'product';
type Note = { id: string; kind: Kind; title: string; body: string; at: number; read: boolean };
type Alert = { id: string; coinId: string; dir: 'above' | 'below'; target: number; fired?: boolean };

const H = 36e5;
export const NOTIFICATION_SEED: Note[] = [
  { id: 'n1', kind: 'security', title: 'New sign-in detected', body: 'A new sign-in from Chrome on macOS in New York, USA. If this wasn’t you, secure your account now.', at: Date.now() - 0.3 * H, read: false },
  { id: 'n2', kind: 'price', title: 'SOL hit your target', body: 'Solana (SOL) crossed your alert price. Open Trade to act on it.', at: Date.now() - 2 * H, read: false },
  { id: 'n3', kind: 'account', title: 'Transfer complete', body: 'Your transfer of 0.52 BTC to an external wallet was confirmed on-chain.', at: Date.now() - 20 * H, read: false },
  { id: 'n4', kind: 'account', title: 'Identity verified', body: 'Your verification was approved. Higher withdrawal limits are now active.', at: Date.now() - 52 * H, read: true },
  { id: 'n5', kind: 'product', title: 'Pro trading terminal', body: 'Limit orders, a live order book and market trades are now available in Trade.', at: Date.now() - 96 * H, read: true },
];

const FILTERS = ['All', 'Unread', 'Security', 'Price', 'Account'] as const;
type Filter = (typeof FILTERS)[number];

const ago = (t: number) => {
  const m = Math.round((Date.now() - t) / 6e4);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
};

const icon = (k: Kind) => (k === 'security' ? <FiShield /> : k === 'price' ? <SignalIcon /> : k === 'account' ? <ChainMapIcon /> : <FiZap />);

const Notifications: React.FC = () => {
  const { coins } = useCrypto();
  const [notes, setNotes] = useLocalState<Note[]>('meridianfi-notifications', NOTIFICATION_SEED);
  const [alerts, setAlerts] = useLocalState<Alert[]>('meridianfi-price-alerts', []);
  const [filter, setFilter] = useState<Filter>('All');
  const [alertCoin, setAlertCoin] = useState('bitcoin');
  const [target, setTarget] = useState('');

  const unread = notes.filter((n) => !n.read).length;
  const list = useMemo(() => notes
    .filter((n) => filter === 'All' || (filter === 'Unread' ? !n.read : n.kind === filter.toLowerCase()))
    .sort((a, b) => b.at - a.at), [notes, filter]);

  // Fire alerts when live prices cross the target
  useEffect(() => {
    if (!coins.length) return;
    const fired: Alert[] = [];
    alerts.forEach((a) => {
      const c = coins.find((x) => x.id === a.coinId);
      if (!c || a.fired) return;
      if ((a.dir === 'above' && c.current_price >= a.target) || (a.dir === 'below' && c.current_price <= a.target)) fired.push(a);
    });
    if (!fired.length) return;
    setAlerts((all) => all.map((a) => (fired.some((f) => f.id === a.id) ? { ...a, fired: true } : a)));
    setNotes((all) => [
      ...fired.map((a) => {
        const c = coins.find((x) => x.id === a.coinId)!;
        return { id: `alert-${a.id}`, kind: 'price' as Kind, title: `${c.symbol.toUpperCase()} is ${a.dir} ${usd(a.target)}`, body: `${c.name} is trading at ${usd(c.current_price)}.`, at: Date.now(), read: false };
      }),
      ...all,
    ]);
    fired.forEach((a) => toast(`Price alert: ${coins.find((x) => x.id === a.coinId)?.symbol.toUpperCase()} ${a.dir} ${usd(a.target)}`, { icon: <FiBell /> }));
  }, [coins, alerts, setAlerts, setNotes]);

  const options = useMemo(() => coins.slice(0, 30).map((c) => ({ id: c.id, symbol: c.symbol, name: c.name, image: c.image, price: c.current_price })), [coins]);
  const alertPrice = coins.find((c) => c.id === alertCoin)?.current_price ?? 0;

  const addAlert = (e: React.FormEvent) => {
    e.preventDefault();
    const t = parseFloat(target);
    if (!t || t <= 0) return toast.error('Enter a target price');
    if (!alertPrice) return toast.error('Prices are still loading');
    setAlerts((a) => [{ id: String(Date.now()), coinId: alertCoin, dir: t >= alertPrice ? 'above' : 'below', target: t }, ...a]);
    setTarget('');
    toast.success('Alert created');
  };

  return (
    <div className="ax-page">
      <PageHead
        eyebrow={unread ? `${unread} unread` : 'All caught up'}
        title="What's new."
        actions={<>
          <button className="ax-btn ax-btn--light" disabled={!unread} onClick={() => { setNotes((n) => n.map((x) => ({ ...x, read: true }))); toast.success('All marked as read'); }}><FiCheck /> Mark all read</button>
          <button className="ax-btn ax-btn--light" disabled={!notes.length} onClick={() => setNotes([])}><FiTrash2 /> Clear</button>
        </>}
      />

      <div className="ax-split">
        <motion.section className="ax-card" {...reveal(1)}>
          <div className="ax-card__head"><Tabs id="nfilter" items={FILTERS} value={filter} onChange={setFilter} /></div>
          {list.length ? (
            <div className="ax-notes">
              <AnimatePresence initial={false}>
                {list.map((n) => (
                  <motion.div layout key={n.id} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 24 }} transition={{ duration: 0.25 }}>
                    <div role="button" tabIndex={0} className={`ax-notif ${n.read ? '' : 'is-unread'}`}
                      onClick={() => setNotes((all) => all.map((x) => (x.id === n.id ? { ...x, read: !x.read } : x)))}
                      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setNotes((all) => all.map((x) => (x.id === n.id ? { ...x, read: !x.read } : x))))}
                      aria-label={`${n.title}, ${n.read ? 'read' : 'unread'}. Toggle read state.`}>
                      <div className="ax-notif__ic" style={{ color: n.kind === 'security' ? 'var(--red)' : 'var(--ink)' }}>{icon(n.kind)}</div>
                      <div className="ax-notif__body"><b>{n.title}</b><p>{n.body}</p></div>
                      <div className="ax-notif__meta">
                        <span>{ago(n.at)}</span>
                        <button className="ax-notif__del" aria-label="Delete notification" onClick={(e) => { e.stopPropagation(); setNotes((all) => all.filter((x) => x.id !== n.id)); }}><FiTrash2 /></button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <EmptyState icon={<FiBell />} title="Nothing here" body={filter === 'All' ? 'You’re all caught up. New alerts will show up here.' : `No ${filter.toLowerCase()} notifications.`}
              action={notes.length === 0 ? <button className="ax-btn ax-btn--light" onClick={() => setNotes(NOTIFICATION_SEED)}>Restore samples</button> : undefined} />
          )}
        </motion.section>

        <div className="ax-stack">
          <motion.section className="ax-card ax-card--dark" {...reveal(2)}>
            <Ghosts boxes={[{ right: 18, top: 18, width: 56, height: 56 }, { right: 82, top: 46, width: 28, height: 28 }]} />
            <div className="ax-card__head" style={{ position: 'relative' }}><div><h2 className="ax-card__title">Price alerts</h2><p className="ax-card__sub">We’ll notify you when a price crosses your target</p></div></div>
            <form className="ax-form" onSubmit={addAlert}>
              <CoinSelect dark label="Alert asset" options={options} value={alertCoin} onChange={setAlertCoin} />
              <div className="ax-dark-field">
                <label htmlFor="al-t">Target price · now {usd(alertPrice)}</label>
                <div className="ax-dark-input"><input id="al-t" inputMode="decimal" placeholder="0.00" value={target} onChange={(e) => setTarget(e.target.value.replace(/[^0-9.]/g, ''))} /><span>USD</span></div>
              </div>
              <button className="ax-btn ax-btn--white ax-btn--block" type="submit">Create alert</button>
            </form>
            <div style={{ marginTop: 18 }}>
              {alerts.map((a) => {
                const c = coins.find((x) => x.id === a.coinId);
                return (
                  <div key={a.id} className="ax-alert-row">
                    {c && <img src={c.image} alt="" />}
                    <div>{c?.symbol.toUpperCase() ?? a.coinId} {a.dir} {usd(a.target)}<small>{a.fired ? 'Triggered' : 'Watching'}</small></div>
                    <button onClick={() => setAlerts((all) => all.filter((x) => x.id !== a.id))} aria-label="Remove alert"><FiX /></button>
                  </div>
                );
              })}
            </div>
          </motion.section>
        </div>
      </div>
    </div>
  );
};

export default Notifications;
