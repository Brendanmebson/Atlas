import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { FiArrowRight, FiCreditCard, FiPlus, FiSearch, FiShield, FiTrendingUp, FiUser } from 'react-icons/fi';
import { LedgerRingIcon } from '../Landing/FeatureIcons';
import InfoLayout from './InfoLayout';

type Cat = 'start' | 'account' | 'transfers' | 'trading' | 'fees';
type Article = { cat: Cat; q: string; a: React.ReactNode; text: string };

const CATS: { id: Cat; label: string; icon: React.ReactNode; blurb: string }[] = [
  { id: 'start', label: 'Getting started', icon: <FiUser />, blurb: 'Sign up and first steps' },
  { id: 'account', label: 'Account & security', icon: <FiShield />, blurb: '2FA, passkeys, devices' },
  { id: 'transfers', label: 'Deposits & withdrawals', icon: <FiCreditCard />, blurb: 'Moving money in and out' },
  { id: 'trading', label: 'Trading', icon: <FiTrendingUp />, blurb: 'Orders, swaps and alerts' },
  { id: 'fees', label: 'Fees & plans', icon: <LedgerRingIcon />, blurb: 'What things cost' },
];

const art = (cat: Cat, q: string, text: string, a?: React.ReactNode): Article => ({ cat, q, text, a: a ?? text });

const ARTICLES: Article[] = [
  art('start', 'How do I create an Atlas account?', 'Tap Sign Up on the homepage, enter your email and choose a password or passkey. Verification takes a couple of minutes and is fully digital.'),
  art('start', 'Which countries is Atlas available in?', 'Atlas serves customers in 40+ countries across Europe, North America, Africa and Asia-Pacific. Some features like staking vary by region.'),
  art('start', 'How do I connect an external wallet?', 'Open Wallet and choose Deposit to get an address, or link MetaMask, Ledger, Phantom and most EVM or Solana addresses read-only to track them without moving funds.',
    <>Open <Link to="/withdraw?tab=deposit">Deposit</Link> to get an address, or link MetaMask, Ledger, Phantom and most EVM or Solana addresses read-only to track them without moving funds.</>),
  art('account', 'How do I turn on two-factor authentication?', 'Go to Account, then Security, and switch on Two-factor authentication. We recommend adding a passkey as well for phishing-resistant sign-in.',
    <>Go to <Link to="/security">Account → Security</Link> and switch on Two-factor authentication. We recommend adding a passkey as well for phishing-resistant sign-in.</>),
  art('account', 'I see a sign-in I don’t recognise. What should I do?', 'Open Security, sign out the unknown device, change your password and make sure two-factor authentication is on. Then contact support so we can review the activity.',
    <>Open <Link to="/security">Security</Link>, sign out the unknown device, change your password and make sure two-factor authentication is on. Then contact support below so we can review the activity.</>),
  art('account', 'How do I change my email or phone number?', 'Edit them in Account under Personal info and save. We’ll confirm the change by email.',
    <>Edit them in <Link to="/profile">Account → Personal info</Link> and save. We’ll confirm the change by email.</>),
  art('transfers', 'How long do withdrawals take?', 'Crypto withdrawals arrive in seconds to about 30 minutes depending on the network. Bank transfers usually land within one business day.'),
  art('transfers', 'I sent funds on the wrong network. Can I get them back?', 'Sometimes. Contact support with the transaction hash. Recovery isn’t always possible, which is why Atlas shows the supported network next to every deposit address.'),
  art('transfers', 'What is the withdrawal allow-list?', 'When it’s on, you can only withdraw to addresses you’ve approved, and new addresses are held for 24 hours before first use.'),
  art('trading', 'What’s the difference between market and limit orders?', 'A market order fills straight away at the best available price. A limit order waits until the price reaches the level you set, and you can cancel it at any time.',
    <>A market order fills straight away at the best available price. A limit order waits until the price reaches the level you set, and you can cancel it any time from <Link to="/trade">Trade</Link>.</>),
  art('trading', 'How do price alerts work?', 'Create an alert in Notifications with a coin and a target price. We’ll notify you as soon as the live price crosses it.',
    <>Create an alert in <Link to="/notifications">Notifications</Link> with a coin and a target price. We’ll notify you as soon as the live price crosses it.</>),
  art('trading', 'What is slippage tolerance?', 'It’s how far the final price of a swap can move from the quote before the swap is cancelled. 0.5% suits most swaps; raise it for very volatile assets.'),
  art('fees', 'How much does trading cost?', 'Explorer accounts pay 0.25% per trade, Navigator 0.10% and Cartographer 0.04%. There are no hidden spreads.',
    <>Explorer accounts pay 0.25% per trade, Navigator 0.10% and Cartographer 0.04%. See <Link to="/#pricing">pricing</Link> for the full comparison.</>),
  art('fees', 'Are deposits free?', 'Crypto deposits and bank transfers in are free. Card deposits carry a 1.5% processing fee.'),
  art('fees', 'Can I cancel my plan?', 'Yes. Plans are monthly or yearly and you can downgrade to Explorer at any time from Settings.'),
];

