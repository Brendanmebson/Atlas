import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion, useInView } from 'framer-motion';
import toast, { Toaster } from 'react-hot-toast';
import {
  FiArrowRight, FiArrowUp, FiArrowUpRight, FiBarChart2, FiCheck, FiCpu, FiDroplet, FiEye,
  FiGitBranch, FiGithub, FiKey, FiLinkedin, FiLock, FiMenu, FiPlus,
  FiShield, FiStar, FiTwitter, FiUsers, FiX,
} from 'react-icons/fi';

import { cryptoService } from '../../services/cryptoService';
import { ChainMapIcon, LedgerRingIcon, SignalIcon, SmartRouteIcon, YieldIcon } from './FeatureIcons';
import HowItWorksFlow from './HowItWorks';
import atlasLogo from '../../assets/atlas-dark.png';
import './landing.css';

/* ───────────── Data ───────────── */

const img = (id: string, w = 900) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

const IMAGES = {
  portrait: img('1534528741775-53994a69daeb', 500),
  abstract: img('1618005182384-a83a8bd57fbe', 800),
  eth: img('1620321023374-d1a68fbc720d', 600),
  coin: img('1622630998477-20aa696ecb05', 700),
  phone: img('1621761191319-c6fb62004040'),
  laptop: img('1614028674026-a65e31bfd27c'),
  chain: img('1639762681485-074b7f938ba0'),
  candles: img('1611974789855-9c2a0a7236a3'),
  coins: img('1604594849809-dfedbc827105'),
  vr: img('1617802690992-15d93263d3a9'),
  bitcoin: img('1518546305927-5a555bb7020d'),
  avatar1: img('1580489944761-15a19d654956', 120),
  avatar2: img('1534528741775-53994a69daeb', 120),
  avatar3: img('1512428559087-560fa5ceab42', 120),
};

const SECTIONS = [
  { id: 'home', label: 'Home' },
  { id: 'features', label: 'Features' },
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
  { title: 'One portfolio, every chain', body: 'Connect wallets and exchanges in seconds. Atlas maps balances across 40+ networks into one live net-worth view.', icon: <ChainMapIcon />, tone: 'var(--ink)', image: IMAGES.phone, span: 'c-7' },
  { title: 'Instant execution', body: 'Smart order routing finds the best price across venues and settles in under a second.', icon: <SmartRouteIcon />, tone: 'var(--ink)', image: IMAGES.laptop, span: 'c-5' },
  { title: 'Signals, not noise', body: 'AI-ranked market movers, sentiment and whale alerts delivered when they matter.', icon: <SignalIcon />, tone: '#fff', span: 'c-4', dark: true },
  { title: 'Earn while you hold', body: 'Put idle assets to work with vetted staking and yield strategies, all reported in one place.', icon: <YieldIcon />, tone: 'var(--ink)', image: IMAGES.coins, span: 'c-4' },
  { title: 'Deep analytics', body: 'Cost basis, P&L and tax-ready reports generated automatically.', icon: <LedgerRingIcon />, tone: '#fff', span: 'c-4', accent: true },
];


const PLANS = [
  { name: 'Explorer', monthly: 0, yearly: 0, desc: 'Everything you need to start tracking and trading.', features: ['Portfolio tracking for 3 wallets', 'Real-time prices on 120+ assets', 'Standard 0.25% trading fee', 'Email support'] },
  { name: 'Navigator', monthly: 14, yearly: 10, desc: 'For active traders who want an edge on every move.', tag: 'Most popular', features: ['Unlimited wallets & exchanges', 'AI signals & whale alerts', 'Reduced 0.10% trading fee', 'Tax-ready P&L reports', 'Priority 24/7 support'] },
  { name: 'Cartographer', monthly: 49, yearly: 39, desc: 'For funds, teams and high-volume desks.', features: ['Multi-user team workspaces', 'API & webhook access', '0.04% trading fee', 'Dedicated account manager', 'Custom reporting'] },
];

const SECURITY = [
  { title: '95% cold storage', body: 'The majority of customer funds are held offline in geographically distributed vaults.', icon: <FiLock /> },
  { title: 'Passkeys & 2FA', body: 'Phishing-resistant sign-in and withdrawal allow-lists keep your account yours.', icon: <FiKey /> },
  { title: 'Proof of reserves', body: 'Independently audited, published monthly, verifiable on-chain by anyone.', icon: <FiEye /> },
];

