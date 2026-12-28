import React, { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FiArrowDownLeft, FiArrowLeft, FiBarChart2, FiBell, FiCreditCard, FiGrid, FiHelpCircle, FiHome, FiLogIn, FiPercent,
  FiPieChart, FiRepeat, FiSettings, FiTarget, FiTrendingUp, FiUser, FiUserPlus, FiZap,
} from 'react-icons/fi';
import atlasLogo from '../assets/meridianfi-dark.svg';
import { useLocalState } from './ui/kit';
import { useAuth } from '../contexts/AuthContext';
import { NOTIFICATION_SEED } from '../pages/Notifications';
import { SHOW_UI_DEMO } from '../config/features';
import { TOOLS } from '../tools/definitions';
import type { ToolCategory } from '../tools/types';
import '../styles/sidebar.css';

type NavItem = { text: string; icon: React.ReactNode; path: string; badge?: string };

const HOME: NavItem = { text: 'Home', icon: <FiHome />, path: '/home' };
const TRACKER: NavItem = { text: 'Tracker', icon: <FiPieChart />, path: '/tracker' };
const MARKETS: NavItem = { text: 'Markets', icon: <FiBarChart2 />, path: '/markets' };
const HELP: NavItem = { text: 'Help', icon: <FiHelpCircle />, path: '/help' };

const CATEGORY_ICONS: Record<ToolCategory, React.ReactNode> = {
  'Position and risk': <FiTarget />,
  Returns: <FiTrendingUp />,
  'Staking and yield': <FiPercent />,
  Converters: <FiRepeat />,
  Market: <FiBarChart2 />,
  Advanced: <FiZap />,
};

// One link per tool, so every tool is reachable from the sidebar.
const TOOL_ITEMS: NavItem[] = TOOLS.map((tool) => ({
  text: tool.name,
  icon: CATEGORY_ICONS[tool.category],
  path: `/tools/${tool.id}`,
  badge: tool.paid ? 'Pro' : undefined,
}));

const DEMO_MAIN: NavItem[] = [
  { text: 'Dashboard', icon: <FiGrid />, path: '/dashboard' },
  { text: 'Wallet', icon: <FiCreditCard />, path: '/portfolio' },
  { text: 'Trade', icon: <FiTrendingUp />, path: '/trade' },
  { text: 'Exchange', icon: <FiRepeat />, path: '/exchange' },
  { text: 'Transfer', icon: <FiArrowDownLeft />, path: '/withdraw' },
  { text: 'Notifications', icon: <FiBell />, path: '/notifications' },
];

const DEMO_ACCOUNT: NavItem[] = [
  { text: 'Profile', icon: <FiUser />, path: '/profile' },
  { text: 'Settings', icon: <FiSettings />, path: '/settings' },
];

// Without the demo, the main section is the real app only.
const MAIN: NavItem[] = SHOW_UI_DEMO ? [HOME, TRACKER, MARKETS, ...DEMO_MAIN] : [HOME, TRACKER, MARKETS];
const ACCOUNT: NavItem[] = SHOW_UI_DEMO ? DEMO_ACCOUNT : [];
const SUPPORT: NavItem[] = [HELP];

const LOGIN: NavItem = { text: 'Log in', icon: <FiLogIn />, path: '/login' };
const SIGNUP: NavItem = { text: 'Sign up', icon: <FiUserPlus />, path: '/signup' };

type SidebarProps = { mobileOpen?: boolean; onClose?: () => void };

const SidebarPanel: React.FC<{ onNavigate: () => void; layoutGroup: string }> = ({ onNavigate, layoutGroup }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const isActive = (path: string) => location.pathname === path || (path === '/profile' && location.pathname === '/security');
  const [notes] = useLocalState<{ read: boolean }[]>('meridianfi-notifications', NOTIFICATION_SEED);
  const unread = notes.filter((n) => !n.read).length;
  const { user, configured, signOut } = useAuth();
  const authItems: NavItem[] = configured && !user ? [LOGIN, SIGNUP] : [];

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
          {item.badge ? <span className="ax-nav__badge">{item.badge}</span> : null}
        </button>
      );
    });

  return (
    <aside className="ax-side" aria-label="Main navigation">
      <Link to="/" className="ax-logo"><img src={atlasLogo} alt="" />Meridianfi</Link>
      <div className="ax-side__label">Menu</div>
      <nav className="ax-nav">{renderItems(MAIN)}</nav>
      <div className="ax-side__label">Tools</div>
      <nav className="ax-nav">{renderItems(TOOL_ITEMS)}</nav>
      {(ACCOUNT.length > 0 || authItems.length > 0 || user) && (
        <>
          <div className="ax-side__label">Account</div>
          <nav className="ax-nav">
            {renderItems([...ACCOUNT, ...authItems])}
            {user && (
              <button onClick={() => { signOut(); onNavigate(); }}>
                <FiLogIn />
                <span>Sign out</span>
              </button>
            )}
          </nav>
          {user && <div className="ax-side__label" style={{ marginTop: 4, overflowWrap: 'anywhere' }}>{user.email}</div>}
        </>
      )}
      <div className="ax-side__label">Support</div>
      <nav className="ax-nav">{renderItems(SUPPORT)}</nav>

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
