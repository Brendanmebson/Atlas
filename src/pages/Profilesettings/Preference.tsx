import React from 'react';
import toast from 'react-hot-toast';
import { FiBell, FiDollarSign, FiGlobe, FiMail, FiMoon, FiTrendingUp } from 'react-icons/fi';
import { Switch, useLocalState } from '../../components/ui/kit';

type Prefs = {
  currency: string; language: string; theme: 'Light' | 'Dark' | 'System';
  push: boolean; email: boolean; priceMoves: boolean; weekly: boolean;
};
const DEFAULTS: Prefs = { currency: 'USD', language: 'English', theme: 'Light', push: true, email: true, priceMoves: true, weekly: false };

const Preference: React.FC = () => {
  const [prefs, setPrefs] = useLocalState<Prefs>('meridianfi-prefs', DEFAULTS);
  const set = <K extends keyof Prefs>(k: K, v: Prefs[K], msg?: string) => {
    setPrefs((p) => ({ ...p, [k]: v }));
    toast.success(msg ?? 'Preference saved');
  };

  return (
    <div className="ax-stack">
      <section className="ax-card">
        <div className="ax-card__head"><div><h2 className="ax-card__title">Display</h2><p className="ax-card__sub">How Meridianfi looks and reads</p></div></div>
        <div className="ax-rows">
          <div className="ax-row"><div className="ax-row__ic"><FiDollarSign /></div><div className="ax-row__txt"><b>Display currency</b><small>Prices across the app use USD for now</small></div>
            <div className="ax-field" style={{ width: 140 }}><select aria-label="Display currency" value={prefs.currency} onChange={(e) => set('currency', e.target.value, `Currency set to ${e.target.value}`)}>{['USD', 'EUR', 'GBP', 'NGN', 'JPY'].map((c) => <option key={c}>{c}</option>)}</select></div>
          </div>
          <div className="ax-row"><div className="ax-row__ic"><FiGlobe /></div><div className="ax-row__txt"><b>Language</b><small>Interface language</small></div>
            <div className="ax-field" style={{ width: 140 }}><select aria-label="Language" value={prefs.language} onChange={(e) => set('language', e.target.value, `Language set to ${e.target.value}`)}>{['English', 'Français', 'Deutsch', 'Español', 'Yorùbá'].map((c) => <option key={c}>{c}</option>)}</select></div>
          </div>
          <div className="ax-row"><div className="ax-row__ic"><FiMoon /></div><div className="ax-row__txt"><b>Appearance</b><small>Light is the only finished theme today</small></div>
            <div className="ax-seg">{(['Light', 'Dark', 'System'] as const).map((t) => <button key={t} className={prefs.theme === t ? 'is-active' : ''} onClick={() => set('theme', t, `Appearance: ${t}`)}>{t}</button>)}</div>
          </div>
        </div>
      </section>

      <section className="ax-card">
        <div className="ax-card__head"><div><h2 className="ax-card__title">Notifications</h2><p className="ax-card__sub">Choose what reaches you</p></div></div>
        <div className="ax-rows">
          <div className="ax-row"><div className="ax-row__ic"><FiBell /></div><div className="ax-row__txt"><b>Push notifications</b><small>Trades, transfers and security events</small></div><Switch label="Push notifications" checked={prefs.push} onChange={(v) => set('push', v)} /></div>
          <div className="ax-row"><div className="ax-row__ic"><FiMail /></div><div className="ax-row__txt"><b>Email receipts</b><small>A receipt for every completed order</small></div><Switch label="Email receipts" checked={prefs.email} onChange={(v) => set('email', v)} /></div>
          <div className="ax-row"><div className="ax-row__ic"><FiTrendingUp /></div><div className="ax-row__txt"><b>Big price moves</b><small>When an asset you hold moves more than 5% in a day</small></div><Switch label="Big price moves" checked={prefs.priceMoves} onChange={(v) => set('priceMoves', v)} /></div>
          <div className="ax-row"><div className="ax-row__ic"><FiMail /></div><div className="ax-row__txt"><b>Weekly digest</b><small>Your portfolio performance every Monday</small></div><Switch label="Weekly digest" checked={prefs.weekly} onChange={(v) => set('weekly', v)} /></div>
        </div>
      </section>
    </div>
  );
};

export default Preference;
