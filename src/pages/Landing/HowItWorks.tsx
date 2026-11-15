import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView } from 'framer-motion';
import { FiArrowRight, FiCheck, FiKey, FiLink } from 'react-icons/fi';
import atlasLogo from '../../assets/atlas-dark.png';

const STEP_MS = 6500;
const BTC_ICON = 'https://coin-images.coingecko.com/coins/images/1/large/bitcoin.png';
const SPRING = { type: 'spring', bounce: 0.22, duration: 0.6 } as const;

const STEPS = [
  { title: 'Create your account', body: 'Sign up with your email or a passkey. Identity checks happen in the app and usually clear in about two minutes.', meta: '~2 min' },
  { title: 'Connect what you own', body: 'Link wallets and exchanges read-only, or deposit by bank transfer. Atlas pulls it all into one live balance.', meta: '~1 min' },
  { title: 'Make your first move', body: 'Buy, swap or set a price alert from the same screen, with fees shown before you confirm.', meta: '~30 sec' },
];

/* ───────────── Dynamic Island ───────────── */

type Island = { icon: React.ReactNode; title: string; detail: string; tone?: string } | null;
type ScreenProps = { setIsland: (i: Island) => void };

const DynamicIsland: React.FC<{ island: Island }> = ({ island }) => (
  <motion.div
    className="lp-island"
    initial={false}
    animate={island ? { width: 244, height: 64, borderRadius: 32 } : { width: 112, height: 33, borderRadius: 20 }}
    transition={SPRING}
  >
    <span className="lp-island__cam" aria-hidden="true" />
    <AnimatePresence>
      {island && (
        <motion.div
          key={island.title}
          className="lp-island__live"
          initial={{ opacity: 0, filter: 'blur(6px)' }}
          animate={{ opacity: 1, filter: 'blur(0px)' }}
          exit={{ opacity: 0, filter: 'blur(6px)' }}
          transition={{ duration: 0.3, delay: 0.12 }}
        >
          <span className="lp-island__icon" style={{ background: island.tone ?? '#16a34a' }}>{island.icon}</span>
          <span className="lp-island__txt"><b>{island.title}</b><small>{island.detail}</small></span>
        </motion.div>
      )}
    </AnimatePresence>
  </motion.div>
);

const StatusBar: React.FC<{ hidden: boolean }> = ({ hidden }) => (
  <div className="lp-status" style={{ opacity: hidden ? 0 : 1 }} aria-hidden="true">
    <span className="lp-status__time">9:41</span>
    <span className="lp-status__icons">
      <svg width="18" height="12" viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5.5" width="3" height="6.5" rx="1" /><rect x="10" y="3" width="3" height="9" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" /></svg>
      <svg width="16" height="12" viewBox="0 0 16 12"><path d="M8 12l2.4-2.9a3.6 3.6 0 0 0-4.8 0L8 12zM3.4 6.5l1.5 1.8a4.9 4.9 0 0 1 6.2 0l1.5-1.8a7.3 7.3 0 0 0-9.2 0zM.4 2.9l1.5 1.8a9.6 9.6 0 0 1 12.2 0l1.5-1.8A11.9 11.9 0 0 0 .4 2.9z" /></svg>
      <span className="lp-status__batt"><i /></span>
    </span>
  </div>
);

const Phone: React.FC<{ island: Island; children: React.ReactNode }> = ({ island, children }) => (
  <div className="lp-phone" role="img" aria-label="Atlas app on an iPhone">
    <span className="lp-phone__btn lp-phone__btn--action" />
    <span className="lp-phone__btn lp-phone__btn--up" />
    <span className="lp-phone__btn lp-phone__btn--down" />
    <span className="lp-phone__btn lp-phone__btn--power" />
    <div className="lp-phone__screen">
      <StatusBar hidden={!!island} />
      <DynamicIsland island={island} />
      <div className="lp-phone__app">{children}</div>
      <span className="lp-phone__home" />
    </div>
  </div>
);

/* ───────────── Screen 1: sign-up ───────────── */

const EMAIL = 'jordan@atlas.app';

