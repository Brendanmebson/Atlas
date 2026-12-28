import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import {
  FiArrowDown, FiArrowDownLeft, FiArrowUp, FiArrowUpRight, FiEye, FiEyeOff, FiRepeat, FiSearch,
} from 'react-icons/fi';
import { usePortfolio } from '../contexts/PortfolioContext';
import { useCrypto } from '../contexts/CryptoContext';
import { EmptyState, Ghosts, MASK, PageHead, Skel, compact, num, pct, reveal, usd, useLocalState } from '../components/ui/kit';
import { ChainMapIcon, LedgerRingIcon, SignalIcon } from './Landing/FeatureIcons';

const COLORS = ['#0d0d10', '#2348e8', '#6c63f6', '#f4c53d', '#9ca3af', '#16a34a', '#dc2626'];
type SortKey = 'value' | 'pnlPercentage' | 'change_24h' | 'name';

const Portfolio: React.FC = () => {
  const navigate = useNavigate();
  const { portfolio, totalValue, totalPnL, totalChange, transactions } = usePortfolio();
  const { loading } = useCrypto();
  const [hidden, setHidden] = useLocalState('meridianfi-hide-balances-v2', false);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'value', dir: -1 });

  const ready = totalValue > 0;
  const invested = totalValue - totalPnL;
  const sorted = useMemo(() => [...portfolio].sort((a, b) => b.value - a.value), [portfolio]);
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...portfolio]
      .filter((a) => !q || a.name.toLowerCase().includes(q) || a.symbol.toLowerCase().includes(q))
      .sort((a, b) => {
        const k = sort.key;
        if (k === 'name') return a.name.localeCompare(b.name) * sort.dir;
        return ((a[k] as number) - (b[k] as number)) * sort.dir;
      });
  }, [portfolio, query, sort]);
  const maxAbsPnl = Math.max(1, ...portfolio.map((a) => Math.abs(a.pnlPercentage || 0)));

  const th = (key: SortKey, label: string) => (
    <button className="ax-th-btn" onClick={() => setSort((s) => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : -1 }))} aria-label={`Sort by ${label}`}>
      {label}{sort.key === key && (sort.dir === -1 ? <FiArrowDown size={12} /> : <FiArrowUp size={12} />)}
    </button>
  );
  const hide = (s: string) => (hidden ? MASK : s);

  return (
    <div className="ax-page">
      <PageHead
        eyebrow="Wallet"
        title="Everything you hold."
        actions={<>
          <button className="ax-btn ax-btn--light" onClick={() => setHidden((h) => !h)}>{hidden ? <FiEyeOff /> : <FiEye />}{hidden ? 'Show' : 'Hide'} balances</button>
          <button className="ax-btn ax-btn--light" onClick={() => navigate('/withdraw?tab=deposit')}><FiArrowDownLeft /> Deposit</button>
          <button className="ax-btn ax-btn--dark" onClick={() => navigate('/withdraw')}><FiArrowUpRight /> Send</button>
        </>}
      />

      <div className="ax-three">
        <motion.div className="ax-card ax-card--dark" {...reveal(1)}>
          <Ghosts boxes={[{ right: 20, bottom: 20, width: 64, height: 64 }, { right: 92, bottom: 20, width: 32, height: 32 }]} />
          <div className="ax-stat__label" style={{ color: '#a1a1aa' }}>Total value</div>
          <div className="ax-balance__num ax-num" style={{ fontSize: 48, margin: '12px 0' }}>{ready ? hide(usd(totalValue)) : <Skel w={200} h={48} />}</div>
          <span className="ax-chip">{pct(totalChange)} today</span>
        </motion.div>
        <motion.div className="ax-card" {...reveal(2)}>
          <div className="ax-stat__top" style={{ display: 'flex', justifyContent: 'space-between' }}>
            <LedgerRingIcon width={34} height={34} />
            {ready && <span className={`ax-chip ${totalPnL >= 0 ? 'ax-chip--up' : 'ax-chip--down'}`}>{pct((totalPnL / invested) * 100)}</span>}
          </div>
          <div className="ax-stat__label" style={{ marginTop: 18 }}>Unrealised P&L</div>
          <div className="ax-stat__num ax-num" style={{ fontSize: 34, marginTop: 6 }}>{ready ? hide(`${totalPnL >= 0 ? '+' : ''}${usd(totalPnL)}`) : <Skel w={160} h={34} />}</div>
        </motion.div>
        <motion.div className="ax-card" {...reveal(3)}>
          <ChainMapIcon width={34} height={34} />
          <div className="ax-stat__label" style={{ marginTop: 18 }}>Cost basis</div>
          <div className="ax-stat__num ax-num" style={{ fontSize: 34, marginTop: 6 }}>{ready ? hide(usd(invested)) : <Skel w={160} h={34} />}</div>
          <div className="ax-stat__label" style={{ marginTop: 8 }}>{portfolio.length} assets · {transactions.length} trades this session</div>
        </motion.div>
      </div>

      <div className="ax-two">
        <motion.section className="ax-card" {...reveal(4)}>
          <div className="ax-card__head"><div><h2 className="ax-card__title">Allocation</h2><p className="ax-card__sub">Share of your total value</p></div></div>
          {ready ? (
            <div className="ax-donut">
              <div className="ax-donut__chart">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={sorted} dataKey="value" nameKey="name" innerRadius={72} outerRadius={104} paddingAngle={3} cornerRadius={8} stroke="none" isAnimationActive={false}>
                      {sorted.map((a, i) => <Cell key={a.id} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip content={({ active, payload }) => active && payload?.length ? (
                      <div className="ax-tip"><span>{payload[0].name}</span><b>{hide(usd(payload[0].value as number))}</b></div>
                    ) : null} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="ax-donut__center"><div><b>{portfolio.length}</b><span>assets</span></div></div>
              </div>
              <div className="ax-alloc-list">
                {sorted.map((a, i) => {
                  const share = (a.value / totalValue) * 100;
                  return (
                    <div key={a.id} className="ax-alloc-row">
                      <i style={{ background: COLORS[i % COLORS.length] }} />
                      <span>{a.name}</span>
                      <b style={{ fontWeight: 500 }} className="ax-num">{share.toFixed(1)}%</b>
                      <div className="ax-bar"><motion.span initial={{ width: 0 }} animate={{ width: `${share}%` }} transition={{ duration: 0.8 }} style={{ background: COLORS[i % COLORS.length] }} /></div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : <Skel h={220} />}
        </motion.section>

        <motion.section className="ax-card" {...reveal(5)}>
          <div className="ax-card__head"><div><h2 className="ax-card__title">Performance</h2><p className="ax-card__sub">Return on each position since purchase</p></div><SignalIcon width={30} height={30} /></div>
          {ready ? (
            <div className="ax-perf">
              {[...portfolio].sort((a, b) => b.pnlPercentage - a.pnlPercentage).map((a) => {
                const w = (Math.abs(a.pnlPercentage) / maxAbsPnl) * 50;
                const up = a.pnlPercentage >= 0;
                return (
                  <div key={a.id} className="ax-perf__row">
                    <div className="ax-asset"><img src={a.image} alt="" style={{ width: 26, height: 26 }} />{a.symbol.toUpperCase()}</div>
                    <div className="ax-perf__track">
                      <motion.div className="ax-perf__fill" initial={{ width: 0 }} animate={{ width: `${w}%` }} transition={{ duration: 0.8 }}
                        style={{ background: up ? 'var(--ink)' : 'var(--red)', left: up ? '50%' : undefined, right: up ? undefined : '50%' }} />
                    </div>
                    <span className={`ax-num ${up ? 'ax-up' : 'ax-down'}`} style={{ textAlign: 'right' }}>{pct(a.pnlPercentage)}</span>
                  </div>
                );
              })}
              <div className="ax-kv" style={{ marginTop: 8 }}>
                <div><span>Best position</span><span>{[...portfolio].sort((a, b) => b.pnlPercentage - a.pnlPercentage)[0]?.name}</span></div>
                <div><span>Today's move</span><span className={totalChange >= 0 ? 'ax-up' : 'ax-down'}>{hide(`${usd((totalValue * totalChange) / 100)}`)}</span></div>
              </div>
            </div>
          ) : <Skel h={220} />}
        </motion.section>
      </div>

      <motion.section className="ax-card" {...reveal(6)}>
        <div className="ax-card__head">
          <div><h2 className="ax-card__title">Assets</h2><p className="ax-card__sub">Click a column to sort</p></div>
          <div className="ax-toolbar">
            <div className="ax-affix" style={{ display: 'flex', alignItems: 'center' }}>
              <FiSearch style={{ position: 'absolute', left: 16, color: 'var(--muted)' }} />
              <input className="ax-input" style={{ paddingLeft: 40 }} placeholder="Filter assets" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Filter assets" />
            </div>
          </div>
        </div>
        {rows.length || loading ? (
          <div className="ax-table-wrap">
            <table className="ax-table">
              <thead>
                <tr>
                  <th>{th('name', 'Asset')}</th><th>Price</th><th>{th('change_24h', '24h')}</th><th>{th('value', 'Holdings')}</th>
                  <th>Avg. cost</th><th>{th('pnlPercentage', 'P&L')}</th><th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.id}>
                    <td><div className="ax-asset"><img src={a.image} alt="" /><div>{a.name}<small>{a.symbol}</small></div></div></td>
                    <td>{a.currentPrice ? usd(a.currentPrice) : <Skel w={70} />}</td>
                    <td className={a.change_24h >= 0 ? 'ax-up' : 'ax-down'}>{pct(a.change_24h)}</td>
                    <td>{hide(usd(a.value))}<small style={{ display: 'block', color: 'var(--muted)', fontSize: 12 }}>{hide(`${num(a.amount)} ${a.symbol.toUpperCase()}`)}</small></td>
                    <td>{usd(a.avgBuyPrice)}</td>
                    <td className={a.pnl >= 0 ? 'ax-up' : 'ax-down'}>{hide(`${a.pnl >= 0 ? '+' : ''}${compact(a.pnl)}`)}<small style={{ display: 'block', fontSize: 12 }}>{pct(a.pnlPercentage)}</small></td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button className="ax-pill-btn" onClick={() => navigate(`/trade?coin=${a.id}`)}>Trade</button>{' '}
                      <button className="ax-pill-btn" onClick={() => navigate(`/exchange?from=${a.id}`)} aria-label={`Swap ${a.name}`}><FiRepeat /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={<ChainMapIcon />} title="No matching assets" body={query ? `Nothing in your wallet matches "${query}".` : 'Buy your first asset to see it here.'}
            action={<button className="ax-btn ax-btn--dark" onClick={() => (query ? setQuery('') : navigate('/trade'))}>{query ? 'Clear filter' : 'Start trading'}</button>} />
        )}
      </motion.section>
    </div>
  );
};

export default Portfolio;
