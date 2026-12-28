import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion, useInView } from 'framer-motion';
import { Toaster } from 'react-hot-toast';
import {
  FiArrowRight, FiArrowUp, FiArrowUpRight, FiBarChart2, FiCheck, FiCpu, FiDroplet, FiEye,
  FiGitBranch, FiGithub, FiKey, FiLinkedin, FiLock, FiMenu, FiPlus,
  FiShield, FiTwitter, FiX,
} from 'react-icons/fi';

import { cryptoService } from '../../services/cryptoService';
import { ChainMapIcon, LedgerRingIcon, SignalIcon, SmartRouteIcon, YieldIcon } from './FeatureIcons';
import HowItWorksFlow from './HowItWorks';
import atlasLogo from '../../assets/meridianfi-dark.svg';
import { TOOLS } from '../../tools/definitions';
import { PRO_PRICE_LABEL } from '../../utils/pro';
import './landing.css';

/* ───────────── Data ───────────── */

const REPO_URL = 'https://github.com/brendanmebson/Atlas';
const ISSUES_URL = `${REPO_URL}/issues`;

const img = (id: string, w = 900) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

const IMAGES = {
  portrait: img('1534528741775-53994a69daeb', 500),
  abstract: img('1618005182384-a83a8bd57fbe', 800),
  eth: img('1620321023374-d1a68fbc720d', 600),
  coin: img('1622630998477-20aa696ecb05', 700),
  phone: img('1621761191319-c6fb62004040'),
  laptop: img('1614028674026-a65e31bfd27c'),
  candles: img('1611974789855-9c2a0a7236a3'),
  coins: img('1604594849809-dfedbc827105'),
  bitcoin: img('1518546305927-5a555bb7020d'),
};

const SECTIONS = [
  { id: 'home', label: 'Home' },
  { id: 'features', label: 'Features' },
  { id: 'tools', label: 'Tools' },
  { id: 'markets', label: 'Markets' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'security', label: 'Security' },
] as const;

type SectionId = (typeof SECTIONS)[number]['id'];

type Coin = {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  price_change_percentage_24h: number;
  market_cap: number;
  total_volume: number;
};

const FALLBACK_COINS: Coin[] = [
  ['bitcoin', 'btc', 'Bitcoin', '1/large/bitcoin.png', 98234.12, 1.82, 1.94e12, 3.2e10],
  ['ethereum', 'eth', 'Ethereum', '279/large/ethereum.png', 3621.4, 2.44, 4.36e11, 1.8e10],
  ['tether', 'usdt', 'Tether', '325/large/Tether.png', 1.0, 0.01, 1.3e11, 6.1e10],
  ['solana', 'sol', 'Solana', '4128/large/solana.png', 242.18, -1.32, 1.15e11, 4.4e9],
  ['binancecoin', 'bnb', 'BNB', '825/large/bnb-icon2_2x.png', 668.55, 0.74, 9.7e10, 1.9e9],
  ['ripple', 'xrp', 'XRP', '44/large/xrp-symbol-white-128.png', 1.42, -2.11, 8.1e10, 6.2e9],
  ['cardano', 'ada', 'Cardano', '975/large/cardano.png', 0.98, 3.05, 3.4e10, 1.1e9],
  ['dogecoin', 'doge', 'Dogecoin', '5/large/dogecoin.png', 0.38, -0.86, 5.6e10, 3.1e9],
].map(([id, symbol, name, imgPath, price, ch, mc, vol]) => ({
  id: id as string,
  symbol: symbol as string,
  name: name as string,
  image: `https://coin-images.coingecko.com/coins/images/${imgPath}`,
  current_price: price as number,
  price_change_percentage_24h: ch as number,
  market_cap: mc as number,
  total_volume: vol as number,
}));

const FEATURES = [
  { title: 'Every holding in one list', body: 'Log buys and sells for any coin. Meridianfi works out how much you hold, your average cost, and what it is worth now.', icon: <LedgerRingIcon />, tone: 'var(--ink)', image: IMAGES.phone, span: 'c-7' },
  { title: 'Live prices', body: 'Prices refresh about once a minute from CoinGecko, so your totals stay current while the page is open.', icon: <SmartRouteIcon />, tone: 'var(--ink)', image: IMAGES.laptop, span: 'c-5' },
  { title: 'Gains you can read', body: 'See the profit or loss on what you still hold, and the profit or loss you have locked in from sales.', icon: <SignalIcon />, tone: '#fff', span: 'c-4', dark: true, chips: ['Unrealized', 'Realized', '24h change'] },
  { title: 'Top 100 coins', body: 'The market table shows the largest coins with price and 24h change. Log an entry for any of the top 100 to follow it.', icon: <YieldIcon />, tone: 'var(--ink)', image: IMAGES.coins, span: 'c-4' },
  { title: 'Use it your way', body: 'Start without an account and your entries stay in this browser. Sign up to sync them across devices.', icon: <ChainMapIcon />, tone: '#fff', span: 'c-4', accent: true, big: 'Optional sign-up' },
];

