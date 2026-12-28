import React, { useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { FiCheck, FiCopy, FiGift, FiLock, FiMoreHorizontal, FiSliders, FiUpload, FiUser } from 'react-icons/fi';
import { PageHead, reveal, useLocalState } from '../../components/ui/kit';
import Securitysettings from './Securitysettings';
import Preference from './Preference';
import Others from './Others';
import ReferEarn from './ReferEarn';

export type AccountTab = 'profile' | 'security' | 'preferences' | 'refer' | 'other';

const TABS: { id: AccountTab; label: string; icon: React.ReactNode }[] = [
  { id: 'profile', label: 'Personal info', icon: <FiUser /> },
  { id: 'security', label: 'Security', icon: <FiLock /> },
  { id: 'preferences', label: 'Preferences', icon: <FiSliders /> },
  { id: 'refer', label: 'Refer & earn', icon: <FiGift /> },
  { id: 'other', label: 'Other', icon: <FiMoreHorizontal /> },
];

const PATH_FOR: Partial<Record<AccountTab, string>> = { preferences: '/settings', security: '/security' };

export type ProfileData = { name: string; email: string; phone: string; country: string; avatar: string };
export const DEFAULT_PROFILE: ProfileData = {
  name: 'Jordan Taylor',
  email: 'jordan@meridianfi.app',
  phone: '+1 415 555 0142',
  country: 'United States',
  avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=240&q=80',
};

const PersonalInfo: React.FC = () => {
  const [saved, setSaved] = useLocalState<ProfileData>('meridianfi-profile', DEFAULT_PROFILE);
  const [form, setForm] = useState<ProfileData>(saved);
  const [errors, setErrors] = useState<Partial<Record<keyof ProfileData, string>>>({});
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const dirty = JSON.stringify(form) !== JSON.stringify(saved);
  const userId = 'ATL-48213-JT';

  const set = (k: keyof ProfileData) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((x) => ({ ...x, [k]: undefined }));
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/^image\/(png|jpe?g|gif|webp)$/.test(file.type)) return toast.error('Use a JPG, PNG, GIF or WebP image');
    if (file.size > 2 * 1024 * 1024) return toast.error('Image must be under 2MB');
    const reader = new FileReader();
    reader.onload = () => setForm((f) => ({ ...f, avatar: String(reader.result) }));
    reader.readAsDataURL(file);
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (form.name.trim().length < 2) next.name = 'Enter your full name';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email)) next.email = 'Enter a valid email';
    if (form.phone && !/^\+?[\d\s()-]{7,}$/.test(form.phone)) next.phone = 'Enter a valid phone number';
    setErrors(next);
    if (Object.keys(next).length) return;
    setSaved(form);
    toast.success('Profile saved');
  };

  const field = (k: keyof ProfileData, label: string, input: React.ReactNode) => (
    <div className={`ax-field ${errors[k] ? 'has-error' : ''}`}><label htmlFor={`pf-${k}`}>{label}</label>{input}{errors[k] && <span className="ax-field__err">{errors[k]}</span>}</div>
  );

  return (
    <div className="ax-stack">
      <section className="ax-card">
        <div className="ax-profile-top">
          <img src={form.avatar} alt="Profile" />
          <div style={{ flex: 1, minWidth: 200 }}>
            <b>{saved.name}</b>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 8, flexWrap: 'wrap' }}>
              <span className="ax-badge"><FiCheck /> KYC verified</span>
              <button className="ax-pill-btn" onClick={async () => { try { await navigator.clipboard.writeText(userId); } catch { /* blocked */ } setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
                {copied ? <FiCheck /> : <FiCopy />} {userId}
              </button>
            </div>
          </div>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
          <button className="ax-btn ax-btn--light" onClick={() => fileRef.current?.click()}><FiUpload /> Upload photo</button>
        </div>
      </section>

      <section className="ax-card">
        <div className="ax-card__head"><div><h2 className="ax-card__title">Basic information</h2><p className="ax-card__sub">Used for verification and receipts</p></div></div>
        <form className="ax-form" onSubmit={save} noValidate>
          <div className="ax-form__row">
            {field('name', 'Full name', <input id="pf-name" value={form.name} onChange={set('name')} autoComplete="name" />)}
            {field('email', 'Email address', <input id="pf-email" type="email" value={form.email} onChange={set('email')} autoComplete="email" />)}
          </div>
          <div className="ax-form__row">
            {field('phone', 'Phone number', <input id="pf-phone" type="tel" value={form.phone} onChange={set('phone')} autoComplete="tel" />)}
            {field('country', 'Country', (
              <select id="pf-country" value={form.country} onChange={set('country')}>
                {['United States', 'United Kingdom', 'Germany', 'Nigeria', 'Canada', 'Singapore', 'Australia'].map((c) => <option key={c}>{c}</option>)}
              </select>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button type="button" className="ax-btn ax-btn--light" disabled={!dirty} onClick={() => { setForm(saved); setErrors({}); }}>Discard</button>
            <button type="submit" className="ax-btn ax-btn--dark" disabled={!dirty}>Save changes</button>
          </div>
        </form>
      </section>
    </div>
  );
};

const Profile: React.FC<{ tab?: AccountTab }> = ({ tab: forced }) => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const tab: AccountTab = forced ?? ((params.get('tab') as AccountTab) || 'profile');

  const go = (t: AccountTab) => navigate(PATH_FOR[t] ?? (t === 'profile' ? '/profile' : `/profile?tab=${t}`));

  return (
    <div className="ax-page">
      <PageHead eyebrow="Account" title="Make Meridianfi yours." />
      <div className="ax-acct">
        <motion.nav className="ax-card ax-acct__nav" aria-label="Account sections" {...reveal(1)}>
          {TABS.map((t) => (
            <button key={t.id} className={tab === t.id ? 'is-active' : ''} onClick={() => go(t.id)} aria-current={tab === t.id ? 'page' : undefined}>
              {tab === t.id && <motion.span layoutId="acct-nav" className="ax-nav__bg" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
              {t.icon}<span>{t.label}</span>
            </button>
          ))}
        </motion.nav>
        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }} style={{ minWidth: 0 }}>
            {tab === 'profile' && <PersonalInfo />}
            {tab === 'security' && <Securitysettings />}
            {tab === 'preferences' && <Preference />}
            {tab === 'refer' && <ReferEarn />}
            {tab === 'other' && <Others />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

export default Profile;