const highlight = (text: string, q: string) => {
  if (!q) return text;
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return text;
  return <>{text.slice(0, i)}<mark className="lp-mark">{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>;
};

const Help: React.FC = () => {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<Cat | null>(null);
  const [open, setOpen] = useState<string | null>(ARTICLES[0].q);
  const [form, setForm] = useState({ email: '', topic: 'Account & security', message: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const query = q.trim();
  const list = useMemo(() => ARTICLES.filter((a) =>
    (!cat || a.cat === cat) && (!query || `${a.q} ${a.text}`.toLowerCase().includes(query.toLowerCase()))), [cat, query]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email)) next.email = 'Enter a valid email';
    if (form.message.trim().length < 15) next.message = 'Tell us a bit more (15+ characters)';
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    await new Promise((r) => setTimeout(r, 900));
    setBusy(false);
    const ticket = `ATL-${Math.floor(100000 + Math.random() * 900000)}`;
    setForm({ email: '', topic: form.topic, message: '' });
    toast.success(`Request ${ticket} received. We’ll reply by email.`);
  };

  return (
    <InfoLayout
      title="Help center"
      crumb="Help center"
      heading="How can we help?"
      lead="Answers to the most common questions, and a real person when you need one."
      meta={
        <div className="lp-search-big" style={{ marginTop: 4, width: '100%' }}>
          <FiSearch size={22} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search for answers, e.g. withdrawal" aria-label="Search help articles" />
        </div>
      }
    >
      <section className="lp-section" style={{ paddingTop: 20 }}>
        <div className="lp-container">
          <div className="lp-cats">
            {CATS.map((c) => (
              <button key={c.id} className={`lp-cat ${cat === c.id ? 'is-active' : ''}`} onClick={() => setCat(cat === c.id ? null : c.id)} aria-pressed={cat === c.id}>
                {c.icon}
                <span><b>{c.label}</b><small>{c.blurb}</small></span>
              </button>
            ))}
          </div>

          <p className="lp-results" aria-live="polite">
            {list.length} {list.length === 1 ? 'article' : 'articles'}{cat ? ` in ${CATS.find((c) => c.id === cat)?.label}` : ''}{query ? ` matching “${query}”` : ''}
            {(cat || query) && <> · <button className="lp-btn lp-btn--ghost" style={{ height: 'auto', padding: 0, fontSize: 15, display: 'inline' }} onClick={() => { setCat(null); setQ(''); }}>Clear</button></>}
          </p>

          <div className="lp-faq__list">
            {list.map((a) => {
              const isOpen = open === a.q || !!query;
              return (
                <div key={a.q} className={`lp-faq__item ${isOpen ? 'is-open' : ''}`}>
                  <button className="lp-faq__q" aria-expanded={isOpen} onClick={() => setOpen(open === a.q ? null : a.q)}>
                    <span>{highlight(a.q, query)}</span><span><FiPlus /></span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3 }} style={{ overflow: 'hidden' }}>
                        <p className="lp-faq__a">{query ? highlight(a.text, query) : a.a}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
            {!list.length && <div className="lp-notice">No articles match that search. Try different words, or send us a message below.</div>}
          </div>
        </div>
      </section>

      <section className="lp-section lp-section--soft" id="support">
        <div className="lp-container lp-help-cta">
          <div>
            <h2 className="lp-h2">Still stuck?</h2>
            <p className="lp-sub">Send us a message and a real person will reply by email, usually within a few hours.</p>
          </div>
          <form className="ax-form" onSubmit={submit} noValidate style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 28, padding: 28 }}>
            <div className={`ax-field ${errors.email ? 'has-error' : ''}`}><label htmlFor="h-email">Email</label><input id="h-email" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />{errors.email && <span className="ax-field__err">{errors.email}</span>}</div>
            <div className="ax-field"><label htmlFor="h-topic">Topic</label><select id="h-topic" value={form.topic} onChange={(e) => setForm((f) => ({ ...f, topic: e.target.value }))}>{CATS.map((c) => <option key={c.id}>{c.label}</option>)}</select></div>
            <div className={`ax-field ${errors.message ? 'has-error' : ''}`}><label htmlFor="h-msg">Message</label><textarea id="h-msg" value={form.message} onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))} placeholder="What’s going on?" />{errors.message && <span className="ax-field__err">{errors.message}</span>}</div>
            <button type="submit" className="ax-btn ax-btn--dark ax-btn--block" style={{ height: 52 }} disabled={busy}>{busy ? 'Sending…' : <>Send message <FiArrowRight className="ax-arrow" /></>}</button>
          </form>
        </div>
      </section>
    </InfoLayout>
  );
};

export default Help;
