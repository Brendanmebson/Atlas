import React, { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FiArrowDownLeft, FiArrowLeft, FiBell, FiCreditCard, FiGrid, FiRepeat, FiSettings, FiTrendingUp, FiUser,
} from 'react-icons/fi';
import atlasLogo from '../assets/atlas-dark.png';
import { useLocalState } from './ui/kit';
import { NOTIFICATION_SEED } from '../pages/Notifications';

type NavItem = { text: string; icon: React.ReactNode; path: string };

const MAIN: NavItem[] = [
  { text: 'Dashboard', icon: <FiGrid />, path: '/dashboard' },
  { text: 'Wallet', icon: <FiCreditCard />, path: '/portfolio' },
  { text: 'Trade', icon: <FiTrendingUp />, path: '/trade' },
  { text: 'Exchange', icon: <FiRepeat />, path: '/exchange' },
  { text: 'Transfer', icon: <FiArrowDownLeft />, path: '/withdraw' },
  { text: 'Notifications', icon: <FiBell />, path: '/notifications' },
];

const ACCOUNT: NavItem[] = [
  { text: 'Profile', icon: <FiUser />, path: '/profile' },
  { text: 'Settings', icon: <FiSettings />, path: '/settings' },
];

type SidebarProps = { mobileOpen?: boolean; onClose?: () => void };

const SidebarPanel: React.FC<{ onNavigate: () => void; layoutGroup: string }> = ({ onNavigate, layoutGroup }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const isActive = (path: string) => location.pathname === path || (path === '/profile' && location.pathname === '/security');
  const [notes] = useLocalState<{ read: boolean }[]>('atlas-notifications', NOTIFICATION_SEED);
  const unread = notes.filter((n) => !n.read).length;

  const go = (path: string) => {
    navigate(path);
    onNavigate();
  };

  const renderItems = (items: NavItem[]) =>
    items.map((item) => {
      const active = isActive(item.path);
      return (
        <button key={item.path} className={active ? 'is-active' : ''} onClick={() => go(item.path)} aria-current={active ? 'page' : undefined}>
          {active && <motion.span layoutId={`${layoutGroup}-nav`} className="ax-nav__bg" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
          {item.icon}
          <span>{item.text}</span>
          {item.path === '/notifications' && unread > 0 ? <span className="ax-nav__badge">{unread}</span> : null}
        </button>
      );
    });

  return (
    <aside className="ax-side" aria-label="Main navigation">
      <Link to="/" className="ax-logo"><img src={atlasLogo} alt="" />Atlas</Link>
      <div className="ax-side__label">Menu</div>
      <nav className="ax-nav">{renderItems(MAIN)}</nav>
      <div className="ax-side__label">Account</div>
      <nav className="ax-nav">{renderItems(ACCOUNT)}</nav>

      <Link to="/" className="ax-side__back" style={{ marginTop: 'auto' }} onClick={onNavigate}><FiArrowLeft /> Back to site</Link>
    </aside>
  );
};

const Sidebar: React.FC<SidebarProps> = ({ mobileOpen = false, onClose }) => {
  const close = () => onClose?.();

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [mobileOpen, onClose]);

  return (
    <>
      <SidebarPanel onNavigate={() => undefined} layoutGroup="desk" />
      <AnimatePresence>
        {mobileOpen && (
          <motion.div className="ax-drawer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close}>
            <motion.div
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
            >
              <SidebarPanel onNavigate={close} layoutGroup="mob" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Sidebar;