const QUOTES = [
  { text: 'Atlas finally put my wallets, exchange accounts and staking in one view. I check it more than my bank app.', name: 'Maya Okafor', role: 'Product Designer', avatar: IMAGES.avatar1 },
  { text: 'Order routing is genuinely fast. I moved my whole desk over after a week of side-by-side testing.', name: 'Daniel Reyes', role: 'Quant Trader', avatar: IMAGES.avatar3 },
  { text: 'The tax report alone saved me a weekend. Clean, accurate, and it just exports.', name: 'Lena Fischer', role: 'Founder, Northwind', avatar: IMAGES.avatar2 },
];

const FAQS = [
  { q: 'Is Atlas available in my country?', a: 'Atlas currently serves customers in 40+ countries across Europe, North America, Africa and Asia-Pacific. Availability of specific features such as staking can vary by region.' },
  { q: 'How are my funds protected?', a: 'We hold 95% of assets in cold storage, enforce passkeys or 2FA on every account, and publish an independently audited proof of reserves each month.' },
  { q: 'Can I connect an external wallet?', a: 'Yes. Atlas supports read-only connections to MetaMask, Ledger, Phantom, Trust Wallet and most EVM and Solana addresses, so you can track without moving funds.' },
  { q: 'What does it cost to trade?', a: 'Explorer accounts pay a flat 0.25% fee. Navigator lowers that to 0.10%, and Cartographer to 0.04%. There are no hidden spreads or deposit fees for bank transfers.' },
  { q: 'Can I cancel my plan anytime?', a: 'Absolutely. Plans are month-to-month or yearly and you can downgrade to Explorer at any time from Settings.' },
];

/* ───────────── Helpers ───────────── */

const fmtUsd = (n: number) =>
  n >= 1
    ? n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 })
    : `$${n.toFixed(4)}`;

const fmtCompact = (n: number) =>
  `$${Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(n)}`;

const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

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

const useScrolled = (offset = 12) => {
  const [y, setY] = useState(0);
  useEffect(() => {
    const onScroll = () => setY(window.scrollY);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return { scrolled: y > offset, y };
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


export const Nav: React.FC<{ active: SectionId | null; scrolled: boolean; onAuth: () => void; onPick?: (id: string) => void }> = ({ active, scrolled, onAuth, onPick }) => {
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
          Atlas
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
          <button className="lp-nav__login" style={{ background: 'none', border: 0 }} onClick={onAuth}>Log In</button>
          <button className="lp-btn lp-btn--dark lp-btn--sm" onClick={onAuth}>Sign Up</button>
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
                <span className="lp-logo" style={{ fontSize: 26 }}><img src={atlasLogo} alt="" style={{ width: 26, height: 26 }} />Atlas</span>
                <button className="lp-burger" style={{ display: 'inline-flex' }} aria-label="Close menu" onClick={() => setOpen(false)}><FiX size={20} /></button>
              </div>
              <div className="lp-drawer__links">
                {SECTIONS.map((s) => (
                  <button key={s.id} className={active === s.id ? 'is-active' : ''} onClick={() => go(s.id)}>{s.label}</button>
                ))}
                <button onClick={() => go('contact')}>Contact</button>
              </div>
              <div className="lp-drawer__cta">
                <button className="lp-btn lp-btn--outline lp-btn--sm lp-btn--block" onClick={onAuth}>Log In</button>
                <button className="lp-btn lp-btn--dark lp-btn--sm lp-btn--block" onClick={onAuth}>Sign Up</button>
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
          <span className="lp-statcard__num"><FiUsers />68K+</span>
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

const Hero: React.FC<{ onAuth: () => void; topCoin?: Coin }> = ({ onAuth, topCoin }) => (
  <section id="home" className="lp-hero">
    <div className="lp-container lp-hero__grid">
      <Collage topCoin={topCoin} />
      <div className="lp-hero__copy">
        <motion.h1 className="lp-hero__title" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}>
          Navigate Digital Wealth With Precision.
        </motion.h1>
        <motion.p className="lp-hero__lead" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.15 }}>
          Atlas brings every coin, wallet and exchange into one clear map, so you can track, trade and grow your assets with confidence.
        </motion.p>
        <motion.div className="lp-hero__cta" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.25 }}>
          <button className="lp-btn lp-btn--dark" onClick={() => scrollToId('contact')}>Get In Touch <FiArrowRight /></button>
          <button className="lp-btn lp-btn--ghost" onClick={onAuth}>Launch App <FiArrowRight /></button>
        </motion.div>
        <div className="lp-stats">
          {[
            { to: 120, suffix: '+', label: 'Assets Supported' },
            { to: 40, suffix: '+', label: 'Countries Served' },
            { to: 300, suffix: 'K+', label: 'Active Traders' },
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
        <p className="lp-sub">Built for people who want the full picture without ten open tabs. Fast, focused and designed to stay out of your way.</p>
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
                {['Whale alerts', 'Sentiment', 'Breakouts', 'News'].map((c) => <span key={c}>{c}</span>)}
              </div>
            )}
            {f.accent && <div className="lp-big-num">1-click</div>}
          </motion.article>
        ))}
      </div>
    </div>
  </section>
);

