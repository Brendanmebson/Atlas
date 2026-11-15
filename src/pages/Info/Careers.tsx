import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { FiArrowRight, FiPaperclip, FiPlus } from 'react-icons/fi';
import { Modal } from '../../components/ui/kit';
import { ChainMapIcon, LedgerRingIcon, SignalIcon, YieldIcon } from '../Landing/FeatureIcons';
import InfoLayout from './InfoLayout';

type Team = 'Engineering' | 'Design' | 'Product' | 'Operations';
type Role = { id: string; title: string; team: Team; location: string; type: string; salary: string; about: string; you: string[] };

const ROLES: Role[] = [
  { id: 'fe', title: 'Senior Frontend Engineer', team: 'Engineering', location: 'Remote (EU/US)', type: 'Full-time', salary: '$150k – $190k',
    about: 'Own the web app our customers open every day: the dashboard, trading terminal and wallet. You’ll ship fast, measurable improvements to performance and polish.',
    you: ['5+ years building production React and TypeScript', 'A sharp eye for interaction detail and motion', 'Experience with real-time data and charting', 'Comfortable owning features end to end'] },
  { id: 'be', title: 'Backend Engineer, Matching', team: 'Engineering', location: 'London', type: 'Full-time', salary: '£95k – £130k',
    about: 'Build the order routing and matching services behind every Atlas trade, with a focus on latency, correctness and observability.',
    you: ['Strong Go, Rust or Java background', 'Experience with low-latency or financial systems', 'You write tests before you’re asked to', 'Calm during incidents'] },
  { id: 'sec', title: 'Security Engineer', team: 'Engineering', location: 'Remote (EU/US)', type: 'Full-time', salary: '$160k – $210k',
    about: 'Protect customer assets across custody, authentication and infrastructure. You’ll lead threat modelling and run our bug bounty programme.',
    you: ['Background in application or cloud security', 'Hands-on with key management or HSMs', 'Can explain risk clearly to non-specialists'] },
  { id: 'pd', title: 'Product Designer', team: 'Design', location: 'Lagos or Remote', type: 'Full-time', salary: '$110k – $140k',
    about: 'Design calm, legible experiences for complex money decisions, from first deposit to advanced orders.',
    you: ['A portfolio showing product thinking, not just visuals', 'Prototyping skills in Figma or code', 'Interest in finance or data-dense interfaces'] },
  { id: 'brand', title: 'Brand Designer', team: 'Design', location: 'New York', type: 'Contract', salary: '$90 – $120 / hr',
    about: 'Shape how Atlas looks and sounds across the site, campaigns and the product itself.',
    you: ['Strong typography and layout skills', 'Motion design experience is a plus', 'Comfortable working from brief to final asset'] },
  { id: 'pm', title: 'Product Manager, Earn', team: 'Product', location: 'Remote (EU/US)', type: 'Full-time', salary: '$140k – $175k',
    about: 'Lead staking and yield products: research, roadmap and launch, working closely with risk and compliance.',
    you: ['3+ years in product, ideally fintech', 'Data-literate and comfortable with SQL', 'Clear written communication'] },
  { id: 'cs', title: 'Customer Support Lead', team: 'Operations', location: 'Lagos', type: 'Full-time', salary: '₦28m – ₦36m',
    about: 'Build and lead the team that answers every customer question, and turn what you hear into product improvements.',
    you: ['Experience leading a support team', 'Excellent written English', 'Knowledge of crypto or payments'] },
  { id: 'comp', title: 'Compliance Analyst', team: 'Operations', location: 'London', type: 'Full-time', salary: '£55k – £70k',
    about: 'Help keep Atlas safe and licensed: transaction monitoring, KYC reviews and regulatory reporting.',
    you: ['AML/KYC experience in financial services', 'Attention to detail', 'Interest in digital assets'] },
];

const PERKS = [
  { icon: <ChainMapIcon />, title: 'Work from anywhere', body: 'Hubs in London, New York and Lagos, or fully remote across 40+ countries.' },
  { icon: <YieldIcon />, title: 'Real ownership', body: 'Meaningful equity for every hire, plus a yearly bonus tied to company goals.' },
  { icon: <SignalIcon />, title: 'Time to recharge', body: '30 days off, a company-wide week off each December, and 16 weeks parental leave.' },
  { icon: <LedgerRingIcon />, title: 'Grow on purpose', body: '$2,000 a year for learning, plus a mentor from day one.' },
];

const TEAMS: ('All' | Team)[] = ['All', 'Engineering', 'Design', 'Product', 'Operations'];

type Form = { name: string; email: string; link: string; note: string };

