import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiInfo, FiPrinter } from 'react-icons/fi';
import InfoLayout from './InfoLayout';

type Section = { id: string; title: string; body: React.ReactNode };
type Doc = { title: string; heading: string; lead: string; updated: string; sections: Section[] };

const REPO_URL = 'https://github.com/brendanmebson/Atlas';
const UPDATED = 'December 10, 2026';

const PRIVACY: Doc = {
  title: 'Privacy policy',
  heading: 'Your data, and where it lives.',
  lead: 'What the tracker stores on your device, what an account adds, and what you control.',
  updated: UPDATED,
  sections: [
    { id: 'collect', title: 'What we collect', body: <>
      <p>Accounts are optional. If you sign up, we collect the email address and password you choose, which are handled by Supabase Auth. We do not ask for your name.</p>
      <p>The tracker stores the entries you add (coin, buy or sell, amount, price and date). Without an account, entries stay in your browser’s local storage on your device. With an account, your entries are also saved to your account so they sync across your devices.</p>
      <p>When you buy Pro, we record the payment reference and the access expiry date against your account. We do not store your card or bank details.</p>
    </> },
    { id: 'prices', title: 'Price requests', body: <>
      <p>To show prices, your browser requests market data from CoinGecko’s public API. Those requests contain only the coin and currency being asked for. Your entries are not sent with them.</p>
    </> },
    { id: 'hosting', title: 'Hosting and logs', body: <>
      <p>The site and its server functions are run by a hosting provider, which may keep standard server logs such as IP address and browser type for security and reliability. Those logs are kept by the host and are not linked to your tracker entries.</p>
    </> },
    { id: 'share', title: 'Who we share it with', body: <>
      <p>We do not sell your data. The services Meridianfi relies on each handle part of it under their own privacy policies:</p>
      <ul>
        <li><strong>Supabase</strong> stores your account and, if you use sync, your tracker entries and Pro record.</li>
        <li><strong>Paystack</strong> processes Pro payments. It handles your payment details, not Meridianfi.</li>
        <li><strong>CoinGecko</strong> receives price requests, which contain only the coin and currency asked for.</li>
      </ul>
    </> },
    { id: 'storage', title: 'Cookies and storage', body: <>
      <p>Meridianfi uses local storage to remember your entries, theme and any Pro payment that is still being confirmed. When you are signed in, your browser also keeps a session token so you stay logged in. Meridianfi does not set tracking cookies.</p>
    </> },
    { id: 'control', title: 'Your control', body: <>
      <p>You can delete individual entries from the tracker’s history, and sign out at any time. Clearing this site’s data in your browser removes what is stored on that device, but not what is saved to your account. To delete your account, use Delete account on the Home page. This removes your account, the entries synced to it and your Pro access. Payment records are kept by Paystack under its own rules.</p>
    </> },
    { id: 'changes', title: 'Changes to this policy', body: <>
      <p>If this policy changes, the date at the top changes with it.</p>
    </> },
    { id: 'contact', title: 'Contact us', body: <>
      <p>Questions about this policy? Open an issue on <a href={`${REPO_URL}/issues`} target="_blank" rel="noopener noreferrer">GitHub</a>.</p>
    </> },
  ],
};

