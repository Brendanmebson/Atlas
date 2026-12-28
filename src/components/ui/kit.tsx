import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiCheck, FiChevronDown, FiSearch, FiX } from 'react-icons/fi';

/* ───────────── Formatting ───────────── */

export const usd = (n: number, max = 2) =>
  Number.isFinite(n)
    ? n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: Math.abs(n) < 1 && n !== 0 ? 4 : max })
    : '—';
export const compact = (n: number) =>
  Number.isFinite(n) ? `${n < 0 ? '-' : ''}$${Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(Math.abs(n))}` : '—';
export const pct = (n: number) => `${n >= 0 ? '+' : ''}${(Number.isFinite(n) ? n : 0).toFixed(2)}%`;
export const num = (n: number, max = 6) => (Number.isFinite(n) ? n.toLocaleString('en-US', { maximumFractionDigits: max }) : '—');
export const MASK = '••••••';

export const reveal = (i = 0) => ({
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.55, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] },
});

/* ───────────── Persistence ───────────── */

export const useLocalState = <T,>(key: string, initial: T) => {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });
  // Only persist once something has actually set a value; defaults stay in memory so
  // one component's fallback never overwrites another component's richer default.
  const touched = useRef(false);
  const set = useCallback((next: React.SetStateAction<T>) => {
    touched.current = true;
    setValue(next);
  }, []);
  useEffect(() => {
    if (!touched.current) return;
    const raw = JSON.stringify(value);
    try {
      if (localStorage.getItem(key) === raw) return;
      localStorage.setItem(key, raw);
    } catch { /* storage unavailable */ }
    window.dispatchEvent(new CustomEvent('meridianfi-storage', { detail: { key, raw } }));
  }, [key, value]);
  // Keep every component using the same key in sync within the tab.
  useEffect(() => {
    const onSync = (e: Event) => {
      const { key: k, raw } = (e as CustomEvent<{ key: string; raw: string }>).detail;
      if (k !== key) return;
      setValue((cur) => (JSON.stringify(cur) === raw ? cur : (JSON.parse(raw) as T)));
    };
    window.addEventListener('meridianfi-storage', onSync);
    return () => window.removeEventListener('meridianfi-storage', onSync);
  }, [key]);
  return [value, set] as const;
};

/* ───────────── Layout bits ───────────── */

export const PageHead: React.FC<{ eyebrow?: string; title: string; actions?: React.ReactNode }> = ({ eyebrow, title, actions }) => (
  <motion.div className="ax-hello" {...reveal(0)}>
    <div>
      {eyebrow && <p className="ax-hello__eyebrow">{eyebrow}</p>}
      <h1>{title}</h1>
    </div>
    {actions && <div className="ax-hello__cta">{actions}</div>}
  </motion.div>
);

export const Ghosts: React.FC<{ boxes: React.CSSProperties[] }> = ({ boxes }) => (
  <div className="ax-ghosts" aria-hidden="true">
    {boxes.map((b, i) => <div key={i} style={b} />)}
  </div>
);

export const Skel: React.FC<{ w?: number | string; h?: number }> = ({ w = '100%', h = 16 }) => (
  <div className="ax-skel" style={{ width: w, height: h }} />
);

export const Tabs = <T extends string>({ items, value, onChange, id, labels }: {
  items: readonly T[]; value: T; onChange: (v: T) => void; id: string; labels?: Partial<Record<T, React.ReactNode>>;
}) => (
  <div className="ax-tabs" role="tablist">
    {items.map((it) => (
      <button key={it} type="button" role="tab" aria-selected={value === it} className={value === it ? 'is-active' : ''} onClick={() => onChange(it)}>
        {value === it && <motion.span layoutId={`tabs-${id}`} className="ax-tabs__bg" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
        <span>{labels?.[it] ?? it}</span>
      </button>
    ))}
  </div>
);

export const Switch: React.FC<{ checked: boolean; onChange: (v: boolean) => void; label: string }> = ({ checked, onChange, label }) => (
  <button type="button" role="switch" aria-checked={checked} aria-label={label} className={`ax-switch ${checked ? 'is-on' : ''}`} onClick={() => onChange(!checked)}>
    <motion.span layout transition={{ type: 'spring', stiffness: 600, damping: 34 }} />
  </button>
);

export const Modal: React.FC<{ open: boolean; onClose: () => void; title: string; children: React.ReactNode }> = ({ open, onClose, title, children }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="ax-modal" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            className="ax-modal__panel"
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ y: 24, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 12, opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ax-modal__head">
              <h3>{title}</h3>
              <button type="button" className="ax-icon-btn" onClick={onClose} aria-label="Close"><FiX /></button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/* ───────────── Coin select ───────────── */

export type CoinOption = { id: string; symbol: string; name: string; image?: string; price?: number; hint?: string };

export const CoinSelect: React.FC<{
  options: CoinOption[]; value: string; onChange: (id: string) => void; label: string; dark?: boolean; compactTrigger?: boolean;
}> = ({ options, value, onChange, label, dark, compactTrigger }) => {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const selected = options.find((o) => o.id === value);
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? options.filter((o) => o.name.toLowerCase().includes(s) || o.symbol.toLowerCase().includes(s)) : options;
  }, [options, q]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); window.removeEventListener('keydown', onKey); };
  }, [open]);

  return (
    <div className={`ax-csel ${dark ? 'ax-csel--dark' : ''}`} ref={ref}>
      <button type="button" className={`ax-csel__btn ${compactTrigger ? 'is-compact' : ''}`} onClick={() => { setOpen((o) => !o); setQ(''); }} aria-haspopup="listbox" aria-expanded={open} aria-label={label}>
        {selected?.image ? <img src={selected.image} alt="" /> : <span className="ax-csel__fiat">{selected?.id === 'usd' ? '$' : selected?.symbol.slice(0, 1).toUpperCase() ?? '?'}</span>}
        <span className="ax-csel__txt">{compactTrigger ? selected?.symbol.toUpperCase() : <>{selected?.name ?? 'Select'}<small>{selected?.symbol}</small></>}</span>
        <FiChevronDown />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div className="ax-csel__menu" role="listbox" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}>
            <div className="ax-csel__search"><FiSearch /><input autoFocus placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search assets" /></div>
            <div className="ax-csel__list">
              {filtered.length ? filtered.map((o) => (
                <button type="button" key={o.id} role="option" aria-selected={o.id === value} className="ax-csel__opt" onClick={() => { onChange(o.id); setOpen(false); }}>
                  {o.image ? <img src={o.image} alt="" /> : <span className="ax-csel__fiat">{o.id === 'usd' ? '$' : o.symbol.slice(0, 1).toUpperCase()}</span>}
                  <span>{o.name}<small>{o.symbol}</small></span>
                  <span className="ax-csel__hint">{o.hint ?? (o.price !== undefined ? usd(o.price) : '')}</span>
                  {o.id === value && <FiCheck />}
                </button>
              )) : <div className="ax-empty">No matches</div>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/* ───────────── Misc ───────────── */

export const EmptyState: React.FC<{ icon: React.ReactNode; title: string; body: string; action?: React.ReactNode }> = ({ icon, title, body, action }) => (
  <div className="ax-emptystate">
    <div className="ax-emptystate__ic">{icon}</div>
    <b>{title}</b>
    <p>{body}</p>
    {action}
  </div>
);