const Careers: React.FC = () => {
  const [team, setTeam] = useState<'All' | Team>('All');
  const [loc, setLoc] = useState('All locations');
  const [open, setOpen] = useState<string | null>(null);
  const [applyFor, setApplyFor] = useState<Role | null>(null);
  const [form, setForm] = useState<Form>({ name: '', email: '', link: '', note: '' });
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof Form | 'file', string>>>({});
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLElement>(null);

  const locations = useMemo(() => ['All locations', ...Array.from(new Set(ROLES.map((r) => r.location)))], []);
  const roles = ROLES.filter((r) => (team === 'All' || r.team === team) && (loc === 'All locations' || r.location === loc));
  const count = (t: 'All' | Team) => ROLES.filter((r) => t === 'All' || r.team === t).length;

  const closeApply = () => { if (!busy) { setApplyFor(null); setErrors({}); } };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (form.name.trim().length < 2) next.name = 'Enter your full name';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email)) next.email = 'Enter a valid email';
    if (form.link && !/^https?:\/\/\S+\.\S+/.test(form.link)) next.link = 'Use a full URL starting with https://';
    if (!file && !form.link) next.file = 'Attach a CV or add a link to your work';
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    await new Promise((r) => setTimeout(r, 900));
    setBusy(false);
    toast.success(`Thanks ${form.name.split(' ')[0]}, your application for ${applyFor?.title} is in.`);
    setApplyFor(null);
    setForm({ name: '', email: '', link: '', note: '' });
    setFile(null);
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) return setErrors((x) => ({ ...x, file: 'File must be under 5MB' }));
    setFile(f);
    setErrors((x) => ({ ...x, file: undefined }));
  };

  const field = (k: keyof Form, label: string, input: React.ReactNode) => (
    <div className={`ax-field ${errors[k] ? 'has-error' : ''}`}><label htmlFor={`ap-${k}`}>{label}</label>{input}{errors[k] && <span className="ax-field__err">{errors[k]}</span>}</div>
  );

  return (
    <InfoLayout
      title="Careers"
      crumb="Careers"
      heading="Help map the future of money."
      lead="We’re a small team building the clearest way to hold, trade and grow digital assets. If you care about craft and trust, you’ll fit right in."
      meta={<button className="lp-btn lp-btn--dark" onClick={() => listRef.current?.scrollIntoView({ behavior: 'smooth' })}>See {ROLES.length} open roles <FiArrowRight /></button>}
    >
      <section className="lp-section lp-section--soft" style={{ paddingTop: 100, paddingBottom: 100 }}>
        <div className="lp-container">
          <div className="lp-head"><h2 className="lp-h2">Why people join Atlas.</h2></div>
          <div className="lp-perks">
            {PERKS.map((p, i) => (
              <motion.div key={p.title} className="lp-perk" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: i * 0.08 }}>
                {p.icon}<h3>{p.title}</h3><p>{p.body}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-section" ref={listRef} style={{ scrollMarginTop: 90 }}>
        <div className="lp-container">
          <div className="lp-head"><h2 className="lp-h2">Open roles</h2></div>
          <div className="lp-filters">
            <div className="lp-chips-row" role="group" aria-label="Filter by team">
              {TEAMS.map((t) => <button key={t} className={`lp-chip-btn ${team === t ? 'is-active' : ''}`} onClick={() => setTeam(t)} aria-pressed={team === t}>{t}<small>{count(t)}</small></button>)}
            </div>
            <select className="lp-select" value={loc} onChange={(e) => setLoc(e.target.value)} aria-label="Filter by location">
              {locations.map((l) => <option key={l}>{l}</option>)}
            </select>
          </div>

          <div className="lp-roles">
            {roles.length ? roles.map((r) => {
              const isOpen = open === r.id;
              return (
                <div key={r.id} className={`lp-role ${isOpen ? 'is-open' : ''}`}>
                  <button className="lp-role__head" aria-expanded={isOpen} aria-controls={`role-${r.id}`} onClick={() => setOpen(isOpen ? null : r.id)}>
                    <span><b>{r.title}</b><small>{r.team}</small></span>
                    <span className="lp-role__tag">{r.location}</span>
                    <span className="lp-role__tag">{r.type}</span>
                    <span className="lp-role__plus"><FiPlus /></span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div id={`role-${r.id}`} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} style={{ overflow: 'hidden' }}>
                        <div className="lp-role__body">
                          <div>
                            <p>{r.about}</p>
                            <p style={{ fontWeight: 500, color: 'var(--ink)', marginBottom: 6 }}>You might be a fit if you have:</p>
                            <ul>{r.you.map((y) => <li key={y}>{y}</li>)}</ul>
                          </div>
                          <div className="lp-role__side">
                            <div><span>Location</span><span>{r.location}</span></div>
                            <div><span>Type</span><span>{r.type}</span></div>
                            <div><span>Salary</span><span>{r.salary}</span></div>
                            <button className="lp-btn lp-btn--dark lp-btn--sm lp-btn--block" style={{ marginTop: 8 }} onClick={() => setApplyFor(r)}>Apply now <FiArrowRight /></button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            }) : (
              <div className="lp-notice">No roles match those filters right now. <button className="lp-btn lp-btn--ghost" style={{ height: 'auto', padding: 0 }} onClick={() => { setTeam('All'); setLoc('All locations'); }}>Clear filters</button></div>
            )}
          </div>
        </div>
      </section>

      <Modal open={!!applyFor} onClose={closeApply} title={applyFor ? `Apply: ${applyFor.title}` : 'Apply'}>
        <form className="ax-form" onSubmit={submit} noValidate>
          {field('name', 'Full name', <input id="ap-name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} autoComplete="name" />)}
          {field('email', 'Email', <input id="ap-email" type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} autoComplete="email" />)}
          {field('link', 'LinkedIn or portfolio', <input id="ap-link" value={form.link} onChange={(e) => setForm((f) => ({ ...f, link: e.target.value }))} placeholder="https://" />)}
          <div className={`ax-field ${errors.file ? 'has-error' : ''}`}>
            <label>CV (PDF, max 5MB)</label>
            <input ref={fileRef} type="file" accept=".pdf,.doc,.docx" hidden onChange={onFile} />
            <button type="button" className="ax-btn ax-btn--light" style={{ justifyContent: 'flex-start' }} onClick={() => fileRef.current?.click()}><FiPaperclip /> {file ? file.name : 'Attach file'}</button>
            {errors.file && <span className="ax-field__err">{errors.file}</span>}
          </div>
          {field('note', 'Anything else? (optional)', <textarea id="ap-note" value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} maxLength={600} />)}
          <button type="submit" className="ax-btn ax-btn--dark ax-btn--block" style={{ height: 52 }} disabled={busy}>{busy ? 'Sending…' : 'Submit application'}</button>
        </form>
      </Modal>
    </InfoLayout>
  );
};

export default Careers;