const TERMS: Doc = {
  title: 'Terms of service',
  heading: 'The rules of the road.',
  lead: 'The terms for using the Meridianfi tracker and its website.',
  updated: UPDATED,
  sections: [
    { id: 'scope', title: 'What Meridianfi is', body: <>
      <p>Meridianfi is a portfolio tracker and market information tool. It does not buy, sell or move digital assets, and it is not a broker, exchange or wallet.</p>
    </> },
    { id: 'entries', title: 'Your entries', body: <>
      <p>You are responsible for the entries you make. Meridianfi calculates totals, averages and profit or loss from them, so wrong entries give wrong results.</p>
    </> },
    { id: 'prices', title: 'Prices', body: <>
      <p>Prices come from third-party sources and can be delayed, incomplete or wrong. Do not rely on them alone for trading or tax decisions.</p>
    </> },
    { id: 'pro', title: 'Pro access and payments', body: <>
      <p>Pro is a one-year pass to the Pro tools, paid once through Paystack. Paystack handles your payment details, and Meridianfi does not see or store them.</p>
      <p>Access starts when our server confirms with Paystack that the payment succeeded. It lasts for one year from that point and is linked to your account, so it works on any device while you are signed in. Pro access requires an account.</p>
    </> },
    { id: 'accounts', title: 'Accounts', body: <>
      <p>You are responsible for keeping your password safe and for activity under your account. Tell us if you think someone else has access to it.</p>
      <p>We may suspend an account that is used to attack the service or to break these terms.</p>
    </> },
    { id: 'advice', title: 'No investment or tax advice', body: <>
      <p>Meridianfi does not give investment, legal or tax advice. Digital asset prices can move sharply, and you can lose money.</p>
    </> },
    { id: 'warranty', title: 'No warranty', body: <>
      <p>Meridianfi is provided as is, without warranties of any kind, to the extent the law allows.</p>
    </> },
    { id: 'liability', title: 'Limits of liability', body: <>
      <p>To the extent the law allows, Meridianfi is not liable for losses from decisions based on its data.</p>
    </> },
    { id: 'use', title: 'Acceptable use', body: <>
      <p>Do not use Meridianfi to attack the site or its users, to scrape it at a rate that harms the service, or for any unlawful purpose.</p>
    </> },
    { id: 'changes', title: 'Changes to these terms', body: <>
      <p>We may update these terms. The date at the top shows the latest version.</p>
    </> },
  ],
};

const Legal: React.FC<{ kind: 'privacy' | 'terms' }> = ({ kind }) => {
  const doc = kind === 'privacy' ? PRIVACY : TERMS;
  const [active, setActive] = useState(doc.sections[0].id);

  useEffect(() => {
    setActive(doc.sections[0].id);
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((e) => e.isIntersecting && setActive(e.target.id));
    }, { rootMargin: '-30% 0px -60% 0px' });
    doc.sections.forEach((s) => { const el = document.getElementById(s.id); if (el) obs.observe(el); });
    return () => obs.disconnect();
  }, [doc]);

  return (
    <InfoLayout
      title={doc.title}
      crumb={doc.title}
      heading={doc.heading}
      lead={doc.lead}
      meta={<>
        <span className="lp-btn lp-btn--ghost" style={{ cursor: 'default', paddingLeft: 0 }}>Last updated {doc.updated}</span>
        <button className="lp-btn lp-btn--outline lp-btn--sm" onClick={() => window.print()}><FiPrinter /> Print</button>
        <Link className="lp-btn lp-btn--outline lp-btn--sm" to={kind === 'privacy' ? '/terms' : '/privacy'}>{kind === 'privacy' ? 'Terms of service' : 'Privacy policy'}</Link>
      </>}
    >
      <section className="lp-section" style={{ paddingTop: 20 }}>
        <div className="lp-container lp-doc">
          <nav className="lp-toc" aria-label="On this page">
            <div className="lp-toc__label">On this page</div>
            {doc.sections.map((s) => (
              <button key={s.id} className={active === s.id ? 'is-active' : ''} onClick={() => document.getElementById(s.id)?.scrollIntoView({ behavior: 'smooth' })}>
                {active === s.id && <motion.span layoutId="toc-bg" className="lp-toc__bg" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
                <span>{s.title}</span>
              </button>
            ))}
          </nav>
          <article className="lp-article">
            <div className="lp-notice"><FiInfo /><span>This is not legal advice and has not been reviewed by a lawyer.</span></div>
            {doc.sections.map((s, i) => (
              <section key={s.id} id={s.id}>
                <h2><small>{String(i + 1).padStart(2, '0')}</small>{s.title}</h2>
                {s.body}
              </section>
            ))}
          </article>
        </div>
      </section>
    </InfoLayout>
  );
};

export default Legal;
