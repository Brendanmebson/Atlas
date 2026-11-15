import React from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { ThemeProvider } from './contexts/ThemeContext';
import { CryptoProvider } from './contexts/CryptoContext';
import { PortfolioProvider } from './contexts/PortfolioContext';
import Dashboard from './pages/Dashboard';
import Withdraw from './pages/Withdraw';
import Portfolio from './pages/Portfolio';
import Profile from './pages/Profilesettings/Profile';
import Trade from './pages/Trade';
import Notifications from './pages/Notifications';
import Exchange from './pages/Exchange';
import Landing from './pages/Landing/Landing';
import Careers from './pages/Info/Careers';
import Help from './pages/Info/Help';
import Legal from './pages/Info/Legal';
import Sidebar from './components/Sidebar';
import AppTopBar from './components/AppTopBar';
import './styles/animations.css';
import './styles/atlas-app.css';

const App: React.FC = () => (
  <Routes>
    <Route path="/" element={<Landing />} />
    <Route path="/careers" element={<Careers />} />
    <Route path="/help" element={<Help />} />
    <Route path="/privacy" element={<Legal key="privacy" kind="privacy" />} />
    <Route path="/terms" element={<Legal key="terms" kind="terms" />} />
    <Route path="/*" element={<AppShell />} />
  </Routes>
);

const AppShell: React.FC = () => {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const closeDrawer = React.useCallback(() => setMobileOpen(false), []);
  const { pathname } = useLocation();

  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <ThemeProvider>
      <CryptoProvider>
        <PortfolioProvider>
          <div className="ax ax-shell">
            <Sidebar mobileOpen={mobileOpen} onClose={closeDrawer} />
            <div className="ax-main">
              <AppTopBar onMenu={() => setMobileOpen(true)} />
              <main className="ax-content">
                <Routes>
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/portfolio" element={<Portfolio />} />
                  <Route path="/withdraw" element={<Withdraw />} />
                  <Route path="/markets" element={<Dashboard />} />
                  <Route path="/profile" element={<Profile />} />
                  <Route path="/settings" element={<Profile tab="preferences" />} />
                  <Route path="/security" element={<Profile tab="security" />} />
                  <Route path="/trade" element={<Trade />} />
                  <Route path="/notifications" element={<Notifications />} />
                  <Route path="/exchange" element={<Exchange />} />
                  <Route path="/info" element={<Dashboard />} />
                  <Route path="*" element={<Dashboard />} />
                </Routes>
              </main>
            </div>
          </div>
          <Toaster
            position="bottom-center"
            toastOptions={{ style: { borderRadius: 999, background: '#0d0d10', color: '#fff', fontFamily: 'Outfit, sans-serif' } }}
          />
        </PortfolioProvider>
      </CryptoProvider>
    </ThemeProvider>
  );
};

export default App;
