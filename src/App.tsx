import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { SHOW_UI_DEMO } from './config/features';
import { ThemeProvider } from './contexts/ThemeContext';
import { CryptoProvider } from './contexts/CryptoContext';
import { PortfolioProvider } from './contexts/PortfolioContext';
import Dashboard from './pages/Dashboard';
import Withdraw from './pages/Withdraw';
import Portfolio from './pages/Portfolio';
import Profile from './pages/Profilesettings/Profile';
import Trade from './pages/Trade';
import Notifications from './pages/Notifications';
import Tracker from './pages/Tracker/Tracker';
import Home from './pages/Home/Home';
import ToolPage from './pages/Tools/ToolPage';
import AuthPage from './pages/Auth/AuthPage';
import { AuthProvider } from './contexts/AuthContext';
import Markets from './pages/Markets/Markets';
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
  <AuthProvider>
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/careers" element={<Careers />} />
      <Route path="/help" element={<Help />} />
      <Route path="/privacy" element={<Legal key="privacy" kind="privacy" />} />
      <Route path="/terms" element={<Legal key="terms" kind="terms" />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/signup" element={<AuthPage mode="signup" />} />
      <Route path="/*" element={<AppShell />} />
    </Routes>
  </AuthProvider>
);

// Simulated pages are sent to the tracker unless the demo is enabled.
const DemoOnly: React.FC<{ children: React.ReactElement }> = ({ children }) =>
  SHOW_UI_DEMO ? children : <Navigate to="/tracker" replace />;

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
                  <Route path="/tracker" element={<Tracker />} />
                  <Route path="/home" element={<Home />} />
                  <Route path="/tools" element={<Navigate to="/home" replace />} />
                  <Route path="/tools/:toolId" element={<ToolPage />} />
                  <Route path="/markets" element={<Markets />} />
                  <Route path="/demo" element={<DemoOnly><Dashboard /></DemoOnly>} />
                  <Route path="/dashboard" element={<DemoOnly><Dashboard /></DemoOnly>} />
                  <Route path="/portfolio" element={<DemoOnly><Portfolio /></DemoOnly>} />
                  <Route path="/withdraw" element={<DemoOnly><Withdraw /></DemoOnly>} />
                  <Route path="/profile" element={<DemoOnly><Profile /></DemoOnly>} />
                  <Route path="/settings" element={<DemoOnly><Profile tab="preferences" /></DemoOnly>} />
                  <Route path="/security" element={<DemoOnly><Profile tab="security" /></DemoOnly>} />
                  <Route path="/trade" element={<DemoOnly><Trade /></DemoOnly>} />
                  <Route path="/notifications" element={<DemoOnly><Notifications /></DemoOnly>} />
                  <Route path="/exchange" element={<DemoOnly><Exchange /></DemoOnly>} />
                  <Route path="/info" element={<DemoOnly><Dashboard /></DemoOnly>} />
                  <Route path="*" element={<DemoOnly><Dashboard /></DemoOnly>} />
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
