import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { FiCheck, FiCopy, FiGift, FiSend, FiShare2 } from 'react-icons/fi';
import { EmptyState, Ghosts, useLocalState } from '../../components/ui/kit';
import { YieldIcon } from '../Landing/FeatureIcons';

type Invite = { email: string; at: number };
const CODE = 'MFI-JT48';

const ReferEarn: React.FC = () => {
  const [invites, setInvites] = useLocalState<Invite[]>('meridianfi-invites', []);
  const [email, setEmail] = useState('');
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}/?ref=${CODE}`;

  const copy = async (text: string) => {
    try { await navigator.clipboard.writeText(text); } catch { /* blocked */ }
    setCopied(true);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopied(false), 1500);
  };

  const share = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: 'Join me on Meridianfi', text: `Use my code ${CODE} and we both get $25 in BTC.`, url: link }); } catch { /* cancelled */ }
    } else copy(link);
  };

  const invite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return toast.error('Enter a valid email');
    if (invites.some((i) => i.email === email)) return toast.error('Already invited');
    setInvites((i) => [{ email, at: Date.now() }, ...i]);
    setEmail('');
    toast.success(`Invite sent to ${email}`);
  };

  return (
    <div className="ax-stack">
      <section className="ax-card ax-card--dark">
        <Ghosts boxes={[{ right: 22, top: 22, width: 80, height: 80 }, { right: 112, top: 70, width: 40, height: 40 }]} />
        <div style={{ position: 'relative', maxWidth: 520 }}>
          <YieldIcon width={40} height={40} />
          <h2 style={{ fontSize: 34, fontWeight: 500, letterSpacing: '-0.04em', margin: '18px 0 8px' }}>Give $25, get $25.</h2>
          <p className="ax-card__sub" style={{ fontSize: 16, lineHeight: 1.6 }}>When a friend signs up with your code and makes their first trade, you both get $25 in Bitcoin.</p>
        </div>
        <div className="ax-code" style={{ marginTop: 24, position: 'relative' }}>
          <span>{CODE}</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="ax-btn ax-btn--white" style={{ height: 42 }} onClick={() => copy(CODE)}>{copied ? <FiCheck /> : <FiCopy />} Copy</button>
            <button className="ax-btn" style={{ height: 42, background: '#26262c', color: '#fff' }} onClick={share}><FiShare2 /> Share</button>
          </div>
        </div>
      </section>

      <div className="ax-three">
        {[{ l: 'Friends invited', v: invites.length }, { l: 'Joined', v: 0 }, { l: 'Earned', v: '$0' }].map((s) => (
          <section key={s.l} className="ax-card"><div className="ax-stat__label">{s.l}</div><div className="ax-stat__num" style={{ marginTop: 8 }}>{s.v}</div></section>
        ))}
      </div>

      <section className="ax-card">
        <div className="ax-card__head"><div><h2 className="ax-card__title">Invite by email</h2><p className="ax-card__sub">We’ll send them your link</p></div></div>
        <form onSubmit={invite} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input className="ax-input" style={{ flex: 1, minWidth: 220 }} type="email" placeholder="friend@example.com" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Friend's email" />
          <button className="ax-btn ax-btn--dark" type="submit" style={{ height: 52 }}><FiSend /> Send invite</button>
        </form>
        {invites.length ? (
          <div className="ax-rows" style={{ marginTop: 16 }}>
            {invites.map((i) => (
              <div key={i.email} className="ax-row"><div className="ax-row__ic"><FiSend /></div><div className="ax-row__txt"><b>{i.email}</b><small>Invited {new Date(i.at).toLocaleDateString()}</small></div><span className="ax-chip">Pending</span></div>
            ))}
          </div>
        ) : <EmptyState icon={<FiGift />} title="No referrals yet" body="Invite a friend and track their progress here." />}
      </section>
    </div>
  );
};

export default ReferEarn;
