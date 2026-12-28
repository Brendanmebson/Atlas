import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { FiKey, FiLock, FiMonitor, FiShield, FiSmartphone } from 'react-icons/fi';
import { Modal, Switch, useLocalState } from '../../components/ui/kit';

type Device = { id: string; name: string; where: string; when: string; current?: boolean; mobile?: boolean };
const DEVICES: Device[] = [
  { id: 'd1', name: 'Chrome on macOS', where: 'San Francisco, US', when: 'Active now', current: true },
  { id: 'd2', name: 'Meridianfi for iPhone', where: 'San Francisco, US', when: '2 hours ago', mobile: true },
  { id: 'd3', name: 'Safari on iPad', where: 'Oakland, US', when: '6 days ago', mobile: true },
];

const strengthOf = (pw: string) => {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++;
  return s;
};
const STRENGTH = ['Too weak', 'Weak', 'Okay', 'Strong', 'Excellent'];
const STRENGTH_COLOR = ['#dc2626', '#dc2626', '#d99a06', '#16a34a', '#16a34a'];

const Securitysettings: React.FC = () => {
  const [twoFA, setTwoFA] = useLocalState('meridianfi-2fa', true);
  const [passkey, setPasskey] = useLocalState('meridianfi-passkey', false);
  const [allowList, setAllowList] = useLocalState('meridianfi-allowlist', true);
  const [devices, setDevices] = useLocalState<Device[]>('meridianfi-devices', DEVICES);
  const [pwOpen, setPwOpen] = useState(false);
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [pwErr, setPwErr] = useState('');
  const strength = useMemo(() => strengthOf(pw.next), [pw.next]);
  const score = [twoFA, passkey, allowList].filter(Boolean).length;

  const changePw = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pw.current) return setPwErr('Enter your current password');
    if (strength < 3) return setPwErr('Choose a stronger password: 12+ characters with mixed case, numbers and a symbol');
    if (pw.next !== pw.confirm) return setPwErr('Passwords don’t match');
    setPwErr('');
    setPw({ current: '', next: '', confirm: '' });
    setPwOpen(false);
    toast.success('Password updated');
  };

  const toggle = (label: string, set: (v: boolean) => void) => (v: boolean) => { set(v); toast.success(`${label} ${v ? 'enabled' : 'disabled'}`); };

  return (
    <div className="ax-stack">
      <section className="ax-card ax-card--dark">
        <div className="ax-card__head" style={{ marginBottom: 12 }}>
          <div><h2 className="ax-card__title">Security score</h2><p className="ax-card__sub">{score === 3 ? 'Your account is fully protected.' : 'Turn on the remaining protections below.'}</p></div>
          <div style={{ fontSize: 44, fontWeight: 500, letterSpacing: '-0.04em' }}>{score}/3</div>
        </div>
        <div className="ax-strength" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          {[0, 1, 2].map((i) => <span key={i} style={{ background: i < score ? '#fff' : '#26262c' }} />)}
        </div>
      </section>

      <section className="ax-card">
        <div className="ax-rows">
          <div className="ax-row"><div className="ax-row__ic"><FiSmartphone /></div><div className="ax-row__txt"><b>Two-factor authentication</b><small>Authenticator app codes on every sign-in and withdrawal</small></div><Switch label="Two-factor authentication" checked={twoFA} onChange={toggle('Two-factor authentication', setTwoFA)} /></div>
          <div className="ax-row"><div className="ax-row__ic"><FiKey /></div><div className="ax-row__txt"><b>Passkey sign-in</b><small>Phishing-resistant sign-in with Face ID or Touch ID</small></div><Switch label="Passkey sign-in" checked={passkey} onChange={toggle('Passkey sign-in', setPasskey)} /></div>
          <div className="ax-row"><div className="ax-row__ic"><FiShield /></div><div className="ax-row__txt"><b>Withdrawal allow-list</b><small>Only send to addresses you’ve approved</small></div><Switch label="Withdrawal allow-list" checked={allowList} onChange={toggle('Withdrawal allow-list', setAllowList)} /></div>
          <div className="ax-row"><div className="ax-row__ic"><FiLock /></div><div className="ax-row__txt"><b>Password</b><small>Last changed 3 months ago</small></div><button className="ax-pill-btn" onClick={() => setPwOpen(true)}>Change</button></div>
        </div>
      </section>

      <section className="ax-card">
        <div className="ax-card__head"><div><h2 className="ax-card__title">Devices</h2><p className="ax-card__sub">Where you’re signed in</p></div>
          {devices.length > 1 && <button className="ax-link" onClick={() => { setDevices((d) => d.filter((x) => x.current)); toast.success('Signed out of other devices'); }}>Sign out others</button>}
        </div>
        <div className="ax-rows">
          <AnimatePresence initial={false}>
            {devices.map((d) => (
              <motion.div layout key={d.id} exit={{ opacity: 0, x: 20 }} className="ax-row">
                <div className="ax-row__ic">{d.mobile ? <FiSmartphone /> : <FiMonitor />}</div>
                <div className="ax-row__txt"><b>{d.name}{d.current && <span className="ax-badge" style={{ marginLeft: 8, fontSize: 11, padding: '2px 8px' }}>This device</span>}</b><small>{d.where} · {d.when}</small></div>
                {!d.current && <button className="ax-pill-btn" onClick={() => { setDevices((all) => all.filter((x) => x.id !== d.id)); toast.success(`Signed out of ${d.name}`); }}>Sign out</button>}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </section>

      <Modal open={pwOpen} onClose={() => setPwOpen(false)} title="Change password">
        <form className="ax-form" onSubmit={changePw} noValidate>
          <div className="ax-field"><label htmlFor="pw-c">Current password</label><input id="pw-c" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw((p) => ({ ...p, current: e.target.value }))} /></div>
          <div className="ax-field"><label htmlFor="pw-n">New password</label><input id="pw-n" type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw((p) => ({ ...p, next: e.target.value }))} />
            <div className="ax-strength">{[0, 1, 2, 3].map((i) => <span key={i} style={{ background: i < strength ? STRENGTH_COLOR[strength] : undefined }} />)}</div>
            <span className="ax-field__hint">{pw.next ? STRENGTH[strength] : 'Use 12+ characters with a mix of letters, numbers and symbols'}</span>
          </div>
          <div className="ax-field"><label htmlFor="pw-r">Confirm new password</label><input id="pw-r" type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw((p) => ({ ...p, confirm: e.target.value }))} /></div>
          {pwErr && <span className="ax-field__err">{pwErr}</span>}
          <button type="submit" className="ax-btn ax-btn--dark ax-btn--block" style={{ height: 52 }}>Update password</button>
        </form>
      </Modal>
    </div>
  );
};

export default Securitysettings;