const SECURITY = [
  { title: 'No custody', body: 'Meridianfi does not hold coins or move money. It only records the buys and sells you enter.', icon: <FiLock /> },
  { title: 'No wallet keys', body: 'You never enter seed phrases or private keys. Tracking your holdings does not need them.', icon: <FiKey /> },
  { title: 'Public price data only', body: 'Prices come from CoinGecko’s public API. Your holdings are not sent with those requests.', icon: <FiEye /> },
];

const USE_CASES = [
  { title: 'Long-term holders', body: 'Keep one running total across the coins you hold, with your average cost on each.' },
  { title: 'Active traders', body: 'Log every buy and sell, and see realized profit as you go.' },
  { title: 'Anyone with several wallets', body: 'One list for everything, instead of checking each account separately.' },
];

const FREE_TOOLS = TOOLS.filter((t) => !t.paid);
const PRO_TOOLS = TOOLS.filter((t) => t.paid);
const TOOL_CATEGORIES = [...new Set(FREE_TOOLS.map((t) => t.category))].map((category) => ({
  category,
  names: FREE_TOOLS.filter((t) => t.category === category).map((t) => t.name),
}));

const FAQS = [
  { q: 'Is Meridianfi free?', a: `The tracker and ${FREE_TOOLS.length} calculators are free. ${PRO_TOOLS.length} advanced tools are Pro, a one-time payment for one year of access.` },
  { q: 'Do I need an account?', a: 'No. The tracker works in your browser. Sign up to sync your entries across devices and to use Pro on any device.' },
  { q: 'How do I get Pro?', a: 'Create an account, then open Home and pay once through Paystack. Access starts when the payment is confirmed and lasts one year.' },
  { q: 'Can Meridianfi trade or move my coins?', a: 'No. Meridianfi records the buys and sells you enter. It does not place orders, connect to exchanges, or hold funds.' },
  { q: 'What happens if I switch devices or clear my browser?', a: 'Without an account, entries stay in one browser and clearing site data deletes them. With an account, log in on the new device to get them back.' },
  { q: 'Where do prices come from?', a: 'CoinGecko’s public API. Prices refresh about once a minute and can differ from the price on the exchange you use.' },
];

/* ───────────── Helpers ───────────── */

const fmtUsd = (n: number) =>
  n >= 1
    ? n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 })
    : `$${n.toFixed(4)}`;

const fmtCompact = (n: number) =>
  `$${Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(n)}`;

const reveal = {
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
};

const scrollToId = (id: string) => {
  const el = document.getElementById(id);
  if (!el) return;
  if (id === 'home') window.scrollTo({ top: 0, behavior: 'smooth' });
  else el.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

/** Scrolls on the landing page; from any other page, navigates to /#section. */
export const useSectionNav = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return useCallback((id: string) => {
    if (pathname === '/') scrollToId(id);
    else navigate(id === 'home' ? '/' : `/#${id}`);
  }, [navigate, pathname]);
};

/* ───────────── Hooks ───────────── */

/**
 * Tracks the section under the reading line from scroll position (not an observer band),
 * and lets a nav click lock the pill on its target until the smooth scroll settles, so
 * the pill glides once instead of hopping through every section on the way.
 */
const useActiveSection = () => {
  const [active, setActive] = useState<SectionId>('home');
  const lock = useRef<SectionId | null>(null);
  const idle = useRef<number>();
  const recompute = useRef<() => void>(() => undefined);

  useEffect(() => {
    let raf = 0;
    const compute = () => {
      raf = 0;
      const line = window.innerHeight * 0.4;
      let current: SectionId = 'home';
      SECTIONS.forEach(({ id }) => {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = SECTIONS[SECTIONS.length - 1].id;
      if (!lock.current) setActive(current);
    };
    const release = () => { lock.current = null; compute(); };
    recompute.current = release;
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(compute);
      // Fallback for browsers without `scrollend`: release once scrolling has been still.
      window.clearTimeout(idle.current);
      idle.current = window.setTimeout(release, 300);
    };
    compute();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('scrollend', release);
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('scrollend', release);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
      window.clearTimeout(idle.current);
    };
  }, []);

  const lockTo = useCallback((id: string) => {
    if (!SECTIONS.some((s) => s.id === id)) return;
    lock.current = id as SectionId;
    setActive(id as SectionId);
    window.clearTimeout(idle.current);
    // Safety release in case the page is already at the target and no scroll fires.
    idle.current = window.setTimeout(() => recompute.current(), 1200);
  }, []);

  return [active, lockTo] as const;
};