type MarketTab = 'top' | 'gainers' | 'losers';

const Markets: React.FC<{ coins: Coin[]; loading: boolean; live: boolean; onTrade: () => void }> = ({ coins, loading, live, onTrade }) => {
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
            <h2 className="lp-h2">Live prices, zero guesswork.</h2>
          </div>
          <p className="lp-sub">Real-time data on the assets that matter, refreshed every minute and ready to trade the moment you sign in.</p>
        </motion.div>

        <motion.div className="lp-markets" {...reveal}>
          <div className="lp-markets__bar">
            <div className="lp-tabs" role="tablist">
              {([['top', 'Top assets'], ['gainers', 'Gainers'], ['losers', 'Losers']] as [MarketTab, string][]).map(([k, l]) => (
                <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'is-active' : ''} onClick={() => setTab(k)}>{l}</button>
              ))}
            </div>
            <span className="lp-live">{live ? 'Live data' : 'Sample data'}</span>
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
                        <button className="lp-trade-link" style={{ background: 'none' }} onClick={onTrade}>Trade <FiArrowUpRight /></button>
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
        <h2 className="lp-h2">Three steps to your whole crypto map.</h2>
        <p className="lp-sub">Most people go from sign-up to their first trade in under five minutes. Here’s what that looks like.</p>
      </motion.div>
      <motion.div {...reveal}>
        <HowItWorksFlow />
      </motion.div>
    </div>
  </section>
);

