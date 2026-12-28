import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiArrowRight, FiPieChart, FiPlus, FiSearch, FiShield, FiTrendingUp, FiUser } from 'react-icons/fi';
import InfoLayout from './InfoLayout';

const REPO_URL = 'https://github.com/brendanmebson/Atlas';

type Cat = 'start' | 'tracker' | 'data' | 'prices';
type Article = { cat: Cat; q: string; a: string };

const CATS: { id: Cat; label: string; icon: React.ReactNode; blurb: string }[] = [
  { id: 'start', label: 'Getting started', icon: <FiUser />, blurb: 'Setup and first steps' },
  { id: 'tracker', label: 'Using the tracker', icon: <FiPieChart />, blurb: 'Entries, holdings and gains' },
  { id: 'data', label: 'Your data', icon: <FiShield />, blurb: 'Storage, backups and privacy' },
  { id: 'prices', label: 'Prices', icon: <FiTrendingUp />, blurb: 'Where prices come from' },
];

const ARTICLES: Article[] = [
  { cat: 'start', q: 'Do I need an account?', a: 'No. The tracker and free tools work without one. Sign up if you want your entries synced across devices or Pro tools on any device.' },
  { cat: 'start', q: 'How do I sign up or log in?', a: 'Use Sign up or Log in in the top bar on the website, or in the sidebar of the app. Sign-up sends a confirmation email, and you need to click the link before you can log in.' },
  { cat: 'start', q: 'How do I add my first holding?', a: 'Open the Tracker, pick a coin, choose Buy, enter the amount and price, then press Add. The price fills in with the current market price, so change it to what you actually paid.' },
  { cat: 'tracker', q: 'What do the summary numbers mean?', a: 'Total value is what your holdings are worth now. Cost basis is what you paid for what you still hold. Unrealized P&L is the difference between the two. Realized P&L is profit or loss locked in by sales.' },
  { cat: 'tracker', q: 'How are sales handled?', a: 'Meridianfi uses average cost. A sale is measured against your average cost per coin, and you cannot sell more than you hold.' },
  { cat: 'tracker', q: 'Can I edit an entry?', a: 'Not yet. You can delete an entry from the history and add a corrected one.' },
  { cat: 'data', q: 'Where is my data stored?', a: 'Without an account, entries are kept in your browser’s local storage on this device. With an account, they are also saved to our database at Supabase.' },
  { cat: 'data', q: 'Will my data follow me to another device?', a: 'Only if you are signed in. Log in on the other device and your entries sync to it. Without an account, another device or browser starts empty.' },
  { cat: 'data', q: 'What happens if I clear my browser data?', a: 'Entries saved only in that browser are deleted. If you have an account, they are still there and sync back when you log in.' },
  { cat: 'prices', q: 'Where do prices come from?', a: 'CoinGecko’s public market data. While the page is open, Meridianfi asks for new prices about once a minute.' },
  { cat: 'prices', q: 'Why does my price differ from my exchange?', a: 'Prices are averages from CoinGecko and can lag behind the market. Your exchange shows its own price, which can be different.' },
  { cat: 'prices', q: 'The page says prices are unavailable. What now?', a: 'CoinGecko may be rate-limited or offline. The tracker keeps your entries and retries about every minute. You can also press Retry on the warning.' },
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

  const query = q.trim();
  const list = useMemo(() => ARTICLES.filter((a) =>
    (!cat || a.cat === cat) && (!query || `${a.q} ${a.a}`.toLowerCase().includes(query.toLowerCase()))), [cat, query]);

  return (
    <InfoLayout
      title="Help center"
      crumb="Help center"
      heading="How can we help?"
      lead="Answers about the tracker, your data and prices."
      meta={
        <div className="lp-search-big" style={{ marginTop: 4, width: '100%' }}>
          <FiSearch size={22} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search for answers, e.g. prices" aria-label="Search help articles" />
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
                        <p className="lp-faq__a">{query ? highlight(a.a, query) : a.a}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
            {!list.length && <div className="lp-notice">No articles match that search. Try different words, or open an issue on GitHub.</div>}
          </div>
        </div>
      </section>

      <section className="lp-section lp-section--soft" id="support">
        <div className="lp-container lp-help-cta">
          <div>
            <h2 className="lp-h2">Still stuck?</h2>
            <p className="lp-sub">Open an issue on GitHub. Describe what you tried and what happened, and the maintainer can look at it there.</p>
          </div>
          <a className="lp-btn lp-btn--dark" href={`${REPO_URL}/issues`} target="_blank" rel="noopener noreferrer" style={{ justifySelf: 'start' }}>
            Open an issue on GitHub <FiArrowRight />
          </a>
        </div>
      </section>
    </InfoLayout>
  );
};

export default Help;
