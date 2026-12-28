import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiBell, FiMenu, FiRefreshCw, FiSearch } from 'react-icons/fi';
import { useCrypto } from '../contexts/CryptoContext';
import { useLocalState } from './ui/kit';
import { DEFAULT_PROFILE, ProfileData } from '../pages/Profilesettings/Profile';
import { NOTIFICATION_SEED } from '../pages/Notifications';

const fmt = (n: number) =>
  n >= 1 ? n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }) : `$${n.toFixed(4)}`;

const AppTopBar: React.FC<{ onMenu: () => void }> = ({ onMenu }) => {
  const navigate = useNavigate();
  const { searchCoins, refreshData, loading } = useCrypto();
  const [profile] = useLocalState<ProfileData>('meridianfi-profile', DEFAULT_PROFILE);
  const [notes] = useLocalState<{ read: boolean }[]>('meridianfi-notifications', NOTIFICATION_SEED);
  const hasUnread = notes.some((n) => !n.read);
  const [first, last = ''] = profile.name.split(' ');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [hl, setHl] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const results = useMemo(() => (q.trim() ? searchCoins(q).slice(0, 6) : []), [q, searchCoins]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    const onClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, []);

  const pick = (id: string) => {
    setQ('');
    setOpen(false);
    navigate(`/trade?coin=${id}`);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!results.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setHl((h) => (h + 1) % results.length); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setHl((h) => (h - 1 + results.length) % results.length); }
    if (e.key === 'Enter') { e.preventDefault(); pick(results[hl].id); }
    if (e.key === 'Escape') { setOpen(false); inputRef.current?.blur(); }
  };

  const refresh = async () => {
    setSpinning(true);
    await refreshData();
    setTimeout(() => setSpinning(false), 400);
  };

  return (
    <header className={`ax-top ${scrolled ? 'is-scrolled' : ''}`}>
      <button className="ax-burger" aria-label="Open menu" onClick={onMenu}><FiMenu size={20} /></button>

      <div className="ax-search" ref={wrapRef}>
        <FiSearch size={18} />
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); setHl(0); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="Search assets"
          aria-label="Search assets"
          role="combobox"
          aria-expanded={open && results.length > 0}
        />
        <span className="ax-search__kbd">⌘K</span>
        {open && q.trim() && (
          <div className="ax-search__menu" role="listbox">
            {results.length ? results.map((c, i) => (
              <button key={c.id} role="option" aria-selected={i === hl} className={`ax-search__item ${i === hl ? 'is-hl' : ''}`} onMouseEnter={() => setHl(i)} onClick={() => pick(c.id)}>
                <img src={c.image} alt="" />
                <span>{c.name}<small>{c.symbol}</small></span>
                <span className="ax-num">{fmt(c.current_price)}</span>
              </button>
            )) : <div className="ax-empty">No assets match "{q}"</div>}
          </div>
        )}
      </div>

      <div className="ax-top__actions">
        <button className="ax-icon-btn ax-icon-btn--opt" aria-label="Refresh prices" onClick={refresh} disabled={loading}>
          <FiRefreshCw size={18} style={{ transition: 'transform .6s ease', transform: spinning ? 'rotate(360deg)' : 'none' }} />
        </button>
        <button className="ax-icon-btn" aria-label="Notifications" onClick={() => navigate('/notifications')}>
          <FiBell size={18} />{hasUnread && <i />}
        </button>
        <button className="ax-avatar" onClick={() => navigate('/profile')}>
          <img src={profile.avatar} alt="" />
          <span>{first} {last.slice(0, 1)}{last ? '.' : ''}</span>
        </button>
      </div>
    </header>
  );
};

export default AppTopBar;
