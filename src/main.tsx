import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Login from './pages/Login';
import Choose from './pages/Choose';
import Saved from './pages/Saved';
import Analysis from './pages/Analysis';
import Overview from './pages/Overview';
import Session from './pages/Session';
import Puzzles from './pages/Puzzles';
import Report from './pages/Report';
import Settings from './pages/Settings';
import CookieBanner from './components/CookieBanner';
import { GuidePage, GuidesIndex, TrainingPage } from './pages/Guides';
import { AuthProvider } from './lib/auth';
import { SettingsProvider } from './lib/settings';
import { Contact, Privacy, Terms } from './pages/Legal';
import Games from './pages/Games';
import './styles.css';

// "preview" builds are opened straight from a file, which needs hash URLs.
const Router = import.meta.env.MODE === 'preview' ? HashRouter : BrowserRouter;

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SettingsProvider>
    <AuthProvider>
      <Router>
        <ScrollToTop />
        <CookieBanner />
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/games" element={<Games />} />
            <Route path="/training" element={<Choose />} />
            <Route path="/training/saved" element={<Saved />} />
            <Route path="/training/overview" element={<Overview />} />
            <Route path="/training/session" element={<Session />} />
            <Route path="/analysis" element={<Analysis />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/report" element={<Report />} />
            <Route path="/puzzles" element={<Puzzles />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/guides" element={<GuidesIndex />} />
            <Route path="/guides/:slug" element={<GuidePage />} />
            <Route path="/chess-puzzles" element={<TrainingPage path="/chess-puzzles" />} />
            <Route path="/chess-engine-training" element={<TrainingPage path="/chess-engine-training" />} />
            <Route path="/chess-game-analysis" element={<TrainingPage path="/chess-game-analysis" />} />
            <Route path="/free-chess-game-review" element={<TrainingPage path="/free-chess-game-review" />} />
            <Route path="/chess-improvement" element={<TrainingPage path="/chess-improvement" />} />
            <Route path="/chess-training-for-club-players" element={<TrainingPage path="/chess-training-for-club-players" />} />
            <Route path="/chess-training-for-advanced-players" element={<TrainingPage path="/chess-training-for-advanced-players" />} />
          </Route>
          <Route path="/login" element={<Login />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
    </SettingsProvider>
  </StrictMode>,
);