export const PILL_SPRING = { type: 'spring', bounce: 0.18, duration: 0.55 } as const;

/** Reports threshold crossings only, so scrolling re-renders the page twice at most instead of on every event. */
const useScrolled = (offset = 12, topAt = 900) => {
  const [state, setState] = useState({ scrolled: false, showTop: false });
  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      const y = window.scrollY;
      const scrolled = y > offset;
      const showTop = y > topAt;
      setState((cur) => (cur.scrolled === scrolled && cur.showTop === showTop ? cur : { scrolled, showTop }));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(read); };
    read();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [offset, topAt]);
  return state;
};

const useMarkets = () => {
  const [coins, setCoins] = useState<Coin[]>([]);
  const [loading, setLoading] = useState(true);
  const [live, setLive] = useState(false);

  const load = useCallback(async () => {
    try {
      const data: Coin[] = await cryptoService.getMarketData('usd', 20);
      if (Array.isArray(data) && data.length) {
        setCoins(data);
        setLive(true);
      }
    } catch {
      setCoins((prev) => (prev.length ? prev : FALLBACK_COINS));
      setLive(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const t = window.setInterval(load, 60_000);
    return () => window.clearInterval(t);
  }, [load]);

  return { coins: coins.length ? coins : loading ? [] : FALLBACK_COINS, loading, live };
};

/* ───────────── Small components ───────────── */

const CountUp: React.FC<{ to: number; suffix?: string }> = ({ to, suffix = '' }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!inView) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVal(to);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const dur = 1600;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / dur);
      setVal(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, to]);
  return <span ref={ref}>{val}{suffix}</span>;
};

/* ───────────── Sections ───────────── */

type GhostBox = { left?: string; right?: string; top?: number; bottom?: number; w: number; h: number; fill?: boolean };

const Ghosts: React.FC<{ boxes: GhostBox[] }> = ({ boxes }) => (
  <div className="lp-ghosts" aria-hidden="true">
    {boxes.map(({ w, h, fill, ...pos }, i) => (
      <div key={i} className={`lp-ghost ${fill ? 'lp-ghost--fill' : ''}`} style={{ ...pos, width: w, height: h }} />
    ))}
  </div>
);


