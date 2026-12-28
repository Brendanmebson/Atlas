import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiArrowUpRight, FiDownload, FiFileText, FiHelpCircle, FiInfo, FiLogOut, FiTrash2 } from 'react-icons/fi';
import { Modal } from '../../components/ui/kit';

const ATLAS_KEYS = ['meridianfi-cash', 'meridianfi-open-orders', 'meridianfi-notifications', 'meridianfi-price-alerts', 'meridianfi-profile', 'meridianfi-prefs', 'meridianfi-invites', 'meridianfi-devices', 'meridianfi-2fa', 'meridianfi-passkey', 'meridianfi-allowlist', 'meridianfi-hide-balances-v2'];

const Others: React.FC = () => {
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState<'logout' | 'delete' | null>(null);
  const [typed, setTyped] = useState('');

  const exportData = () => {
    const data: Record<string, unknown> = {};
    ATLAS_KEYS.forEach((k) => { try { const v = localStorage.getItem(k); if (v) data[k] = JSON.parse(v); } catch { /* ignore */ } });
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'meridianfi-account-data.json';
    a.click();
    URL.revokeObjectURL(a.href);
    toast.success('Export downloaded');
  };

  const reset = () => {
    ATLAS_KEYS.forEach((k) => { try { localStorage.removeItem(k); } catch { /* ignore */ } });
  };

  return (
    <div className="ax-stack">
      <section className="ax-card">
        <div className="ax-rows">
          <Link className="ax-row" to="/help" style={{ color: 'inherit', textDecoration: 'none' }}><div className="ax-row__ic"><FiHelpCircle /></div><div className="ax-row__txt"><b>Help & support</b><small>Guides, answers and a way to reach a real person</small></div><FiArrowUpRight /></Link>
          <button className="ax-row" style={{ border: 0, borderTop: '1px solid var(--line)', background: 'none', width: '100%', textAlign: 'left', font: 'inherit', color: 'inherit' }} onClick={exportData}><div className="ax-row__ic"><FiDownload /></div><div className="ax-row__txt"><b>Export my data</b><small>Download your Meridianfi settings and activity as JSON</small></div></button>
          <button className="ax-row" style={{ border: 0, borderTop: '1px solid var(--line)', background: 'none', width: '100%', textAlign: 'left', font: 'inherit', color: 'inherit' }} onClick={() => navigate('/privacy')}><div className="ax-row__ic"><FiFileText /></div><div className="ax-row__txt"><b>Privacy policy</b><small>What we collect and how we protect it</small></div><FiArrowUpRight /></button>
          <button className="ax-row" style={{ border: 0, borderTop: '1px solid var(--line)', background: 'none', width: '100%', textAlign: 'left', font: 'inherit', color: 'inherit' }} onClick={() => navigate('/terms')}><div className="ax-row__ic"><FiFileText /></div><div className="ax-row__txt"><b>Terms of service</b><small>The rules for using Meridianfi</small></div><FiArrowUpRight /></button>
          <div className="ax-row"><div className="ax-row__ic"><FiInfo /></div><div className="ax-row__txt"><b>About Meridianfi</b><small>Version 2.0 · Built for people who want the full picture</small></div></div>
        </div>
      </section>

      <section className="ax-card">
        <div className="ax-rows">
          <div className="ax-row"><div className="ax-row__ic"><FiLogOut /></div><div className="ax-row__txt"><b>Log out</b><small>Return to the Meridianfi homepage</small></div><button className="ax-pill-btn" onClick={() => setConfirm('logout')}>Log out</button></div>
          <div className="ax-row ax-row--danger"><div className="ax-row__ic"><FiTrash2 /></div><div className="ax-row__txt"><b>Delete account</b><small>Erases your local Meridianfi data. This can’t be undone.</small></div><button className="ax-pill-btn" style={{ color: 'var(--red)' }} onClick={() => setConfirm('delete')}>Delete</button></div>
        </div>
      </section>

      <Modal open={confirm === 'logout'} onClose={() => setConfirm(null)} title="Log out of Meridianfi?">
        <p style={{ color: 'var(--muted)', margin: '0 0 20px' }}>You can sign back in any time.</p>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="ax-btn ax-btn--light" style={{ flex: 1 }} onClick={() => setConfirm(null)}>Cancel</button>
          <button className="ax-btn ax-btn--dark" style={{ flex: 1 }} onClick={() => { toast.success('Logged out'); navigate('/'); }}>Log out</button>
        </div>
      </Modal>

      <Modal open={confirm === 'delete'} onClose={() => { setConfirm(null); setTyped(''); }} title="Delete account">
        <p style={{ color: 'var(--muted)', margin: '0 0 16px', lineHeight: 1.6 }}>This clears your profile, settings, alerts, open orders and demo balance from this browser. Type <b style={{ color: 'var(--ink)' }}>DELETE</b> to confirm.</p>
        <input className="ax-input" value={typed} onChange={(e) => setTyped(e.target.value)} aria-label="Type DELETE to confirm" style={{ marginBottom: 16 }} />
        <button className="ax-btn ax-btn--block" style={{ height: 52, background: 'var(--red)', color: '#fff' }} disabled={typed !== 'DELETE'}
          onClick={() => { reset(); toast.success('Account data deleted'); navigate('/'); }}>Delete everything</button>
      </Modal>
    </div>
  );
};

export default Others;
