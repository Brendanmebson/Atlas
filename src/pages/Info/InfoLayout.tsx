import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MotionConfig, motion } from 'framer-motion';
import { Toaster } from 'react-hot-toast';
import { FiChevronRight } from 'react-icons/fi';
import { Footer, Nav } from '../Landing/Landing';
import '../Landing/landing.css';
import '../../styles/atlas-app.css';

type Props = {
  title: string;
  crumb: string;
  heading: React.ReactNode;
  lead?: React.ReactNode;
  meta?: React.ReactNode;
  ghosts?: React.CSSProperties[];
  children: React.ReactNode;
};

const DEFAULT_GHOSTS: React.CSSProperties[] = [
  { right: '6%', top: 60, width: 140, height: 140 },
  { right: '17%', top: 170, width: 70, height: 70 },
  { right: '2%', top: 220, width: 190, height: 100, background: 'var(--soft)', borderColor: 'transparent' },
  { right: '26%', top: 50, width: 52, height: 52 },
];

const InfoLayout: React.FC<Props> = ({ title, crumb, heading, lead, meta, ghosts = DEFAULT_GHOSTS, children }) => {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    const prev = document.title;
    document.title = `${title} | Atlas`;
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      document.title = prev;
      window.removeEventListener('scroll', onScroll);
    };
  }, [title]);

  const goApp = () => navigate('/dashboard');

  return (
    <MotionConfig reducedMotion="user">
      <div className="lp ax" style={{ background: '#fff' }}>
        <Toaster position="bottom-center" toastOptions={{ style: { borderRadius: 999, background: '#0d0d10', color: '#fff', fontFamily: 'Outfit, sans-serif' } }} />
        <Nav active={null} scrolled={scrolled} onAuth={goApp} />
        <main>
          <section className="lp-ph">
            <div className="lp-ghosts" aria-hidden="true">
              {ghosts.map((g, i) => <div key={i} className="lp-ghost" style={g} />)}
            </div>
            <div className="lp-container">
              <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
                <div className="lp-ph__crumb"><Link to="/">Atlas</Link><FiChevronRight /><span>{crumb}</span></div>
                <h1>{heading}</h1>
                {lead && <p>{lead}</p>}
                {meta && <div className="lp-ph__meta">{meta}</div>}
              </motion.div>
            </div>
          </section>
          {children}
        </main>
        <Footer onAuth={goApp} />
      </div>
    </MotionConfig>
  );
};

export default InfoLayout;