export const Nav: React.FC<{ active: SectionId | null; scrolled: boolean; onPick?: (id: string) => void }> = ({ active, scrolled, onPick }) => {
  const [open, setOpen] = useState(false);
  const goSection = useSectionNav();

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const go = (id: string) => {
    setOpen(false);
    onPick?.(id);
    goSection(id);
  };

  return (
    <header className={`lp-nav ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="lp-container lp-nav__inner">
        <a href="#home" className="lp-logo" onClick={(e) => { e.preventDefault(); go('home'); }}>
          <img src={atlasLogo} alt="" />
          Meridianfi
        </a>

        <nav className="lp-pill-nav" aria-label="Primary">
          {SECTIONS.map((s) => (
            <button key={s.id} className={active === s.id ? 'is-active' : ''} onClick={() => go(s.id)} aria-current={active === s.id ? 'true' : undefined}>
              {active === s.id && (
                <motion.span layoutId="nav-pill" className="lp-pill-nav__bg" transition={PILL_SPRING} />
              )}
              <span>{s.label}</span>
            </button>
          ))}
        </nav>

        <div className="lp-nav__actions">
          <Link className="lp-btn lp-btn--outline lp-btn--sm" to="/login">Log in</Link>
          <Link className="lp-btn lp-btn--dark lp-btn--sm" to="/signup">Sign up</Link>
          <button className="lp-burger" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}>
            <FiMenu size={20} />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div className="lp-drawer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
            <motion.div
              className="lp-drawer__panel"
              role="dialog"
              aria-modal="true"
              aria-label="Menu"
              initial={{ y: -16, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: -10, opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="lp-drawer__head">
                <span className="lp-logo" style={{ fontSize: 26 }}><img src={atlasLogo} alt="" style={{ width: 26, height: 26 }} />Meridianfi</span>
                <button className="lp-burger" style={{ display: 'inline-flex' }} aria-label="Close menu" onClick={() => setOpen(false)}><FiX size={20} /></button>
              </div>
              <div className="lp-drawer__cta">
                <Link className="lp-btn lp-btn--outline lp-btn--sm lp-btn--block" to="/login" onClick={() => setOpen(false)}>Log in</Link>
                <Link className="lp-btn lp-btn--dark lp-btn--sm lp-btn--block" to="/signup" onClick={() => setOpen(false)}>Sign up</Link>
              </div>
              <div className="lp-drawer__links">
                {SECTIONS.map((s) => (
                  <button key={s.id} className={active === s.id ? 'is-active' : ''} onClick={() => go(s.id)}>{s.label}</button>
                ))}
                <button onClick={() => go('contact')}>Contact</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

const pop = (delay: number) => ({
  initial: { opacity: 0, scale: 0.92, y: 16 },
  animate: { opacity: 1, scale: 1, y: 0 },
  transition: { duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] },
});

const Collage: React.FC<{ topCoin?: Coin }> = ({ topCoin }) => {
  const change = topCoin?.price_change_percentage_24h ?? 2.8;
  return (
    <div className="lp-collage" aria-hidden="true">
      {/* ghost grid */}
      <div className="lp-ghost" style={{ left: '0%', top: '0%', width: '17%', height: '11.5%' }} />
      <div className="lp-ghost" style={{ left: '16.5%', top: '11%', width: '16.5%', height: '18%' }} />
      <div className="lp-ghost" style={{ left: '71%', top: '0%', width: '8%', height: '5.5%' }} />
      <div className="lp-ghost" style={{ left: '0%', top: '32%', width: '9.5%', height: '6.5%' }} />
      <div className="lp-ghost" style={{ left: '8.5%', top: '50%', width: '7%', height: '8%' }} />
      <div className="lp-ghost lp-ghost--fill" style={{ left: '52%', top: '12%', width: '44%', height: '39%' }} />
      <div className="lp-ghost" style={{ left: '49%', top: '65%', width: '16.5%', height: '17%' }} />
      <div className="lp-ghost" style={{ left: '74%', top: '60.5%', width: '12%', height: '8.5%' }} />
      <div className="lp-ghost" style={{ left: '70%', top: '85%', width: '7%', height: '5%' }} />
      <div className="lp-ghost" style={{ left: '76%', top: '90%', width: '18%', height: '10%' }} />
      <div className="lp-ghost lp-ghost--fill" style={{ left: '4%', top: '73%', width: '38%', height: '20%' }} />

      {/* connectors */}
      <motion.div className="lp-link-h" style={{ left: '51%', top: '20%', width: '9%', height: '0.9%' }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.7, duration: 0.5 }} />
      <motion.div className="lp-link-v" style={{ left: '27.6%', top: '63%', width: '1.2%', height: '13%', transformOrigin: 'top' }} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 0.9, duration: 0.5 }} />

      {/* portrait */}
      <motion.div className="lp-tile" style={{ left: '25.6%', top: '5.5%', width: '26.3%', height: '20%' }} {...pop(0.1)}>
        <img src={IMAGES.portrait} alt="" loading="eager" />
      </motion.div>

      {/* big abstract */}
      <motion.div className="lp-tile" style={{ left: '59%', top: '8.5%', width: '40%', height: '39.5%', background: '#fff' }} {...pop(0.2)}>
        <img src={IMAGES.abstract} alt="" style={{ filter: 'grayscale(1) contrast(.9) brightness(1.25)' }} />
        <div className="lp-scan" />
        <div className="lp-dash" />
        <div className="lp-center-chip"><FiCpu /></div>
      </motion.div>

      {/* stat card */}
      <motion.div className="lp-tile lp-statcard" style={{ left: '16.7%', top: '35.8%', width: '31.6%', height: '28.5%' }} {...pop(0.35)}>
        <div className="lp-statcard__top">
          <span className="lp-statcard__num"><FiBarChart2 />Live</span>
          <span className="lp-statcard__badge">
            {Math.abs(change).toFixed(1)}%{change >= 0 ? <FiArrowUpRight /> : <FiArrowUpRight style={{ transform: 'rotate(90deg)' }} />}
          </span>
        </div>
        <div className="lp-statcard__img"><img src={IMAGES.eth} alt="" /></div>
      </motion.div>

      {/* bottom card */}
      <motion.div className="lp-tile" style={{ left: '8.2%', top: '75.5%', width: '39.5%', height: '19.7%' }} {...pop(0.5)}>
        <img src={IMAGES.coin} alt="" />
      </motion.div>

      {/* icon tiles */}
      <motion.div style={{ left: '59.6%', top: '55%', width: '10.5%' }} {...pop(0.6)}>
        <div className="lp-icon-tile lp-icon-tile--yellow lp-float"><FiDroplet /></div>
      </motion.div>
      <motion.div style={{ left: '81.3%', top: '73.6%', width: '10.5%' }} {...pop(0.7)}>
        <div className="lp-icon-tile lp-icon-tile--dark lp-float lp-float--2"><FiGitBranch /></div>
      </motion.div>
      <motion.div style={{ left: '55.5%', top: '89.6%', width: '10.5%' }} {...pop(0.8)}>
        <div className="lp-icon-tile lp-icon-tile--violet lp-float lp-float--3"><FiBarChart2 /></div>
      </motion.div>
    </div>
  );
};

const Hero: React.FC<{ topCoin?: Coin }> = ({ topCoin }) => (
  <section id="home" className="lp-hero">
    <div className="lp-container lp-hero__grid">
      <Collage topCoin={topCoin} />
      <div className="lp-hero__copy">
        <motion.h1 className="lp-hero__title" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}>
          Track your crypto. See where you stand.
        </motion.h1>
        <motion.p className="lp-hero__lead" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.15 }}>
          Meridianfi is a free portfolio tracker with a set of crypto calculators. Log your buys and sells, see your gains and total value, and follow live prices. Use it without an account, or sign up to sync across devices.
        </motion.p>
        <motion.div className="lp-hero__cta" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.25 }}>
          <Link className="lp-btn lp-btn--dark" to="/tracker">Open the tracker <FiArrowRight /></Link>
          <button className="lp-btn lp-btn--ghost" onClick={() => scrollToId('markets')}>See live prices <FiArrowRight /></button>
        </motion.div>
        <div className="lp-stats">
          {[
            { to: 100, suffix: '', label: 'Top coins priced' },
            { to: 60, suffix: 's', label: 'Price refresh' },
            { to: 0, suffix: '', label: 'Accounts needed' },
          ].map((s) => (
            <div key={s.label}>
              <div className="lp-stat__num"><CountUp to={s.to} suffix={s.suffix} /></div>
              <div className="lp-stat__label">{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  </section>
);

const Ticker: React.FC<{ coins: Coin[] }> = ({ coins }) => {
  const list = coins.slice(0, 12);
  if (!list.length) return <div className="lp-ticker" style={{ height: 72 }} />;
  const row = [...list, ...list];
  return (
    <div className="lp-ticker" aria-label="Live prices">
      <div className="lp-ticker__track">
        {row.map((c, i) => (
          <div className="lp-ticker__item" key={`${c.id}-${i}`} aria-hidden={i >= list.length}>
            <img src={c.image} alt="" loading="lazy" />
            <b>{c.symbol.toUpperCase()}</b>
            <span>{fmtUsd(c.current_price)}</span>
            <span className={c.price_change_percentage_24h >= 0 ? 'lp-up' : 'lp-down'}>
              {c.price_change_percentage_24h >= 0 ? '+' : ''}{c.price_change_percentage_24h?.toFixed(2)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

const Features: React.FC = () => (
  <section id="features" className="lp-section">
    <Ghosts boxes={[{ right: '4%', top: 80, w: 130, h: 130 }, { right: '13.5%', top: 190, w: 64, h: 64 }, { right: '1%', top: 230, w: 170, h: 96, fill: true }, { right: '22%', top: 60, w: 48, h: 48 }]} />
    <div className="lp-container">
      <motion.div className="lp-head" {...reveal}>
        <div>
          <h2 className="lp-h2">Everything your portfolio needs, in one place.</h2>
        </div>
        <p className="lp-sub">A focused tool for keeping track of what you own. It shows the numbers that matter and stays out of your way.</p>
      </motion.div>
      <div className="lp-bento">
        {FEATURES.map((f, i) => (
          <motion.article
            key={f.title}
            className={`lp-card ${f.span} ${f.dark ? 'lp-card--dark' : ''} ${f.accent ? 'lp-card--accent' : ''}`}
            {...reveal}
            transition={{ ...reveal.transition, delay: (i % 3) * 0.08 }}
          >
            <div className="lp-card__icon" style={{ color: f.tone }}>{f.icon}</div>
            <h3>{f.title}</h3>
            <p>{f.body}</p>
            {f.image && <div className="lp-card__media"><img src={f.image} alt="" loading="lazy" /></div>}
            {f.dark && (
              <div className="lp-chips">
                {f.chips.map((c) => <span key={c}>{c}</span>)}
              </div>
            )}
            {f.big && <div className="lp-big-num">{f.big}</div>}
          </motion.article>
        ))}
      </div>
    </div>
  </section>
);

const Tools: React.FC = () => (
  <section id="tools" className="lp-section">
    <div className="lp-container">
      <motion.div className="lp-head" {...reveal}>
        <div>
          <h2 className="lp-h2">{FREE_TOOLS.length} free calculators, and {PRO_TOOLS.length} for Pro.</h2>
        </div>
        <p className="lp-sub">Calculators for the numbers around your coins: position size, break-even, staking yield, conversions and more. The free tools run in your browser. Pro tools are calculated on our server after you sign in.</p>
      </motion.div>
      <div className="lp-quotes">
        {TOOL_CATEGORIES.map((c, i) => (
          <motion.figure key={c.category} className="lp-quote" style={{ margin: 0 }} {...reveal} transition={{ ...reveal.transition, delay: i * 0.06 }}>
            <h4>{c.category}</h4>
            <p>{c.names.join(', ')}</p>
          </motion.figure>
        ))}
        <motion.figure className="lp-quote" style={{ margin: 0 }} {...reveal} transition={{ ...reveal.transition, delay: TOOL_CATEGORIES.length * 0.06 }}>
          <h4>Pro</h4>
          <p>{PRO_TOOLS.map((t) => t.name).join(', ')}</p>
        </motion.figure>
      </div>
    </div>
  </section>
);

type MarketTab = 'top' | 'gainers' | 'losers';

const Markets: React.FC<{ coins: Coin[]; loading: boolean; live: boolean }> = ({ coins, loading, live }) => {
  const [tab, setTab] = useState<MarketTab>('top');
  const rows = useMemo(() => {
    const list = [...coins];
    if (tab === 'gainers') list.sort((a, b) => b.price_change_percentage_24h - a.price_change_percentage_24h);
    if (tab === 'losers') list.sort((a, b) => a.price_change_percentage_24h - b.price_change_percentage_24h);
    return list.slice(0, 6);
  }, [coins, tab]);

  return (
    <section id="markets" className="lp-section lp-section--soft">
      <Ghosts boxes={[{ right: '5%', top: 90, w: 96, h: 96 }, { right: '12.5%', top: 160, w: 140, h: 80 }, { right: '2%', top: 210, w: 52, h: 52 }]} />
      <div className="lp-container">
        <motion.div className="lp-head" {...reveal}>
          <div>
            <h2 className="lp-h2">Top coins, updated every minute.</h2>
          </div>
          <p className="lp-sub">Prices come from CoinGecko’s public API. Log a buy or sell for any of these in the tracker to follow it.</p>
        </motion.div>

        <motion.div className="lp-markets" {...reveal}>
          <div className="lp-markets__bar">
            <div className="lp-tabs" role="tablist">
              {([['top', 'Top assets'], ['gainers', 'Gainers'], ['losers', 'Losers']] as [MarketTab, string][]).map(([k, l]) => (
                <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'is-active' : ''} onClick={() => setTab(k)}>{l}</button>
              ))}
            </div>
            <span className="lp-live">{live ? 'Live data' : 'Offline sample'}</span>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="lp-table">
              <thead>
                <tr><th>Asset</th><th>Price</th><th>24h</th><th>Market cap</th><th>Volume</th><th aria-label="Action" /></tr>
              </thead>
              <tbody>
                {loading && !rows.length
                  ? Array.from({ length: 6 }).map((_, i) => (
                    <tr key={i}>{Array.from({ length: 6 }).map((__, j) => <td key={j}><div className="lp-skel" style={{ width: j === 0 ? 140 : 80 }} /></td>)}</tr>
                  ))
                  : rows.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <div className="lp-coin">
                          <img src={c.image} alt="" loading="lazy" />
                          <div>{c.name}<small>{c.symbol}</small></div>
                        </div>
                      </td>
                      <td>{fmtUsd(c.current_price)}</td>
                      <td className={c.price_change_percentage_24h >= 0 ? 'lp-up' : 'lp-down'}>
                        {c.price_change_percentage_24h >= 0 ? '+' : ''}{c.price_change_percentage_24h?.toFixed(2)}%
                      </td>
                      <td>{fmtCompact(c.market_cap)}</td>
                      <td>{fmtCompact(c.total_volume)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <Link className="lp-trade-link" to="/tracker">Track <FiArrowUpRight /></Link>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

const HowItWorks: React.FC = () => (
  <section className="lp-section lp-section--dark">
    <div className="lp-container">
      <motion.div className="lp-head" {...reveal}>
        <h2 className="lp-h2">How the tracker works.</h2>
        <p className="lp-sub">Add a buy or sell and the totals update. Nothing is sent to a server.</p>
      </motion.div>
      <motion.div {...reveal}>
        <HowItWorksFlow />
      </motion.div>
    </div>
  </section>
);

const Pricing: React.FC = () => (
  <section id="pricing" className="lp-section">
    <Ghosts boxes={[{ right: '30%', top: 70, w: 72, h: 72 }, { right: '22%', top: 130, w: 120, h: 80, fill: true }, { left: '1%', bottom: 40, w: 150, h: 90 }, { left: '12%', bottom: 10, w: 56, h: 56 }]} />
    <div className="lp-container">
      <motion.div className="lp-head" {...reveal}>
        <div>
          <h2 className="lp-h2">Free tracker, Pro tools.</h2>
        </div>
        <p className="lp-sub">The tracker and the free calculators cost nothing. Sign up to sync your tracker across devices. Pro is a one-time payment that unlocks the advanced tools for a year.</p>
      </motion.div>
      <div className="lp-plans">
        <motion.div className="lp-plan" {...reveal}>
          <div className="lp-plan__top">
            <span className="lp-plan__name">Tracker</span>
            <span className="lp-plan__tag">Free</span>
          </div>
          <div className="lp-plan__price">
            <span>$0</span>
            <small>/ free</small>
          </div>
          <p className="lp-plan__desc">Holdings, live prices, gains and history, saved in your browser or synced to your account.</p>
          <Link className="lp-btn lp-btn--block lp-btn--dark" to="/tracker">Open the tracker <FiArrowRight /></Link>
          <ul>
            {['Track as many coins and entries as you need', 'Live prices, refreshed about every minute', 'Unrealized and realized profit or loss', 'Entry history, with delete', 'Works without an account; sign up to sync'].map((f) => (
              <li key={f}><FiCheck />{f}</li>
            ))}
          </ul>
        </motion.div>
        <motion.div className="lp-plan lp-plan--featured" {...reveal} transition={{ ...reveal.transition, delay: 0.08 }}>
          <div className="lp-plan__top">
            <span className="lp-plan__name">Pro</span>
            <span className="lp-plan__tag">One year</span>
          </div>
          <div className="lp-plan__price">
            <span>{PRO_PRICE_LABEL}</span>
            <small>once</small>
          </div>
          <p className="lp-plan__desc">Seven in-depth tools with charts and tables: tax-lot optimizer, liquidity pool simulator, scenario planner, rebalancer, long-term planner, exchange cost comparison and a DCA risk simulator. Needs an account.</p>
          <Link className="lp-btn lp-btn--block lp-btn--light" to="/home">Get Pro on Home <FiArrowRight /></Link>
          <ul>
            {[...PRO_TOOLS.map((t) => t.name), 'Works on any device while signed in'].map((f) => (
              <li key={f}><FiCheck />{f}</li>
            ))}
          </ul>
        </motion.div>
      </div>
    </div>
  </section>
);

const Security: React.FC = () => (
  <section id="security" className="lp-section lp-section--soft">
    <Ghosts boxes={[{ right: '3%', top: 50, w: 110, h: 110 }, { right: '11.5%', top: 140, w: 60, h: 60 }, { left: '44%', bottom: 40, w: 90, h: 90 }]} />
    <div className="lp-container lp-sec">
      <motion.div className="lp-sec__visual" {...reveal}>
        <img src={IMAGES.bitcoin} alt="A Bitcoin coin in front of a trading screen" loading="lazy" />
        <div className="lp-sec__badge">
          <div><FiShield size={30} /></div>
          <div><b>Local or synced</b><span>Without an account, entries live only in this browser</span></div>
        </div>
      </motion.div>
      <motion.div {...reveal}>
        <h2 className="lp-h2">Your data, and where it lives.</h2>
        <p className="lp-sub">Without an account, entries stay in your browser. With one, they are saved to our database at Supabase so you can sync them. Meridianfi never holds coins, never asks for wallet keys, and does not connect to exchanges.</p>
        <div className="lp-sec__list">
          {SECURITY.map((s) => (
            <div key={s.title} className="lp-sec__item">
              <div>{s.icon}</div>
              <div><h4>{s.title}</h4><p>{s.body}</p></div>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  </section>
);

const WhoItsFor: React.FC = () => (
  <section className="lp-section">
    <Ghosts boxes={[{ right: '5%', top: 110, w: 150, h: 100, fill: true }, { right: '16%', top: 70, w: 60, h: 60 }, { right: '2%', top: 60, w: 44, h: 44 }]} />
    <div className="lp-container">
      <motion.div className="lp-head" {...reveal}>
        <div>
          <h2 className="lp-h2">Who it’s for.</h2>
        </div>
      </motion.div>
      <div className="lp-quotes">
        {USE_CASES.map((u, i) => (
          <motion.figure key={u.title} className="lp-quote" style={{ margin: 0 }} {...reveal} transition={{ ...reveal.transition, delay: i * 0.08 }}>
            <h4>{u.title}</h4>
            <p>{u.body}</p>
          </motion.figure>
        ))}
      </div>
    </div>
  </section>
);

const Faq: React.FC = () => {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section className="lp-section lp-section--soft">
      <Ghosts boxes={[{ left: '3%', bottom: 90, w: 130, h: 130 }, { left: '13%', bottom: 210, w: 64, h: 64 }, { left: '19%', bottom: 60, w: 90, h: 56, fill: true }]} />
      <div className="lp-container lp-faq">
        <motion.div {...reveal}>
          <h2 className="lp-h2">Questions, answered.</h2>
          <p className="lp-sub">Something not covered here? Ask on GitHub.</p>
          <a className="lp-btn lp-btn--dark" style={{ marginTop: 32 }} href={ISSUES_URL} target="_blank" rel="noopener noreferrer">Ask on GitHub <FiArrowRight /></a>
        </motion.div>
        <div className="lp-faq__list">
          {FAQS.map((f, i) => {
            const isOpen = open === i;
            return (
              <div key={f.q} className={`lp-faq__item ${isOpen ? 'is-open' : ''}`}>
                <button className="lp-faq__q" aria-expanded={isOpen} aria-controls={`faq-${i}`} onClick={() => setOpen(isOpen ? null : i)}>
                  <span>{f.q}</span><span><FiPlus /></span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div id={`faq-${i}`} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} style={{ overflow: 'hidden' }}>
                      <p className="lp-faq__a">{f.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

const Contact: React.FC = () => (
  <section id="contact" className="lp-section" style={{ paddingBottom: 40 }}>
    <Ghosts boxes={[{ left: '1%', top: 40, w: 90, h: 90 }, { right: '2%', bottom: 0, w: 120, h: 80 }]} />
    <div className="lp-container">
      <motion.div className="lp-cta" {...reveal}>
        <div style={{ position: 'relative', zIndex: 1 }}>
          <h2 className="lp-h2">Questions, bugs or ideas?</h2>
          <p className="lp-sub">The fastest way to reach us is a GitHub issue. Describe what you tried and what happened.</p>
          <a className="lp-btn lp-btn--light" style={{ marginTop: 24 }} href={ISSUES_URL} target="_blank" rel="noopener noreferrer">Open an issue on GitHub <FiArrowRight /></a>
        </div>
      </motion.div>
    </div>
  </section>
);

export const Footer: React.FC = () => {
  const goSection = useSectionNav();
  const shareUrl = encodeURIComponent(window.location.origin);
  const shareText = encodeURIComponent('Meridianfi: a free crypto portfolio tracker.');

  return (
    <footer className="lp-footer">
      <div className="lp-container">
        <div className="lp-footer__grid">
          <div>
            <span className="lp-logo"><img src={atlasLogo} alt="" />Meridianfi</span>
            <p className="lp-sub" style={{ fontSize: 17, marginTop: 16 }}>A free crypto portfolio tracker. Use it without an account, or sign up to sync.</p>
          </div>
          <div>
            <h5>Product</h5>
            <ul>
              {SECTIONS.slice(1).map((s) => <li key={s.id}><button onClick={() => goSection(s.id)}>{s.label}</button></li>)}
            </ul>
          </div>
          <div>
            <h5>App</h5>
            <ul>
              <li><Link to="/tracker">Portfolio tracker</Link></li>
              <li><Link to="/home">Home</Link></li>
            </ul>
          </div>
          <div>
            <h5>Company</h5>
            <ul>
              <li><button onClick={() => goSection('contact')}>Feedback</button></li>
              <li><Link to="/careers">Contribute</Link></li>
              <li><Link to="/help">Help center</Link></li>
              <li><Link to="/privacy">Privacy</Link></li>
              <li><Link to="/terms">Terms</Link></li>
            </ul>
          </div>
        </div>
        <div className="lp-footer__bottom">
          <span>© {new Date().getFullYear()} Meridianfi. All rights reserved.</span>
          <div className="lp-socials">
            <a href={`https://x.com/intent/post?text=${shareText}&url=${shareUrl}`} target="_blank" rel="noopener noreferrer" aria-label="Share Meridianfi on X"><FiTwitter size={18} /></a>
            <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`} target="_blank" rel="noopener noreferrer" aria-label="Share Meridianfi on LinkedIn"><FiLinkedin size={18} /></a>
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer" aria-label="Meridianfi on GitHub"><FiGithub size={18} /></a>
          </div>
        </div>
        <div className="lp-wordmark" aria-hidden="true">Meridianfi</div>
      </div>
    </footer>
  );
};

/* ───────────── Page ───────────── */

const Landing: React.FC = () => {
  const [active, lockTo] = useActiveSection();
  const { scrolled, showTop } = useScrolled();
  const { coins, loading, live } = useMarkets();

  useEffect(() => {
    const prev = document.title;
    document.title = 'Meridianfi | Crypto Portfolio Tracker';
    const hash = window.location.hash.slice(1);
    const t = hash ? window.setTimeout(() => scrollToId(hash), 150) : undefined;
    return () => {
      document.title = prev;
      window.clearTimeout(t);
    };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="lp">
        <Toaster position="bottom-center" toastOptions={{ style: { borderRadius: 999, background: '#0d0d10', color: '#fff', fontFamily: 'Outfit, sans-serif' } }} />
        <Nav active={active} scrolled={scrolled} onPick={lockTo} />
        <main>
          <Hero topCoin={coins[0]} />
          <Ticker coins={coins} />
          <Features />
          <Tools />
          <Markets coins={coins} loading={loading} live={live} />
          <HowItWorks />
          <Pricing />
          <Security />
          <WhoItsFor />
          <Faq />
          <Contact />
        </main>
        <Footer />
        <AnimatePresence>
          {showTop && (
            <motion.button className="lp-totop" aria-label="Back to top" onClick={() => scrollToId('home')} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}>
              <FiArrowUp size={20} />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
};

export default Landing;