const Pricing: React.FC<{ onAuth: () => void }> = ({ onAuth }) => {
  const [yearly, setYearly] = useState(true);
  return (
    <section id="pricing" className="lp-section">
      <Ghosts boxes={[{ right: '30%', top: 70, w: 72, h: 72 }, { right: '22%', top: 130, w: 120, h: 80, fill: true }, { left: '1%', bottom: 40, w: 150, h: 90 }, { left: '12%', bottom: 10, w: 56, h: 56 }]} />
      <div className="lp-container">
        <motion.div className="lp-head" {...reveal}>
          <div>
            <h2 className="lp-h2">Simple plans that scale with you.</h2>
          </div>
          <div className="lp-toggle" role="group" aria-label="Billing period">
            {[false, true].map((y) => (
              <button key={String(y)} className={yearly === y ? 'is-active' : ''} onClick={() => setYearly(y)} aria-pressed={yearly === y}>
                {yearly === y && <motion.span layoutId="bill-pill" className="lp-toggle__bg" transition={PILL_SPRING} />}
                <span>{y ? 'Yearly' : 'Monthly'}{y && <em>-25%</em>}</span>
              </button>
            ))}
          </div>
        </motion.div>
        <div className="lp-plans">
          {PLANS.map((p, i) => {
            const price = yearly ? p.yearly : p.monthly;
            const featured = Boolean(p.tag);
            return (
              <motion.div key={p.name} className={`lp-plan ${featured ? 'lp-plan--featured' : ''}`} {...reveal} transition={{ ...reveal.transition, delay: i * 0.08 }}>
                <div className="lp-plan__top">
                  <span className="lp-plan__name">{p.name}</span>
                  {p.tag && <span className="lp-plan__tag">{p.tag}</span>}
                </div>
                <div className="lp-plan__price">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span key={price} initial={{ y: -16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 16, opacity: 0 }} transition={{ duration: 0.25 }}>
                      ${price}
                    </motion.span>
                  </AnimatePresence>
                  <small>/ month{price > 0 && yearly ? ', billed yearly' : ''}</small>
                </div>
                <p className="lp-plan__desc">{p.desc}</p>
                <button className={`lp-btn lp-btn--block ${featured ? 'lp-btn--light' : 'lp-btn--dark'}`} onClick={onAuth}>
                  {price === 0 ? 'Start for free' : `Choose ${p.name}`} <FiArrowRight />
                </button>
                <ul>
                  {p.features.map((f) => <li key={f}><FiCheck />{f}</li>)}
                </ul>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

const Security: React.FC = () => (
  <section id="security" className="lp-section lp-section--soft">
    <Ghosts boxes={[{ right: '3%', top: 50, w: 110, h: 110 }, { right: '11.5%', top: 140, w: 60, h: 60 }, { left: '44%', bottom: 40, w: 90, h: 90 }]} />
    <div className="lp-container lp-sec">
      <motion.div className="lp-sec__visual" {...reveal}>
        <img src={IMAGES.bitcoin} alt="A Bitcoin coin in front of a trading screen" loading="lazy" />
        <div className="lp-sec__badge">
          <div><FiShield size={30} /></div>
          <div><b>SOC 2 Type II certified</b><span>Audited annually by an independent firm</span></div>
        </div>
      </motion.div>
      <motion.div {...reveal}>
        <h2 className="lp-h2">Your assets, protected at every layer.</h2>
        <p className="lp-sub">Security isn't a feature we bolted on. It's how Atlas is built, from cold storage to the way you sign in.</p>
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

const Testimonials: React.FC = () => (
  <section className="lp-section">
    <Ghosts boxes={[{ right: '5%', top: 110, w: 150, h: 100, fill: true }, { right: '16%', top: 70, w: 60, h: 60 }, { right: '2%', top: 60, w: 44, h: 44 }]} />
    <div className="lp-container">
      <motion.div className="lp-head" {...reveal}>
        <div>
          <h2 className="lp-h2">People who switched don't look back.</h2>
        </div>
      </motion.div>
      <div className="lp-quotes">
        {QUOTES.map((q, i) => (
          <motion.figure key={q.name} className="lp-quote" style={{ margin: 0 }} {...reveal} transition={{ ...reveal.transition, delay: i * 0.08 }}>
            <div className="lp-stars" aria-label="5 out of 5 stars">{Array.from({ length: 5 }).map((_, k) => <FiStar key={k} fill="currentColor" />)}</div>
            <p>"{q.text}"</p>
            <footer>
              <img src={q.avatar} alt="" loading="lazy" />
              <div><b>{q.name}</b><span>{q.role}</span></div>
            </footer>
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
          <p className="lp-sub">Can't find what you're looking for? Our team replies within a few hours.</p>
          <button className="lp-btn lp-btn--dark" style={{ marginTop: 32 }} onClick={() => scrollToId('contact')}>Contact support <FiArrowRight /></button>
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

type ContactForm = { name: string; email: string; topic: string; message: string };

const Contact: React.FC = () => {
  const [form, setForm] = useState<ContactForm>({ name: '', email: '', topic: 'General', message: '' });
  const [errors, setErrors] = useState<Partial<Record<keyof ContactForm, string>>>({});
  const [sending, setSending] = useState(false);

  const set = (k: keyof ContactForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!form.name.trim()) next.name = 'Please enter your name';
    if (!isEmail(form.email)) next.email = 'Please enter a valid email';
    if (form.message.trim().length < 10) next.message = 'Tell us a little more (10+ characters)';
    setErrors(next);
    if (Object.keys(next).length) return;
    setSending(true);
    await new Promise((r) => setTimeout(r, 900));
    setSending(false);
    setForm({ name: '', email: '', topic: 'General', message: '' });
    toast.success(`Thanks ${form.name.split(' ')[0]}! We'll be in touch shortly.`);
  };

  return (
    <section id="contact" className="lp-section" style={{ paddingBottom: 40 }}>
      <Ghosts boxes={[{ left: '1%', top: 40, w: 90, h: 90 }, { right: '2%', bottom: 0, w: 120, h: 80 }]} />
      <div className="lp-container">
        <motion.div className="lp-cta" {...reveal}>
          <div style={{ position: 'relative', zIndex: 1 }}>
            <h2 className="lp-h2">Let's map your next move.</h2>
            <p className="lp-sub">Questions about Atlas, partnerships or institutional accounts? Send us a note and a real person will reply.</p>
          </div>
          <form className="lp-form" onSubmit={submit} noValidate>
            <div className="lp-form__row">
              <div className={`lp-field ${errors.name ? 'has-error' : ''}`}>
                <label htmlFor="c-name">Name</label>
                <input id="c-name" value={form.name} onChange={set('name')} placeholder="Ada Lovelace" autoComplete="name" />
                {errors.name && <div className="lp-field__err">{errors.name}</div>}
              </div>
              <div className={`lp-field ${errors.email ? 'has-error' : ''}`}>
                <label htmlFor="c-email">Email</label>
                <input id="c-email" type="email" value={form.email} onChange={set('email')} placeholder="you@example.com" autoComplete="email" />
                {errors.email && <div className="lp-field__err">{errors.email}</div>}
              </div>
            </div>
            <div className="lp-field">
              <label htmlFor="c-topic">Topic</label>
              <select id="c-topic" value={form.topic} onChange={set('topic')}>
                {['General', 'Support', 'Partnerships', 'Institutional'].map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className={`lp-field ${errors.message ? 'has-error' : ''}`}>
              <label htmlFor="c-msg">Message</label>
              <textarea id="c-msg" value={form.message} onChange={set('message')} placeholder="How can we help?" />
              {errors.message && <div className="lp-field__err">{errors.message}</div>}
            </div>
            <button type="submit" className="lp-btn lp-btn--light lp-btn--block" disabled={sending} style={{ opacity: sending ? 0.7 : 1 }}>
              {sending ? 'Sending…' : <>Send message <FiArrowRight /></>}
            </button>
          </form>
        </motion.div>
      </div>
    </section>
  );
};

export const Footer: React.FC<{ onAuth: () => void }> = ({ onAuth }) => {
  const [email, setEmail] = useState('');
  const goSection = useSectionNav();
  const shareUrl = encodeURIComponent(window.location.origin);
  const shareText = encodeURIComponent('Atlas: every coin, wallet and exchange on one clear map.');
  const subscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEmail(email)) {
      toast.error('Please enter a valid email address');
      return;
    }
    setEmail('');
    toast.success("You're on the list. Welcome aboard!");
  };

  return (
    <footer className="lp-footer">
      <div className="lp-container">
        <div className="lp-footer__grid">
          <div>
            <span className="lp-logo"><img src={atlasLogo} alt="" />Atlas</span>
            <p className="lp-sub" style={{ fontSize: 17, marginTop: 16 }}>Market notes, product updates and the occasional alpha. Once a week, never spam.</p>
            <form className="lp-news" onSubmit={subscribe}>
              <input type="email" aria-label="Email address" placeholder="Your email" value={email} onChange={(e) => setEmail(e.target.value)} />
              <button type="submit" className="lp-btn lp-btn--dark lp-btn--sm">Subscribe</button>
            </form>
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
              <li><button onClick={onAuth}>Dashboard</button></li>
              <li><Link to="/portfolio">Wallet</Link></li>
              <li><Link to="/trade">Trade</Link></li>
              <li><Link to="/exchange">Exchange</Link></li>
              <li><Link to="/withdraw?tab=deposit">Deposit</Link></li>
            </ul>
          </div>
          <div>
            <h5>Company</h5>
            <ul>
              <li><button onClick={() => goSection('contact')}>Contact</button></li>
              <li><Link to="/careers">Careers</Link></li>
              <li><Link to="/help">Help center</Link></li>
              <li><Link to="/privacy">Privacy</Link></li>
              <li><Link to="/terms">Terms</Link></li>
            </ul>
          </div>
        </div>
        <div className="lp-footer__bottom">
          <span>© {new Date().getFullYear()} Atlas. All rights reserved.</span>
          <div className="lp-socials">
            <a href={`https://x.com/intent/post?text=${shareText}&url=${shareUrl}`} target="_blank" rel="noopener noreferrer" aria-label="Share Atlas on X"><FiTwitter size={18} /></a>
            <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`} target="_blank" rel="noopener noreferrer" aria-label="Share Atlas on LinkedIn"><FiLinkedin size={18} /></a>
            <a href="https://github.com/brendanmebson/Atlas" target="_blank" rel="noopener noreferrer" aria-label="Atlas on GitHub"><FiGithub size={18} /></a>
          </div>
        </div>
        <div className="lp-wordmark" aria-hidden="true">Atlas</div>
      </div>
    </footer>
  );
};

/* ───────────── Page ───────────── */

const Landing: React.FC = () => {
  const navigate = useNavigate();
  const [active, lockTo] = useActiveSection();
  const { scrolled, y } = useScrolled();
  const { coins, loading, live } = useMarkets();
  const goApp = useCallback(() => navigate('/dashboard'), [navigate]);
  const goTrade = useCallback(() => navigate('/trade'), [navigate]);

  useEffect(() => {
    const prev = document.title;
    document.title = 'Atlas | Navigate Digital Wealth';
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
        <Nav active={active} scrolled={scrolled} onAuth={goApp} onPick={lockTo} />
        <main>
          <Hero onAuth={goApp} topCoin={coins[0]} />
          <Ticker coins={coins} />
          <Features />
          <Markets coins={coins} loading={loading} live={live} onTrade={goTrade} />
          <HowItWorks />
          <Pricing onAuth={goApp} />
          <Security />
          <Testimonials />
          <Faq />
          <Contact />
        </main>
        <Footer onAuth={goApp} />
        <AnimatePresence>
          {y > 900 && (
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
