import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiInfo, FiPrinter } from 'react-icons/fi';
import InfoLayout from './InfoLayout';

type Section = { id: string; title: string; body: React.ReactNode };
type Doc = { title: string; heading: string; lead: string; updated: string; sections: Section[] };

const PRIVACY: Doc = {
  title: 'Privacy policy',
  heading: 'Your data, handled with care.',
  lead: 'What we collect, why we collect it, and the control you have over it.',
  updated: 'November 1, 2026',
  sections: [
    { id: 'collect', title: 'What we collect', body: <>
      <p>We collect the information you give us when you create an account, such as your name, email, phone number and the identity documents needed for verification.</p>
      <p>When you use Atlas we also record activity needed to run the service:</p>
      <ul><li>Orders, swaps, deposits and withdrawals</li><li>Device and sign-in information, used to keep your account secure</li><li>Settings and preferences you choose</li></ul>
    </> },
    { id: 'use', title: 'How we use it', body: <>
      <p>We use your information to provide and secure the service, meet our legal obligations (for example anti-money-laundering checks), and improve Atlas.</p>
      <p>We never sell your personal data. Marketing emails are opt-in and you can turn them off at any time in <Link to="/settings">Preferences</Link>.</p>
    </> },
    { id: 'share', title: 'Who we share it with', body: <>
      <p>We share data only with providers that help us run Atlas (such as identity verification, cloud hosting and payment partners), under contracts that limit how they can use it, and with authorities when the law requires it.</p>
    </> },
    { id: 'security', title: 'How we protect it', body: <>
      <p>Data is encrypted in transit and at rest. Access is limited to staff who need it and is logged. We run regular audits and a public bug bounty programme.</p>
      <p>You can strengthen your own account with two-factor authentication and passkeys in <Link to="/security">Security</Link>.</p>
    </> },
    { id: 'rights', title: 'Your rights', body: <>
      <p>Depending on where you live, you can ask to access, correct, export or delete your personal data. You can export your account data any time from <Link to="/profile?tab=other">Account → Other</Link>.</p>
    </> },
    { id: 'retention', title: 'How long we keep it', body: <>
      <p>We keep account and transaction records for as long as your account is open and for the period financial regulations require afterwards, typically five to seven years.</p>
    </> },
    { id: 'contact', title: 'Contact us', body: <>
      <p>Questions about this policy? Reach our privacy team through the <Link to="/help">Help center</Link>.</p>
    </> },
  ],
};

const TERMS: Doc = {
  title: 'Terms of service',
  heading: 'The rules of the road.',
  lead: 'The agreement between you and Atlas when you use our website and apps.',
  updated: 'November 1, 2026',
  sections: [
    { id: 'eligibility', title: 'Eligibility', body: <>
      <p>You must be at least 18 years old and live in a country where Atlas is available. You agree to provide accurate information and keep it up to date.</p>
    </> },
    { id: 'account', title: 'Your account', body: <>
      <p>You’re responsible for keeping your sign-in details safe and for activity on your account. Tell us straight away if you suspect unauthorised access.</p>
    </> },
    { id: 'risk', title: 'Risks of digital assets', body: <>
      <p>Digital asset prices can move sharply and you could lose some or all of the money you put in. Past performance doesn’t predict future results. Atlas doesn’t give investment advice.</p>
    </> },
    { id: 'trading', title: 'Orders and execution', body: <>
      <p>Market orders execute at the best available price at the time. Limit orders execute only if the market reaches your price. Swaps may be cancelled if the price moves beyond your slippage tolerance.</p>
    </> },
    { id: 'fees', title: 'Fees', body: <>
      <p>Fees depend on your plan and are shown before you confirm any transaction. Current plans and fees are listed on our <Link to="/#pricing">pricing</Link> section.</p>
    </> },
    { id: 'prohibited', title: 'Prohibited use', body: <>
      <p>You may not use Atlas for unlawful activity, to evade sanctions, to manipulate markets, or to interfere with the service or other customers.</p>
    </> },
    { id: 'termination', title: 'Closing your account', body: <>
      <p>You can close your account at any time from <Link to="/profile?tab=other">Account → Other</Link>. We may suspend accounts that breach these terms, with notice where the law allows.</p>
    </> },
    { id: 'changes', title: 'Changes to these terms', body: <>
      <p>We’ll tell you about material changes at least 30 days before they take effect. Continuing to use Atlas after that means you accept the updated terms.</p>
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
            <div className="lp-notice"><FiInfo /><span>This is sample policy text for the Atlas demo project. It hasn’t been reviewed by a lawyer and isn’t a binding agreement.</span></div>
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