const SignupScreen: React.FC<ScreenProps> = ({ setIsland }) => {
  const [typed, setTyped] = useState('');
  const [pressed, setPressed] = useState(false);
  const done = typed.length === EMAIL.length;

  useEffect(() => {
    let i = 0;
    const t = window.setInterval(() => {
      i += 1;
      setTyped(EMAIL.slice(0, i));
      if (i >= EMAIL.length) window.clearInterval(t);
    }, 80);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    if (!done) return;
    const a = window.setTimeout(() => setPressed(true), 600);
    const b = window.setTimeout(() => setIsland({ icon: <FiCheck />, title: 'Identity verified', detail: 'You’re ready to go' }), 1300);
    return () => { window.clearTimeout(a); window.clearTimeout(b); };
  }, [done, setIsland]);

  return (
    <div className="lp-scr">
      <div className="lp-scr__brand"><img src={atlasLogo} alt="" />Atlas</div>
      <h4 className="lp-scr__h">Create your<br />account</h4>
      <p className="lp-scr__p">Takes about two minutes.</p>
      <label className="lp-scr__label">Email</label>
      <div className="lp-scr__input">{typed}{!pressed && <span className="lp-caret" />}</div>
      <motion.div className={`lp-scr__btn ${done ? 'is-ready' : ''}`} animate={pressed ? { scale: [1, 0.95, 1] } : {}} transition={{ duration: 0.3 }}>
        {pressed ? <><FiCheck /> Verified</> : <><FiKey /> Continue with passkey</>}
      </motion.div>
      <p className="lp-scr__muted">or use a password instead</p>
    </div>
  );
};

/* ───────────── Screen 2: connect ───────────── */

const SOURCES = [
  { name: 'Hardware wallet', mono: 'HW', tone: '#f4c53d', ink: true, value: 21840 },
  { name: 'Browser wallet', mono: 'BW', tone: '#6c63f6', value: 9612 },
  { name: 'Exchange account', mono: 'EX', tone: '#2348e8', value: 6810 },
  { name: 'Bank transfer', mono: '$', tone: '#0d0d10', value: 3254 },
];

const ConnectScreen: React.FC<ScreenProps> = ({ setIsland }) => {
  const [connected, setConnected] = useState(0);
  const [total, setTotal] = useState(0);
  const totalRef = useRef(0);
  const target = SOURCES.slice(0, connected).reduce((s, x) => s + x.value, 0);

  useEffect(() => {
    const timers = SOURCES.map((_, i) => window.setTimeout(() => setConnected(i + 1), 600 + i * 850));
    timers.push(window.setTimeout(() => setIsland({ icon: <FiLink />, title: '4 sources linked', detail: 'Net worth updated', tone: '#2348e8' }), 600 + SOURCES.length * 850 + 200));
    return () => timers.forEach(window.clearTimeout);
  }, [setIsland]);

  useEffect(() => {
    let raf = 0;
    const from = totalRef.current;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 650);
      const v = Math.round(from + (target - from) * (1 - Math.pow(1 - p, 3)));
      totalRef.current = v;
      setTotal(v);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  return (
    <div className="lp-scr">
      <p className="lp-scr__p" style={{ marginTop: 6 }}>Net worth</p>
      <div className="lp-scr__big">${total.toLocaleString('en-US')}</div>
      <div className="lp-scr__bar"><motion.span animate={{ width: `${(connected / SOURCES.length) * 100}%` }} transition={SPRING} /></div>
      <div className="lp-scr__section">Sources · {connected}/{SOURCES.length}</div>
      <div className="lp-scr__list">
        {SOURCES.map((s, i) => {
          const on = i < connected;
          return (
            <motion.div key={s.name} className={`lp-scr__row ${on ? 'is-on' : ''}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 * i, duration: 0.35 }}>
              <span className="lp-scr__mono" style={{ background: s.tone, color: s.ink ? '#0d0d10' : '#fff' }}>{s.mono}</span>
              <span className="lp-scr__rowtxt"><b>{s.name}</b><small>{on ? `$${s.value.toLocaleString('en-US')}` : 'Connecting…'}</small></span>
              <span className="lp-scr__state">{on ? <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={SPRING}><FiCheck /></motion.span> : <i className="lp-spin lp-spin--dark" />}</span>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

/* ───────────── Screen 3: trade ───────────── */

const CHART = 'M0 62 C 10 58, 16 66, 24 54 S 38 40, 46 46 S 60 30, 68 34 S 82 14, 90 18 S 98 8, 100 6';

const TradeScreen: React.FC<ScreenProps> = ({ setIsland }) => {
  const [bought, setBought] = useState(false);
  useEffect(() => {
    const a = window.setTimeout(() => setBought(true), 2300);
    const b = window.setTimeout(() => setIsland({ icon: <img src={BTC_ICON} alt="" />, title: 'Bought 0.00389 BTC', detail: '$250.00 · Order filled', tone: '#f7931a' }), 2700);
    return () => { window.clearTimeout(a); window.clearTimeout(b); };
  }, [setIsland]);

  return (
    <div className="lp-scr">
      <div className="lp-scr__coin">
        <img src={BTC_ICON} alt="" />
        <span><b>Bitcoin</b><small>BTC</small></span>
        <span className="lp-mock__up">+2.84%</span>
      </div>
      <div className="lp-scr__big">$64,218.40</div>
      <svg viewBox="0 0 100 70" className="lp-scr__chart" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="lp-phone-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#16a34a" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#16a34a" stopOpacity="0" />
          </linearGradient>
        </defs>
        <motion.path d={`${CHART} L 100 70 L 0 70 Z`} fill="url(#lp-phone-fill)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8, duration: 0.6 }} />
        <motion.path d={CHART} fill="none" stroke="#16a34a" strokeWidth={2.2} vectorEffect="non-scaling-stroke" strokeLinecap="round"
          initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }} />
      </svg>
      <div className="lp-scr__ranges">{['1D', '1W', '1M', '1Y'].map((r) => <span key={r} className={r === '1W' ? 'is-on' : ''}>{r}</span>)}</div>
      <div className="lp-scr__seg"><span className="is-on">Buy</span><span>Sell</span></div>
      <div className="lp-scr__kv"><span>Amount</span><b>$250.00</b></div>
      <div className="lp-scr__kv"><span>Fee</span><b>$0.25</b></div>
      <motion.div className="lp-scr__btn is-ready" animate={bought ? { scale: [1, 0.95, 1] } : {}} transition={{ duration: 0.3 }}>
        {bought ? <><FiCheck /> Order filled</> : <>Buy BTC <FiArrowRight /></>}
      </motion.div>
    </div>
  );
};

const SCREENS = [SignupScreen, ConnectScreen, TradeScreen];

/* ───────────── Section ───────────── */

const HowItWorks: React.FC = () => {
  const [active, setActive] = useState(0);
  const [cycle, setCycle] = useState(0);
  const [island, setIslandState] = useState<Island>(null);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: '-20% 0px -20% 0px' });
  const Screen = SCREENS[active];
  const setIsland = useCallback((i: Island) => setIslandState(i), []);

  const go = (i: number) => { setIslandState(null); setActive(i); setCycle((c) => c + 1); };
  const next = () => go((active + 1) % STEPS.length);

  return (
    <div className="lp-how" ref={ref}>
      <div className="lp-how__steps" role="tablist" aria-label="How Atlas works">
        {STEPS.map((s, i) => {
          const on = i === active;
          return (
            <div key={s.title} className={`lp-how__step ${on ? 'is-active' : ''} ${i < active ? 'is-done' : ''}`}>
              <button role="tab" aria-selected={on} aria-controls="lp-how-stage" onClick={() => go(i)} className="lp-how__btn">
                <span className="lp-how__node">{i < active ? <FiCheck /> : `0${i + 1}`}</span>
                <span className="lp-how__title"><b>{s.title}</b><small>{s.meta}</small></span>
              </button>
              <AnimatePresence initial={false}>
                {on && (
                  <motion.div className="lp-how__body" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
                    <p>{s.body}</p>
                    <div className="lp-how__bar">
                      {inView ? (
                        <motion.span key={`${cycle}-${i}`} initial={{ width: '0%' }} animate={{ width: '100%' }} transition={{ duration: STEP_MS / 1000, ease: 'linear' }} onAnimationComplete={next} />
                      ) : <span style={{ width: '0%' }} />}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      <div className="lp-how__stage" id="lp-how-stage" role="tabpanel" aria-label={STEPS[active].title}>
        <div className="lp-how__grid" aria-hidden="true">
          <i style={{ left: '6%', top: '8%', width: 90, height: 90 }} />
          <i style={{ right: '8%', top: '6%', width: 54, height: 54 }} />
          <i style={{ right: '4%', bottom: '10%', width: 120, height: 80 }} />
          <i style={{ left: '10%', bottom: '6%', width: 48, height: 48 }} />
        </div>
        <Phone island={island}>
          <AnimatePresence initial={false}>
            <motion.div key={`${active}-${cycle}`} className="lp-phone__page" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}>
              <Screen setIsland={setIsland} />
            </motion.div>
          </AnimatePresence>
        </Phone>
      </div>
    </div>
  );
};

export default HowItWorks;
