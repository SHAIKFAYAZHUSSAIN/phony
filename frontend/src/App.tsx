import React, { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { LandingPage } from './pages/LandingPage';
import { LoginOnboardingPage } from './pages/LoginOnboardingPage';
import { DashboardPage } from './pages/DashboardPage';
import { InterviewPage } from './pages/InterviewPage';
import { ReportPage } from './pages/ReportPage';
import { ProgressPage } from './pages/ProgressPage';
import { FacultyDashboardPage } from './pages/FacultyDashboardPage';
import { AdminPage } from './pages/AdminPage';
import type { UserProfile } from './types/interviewiq';

const STORAGE_KEY = 'interviewiq_user';

export function App() {
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as UserProfile) : null;
    } catch {
      return null;
    }
  });

  const handleAuth = (next: UserProfile) => {
    setUser(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota
    }
  };

  const handleLogout = () => {
    setUser(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col overflow-x-hidden bg-paper text-ink">
        <Navbar user={user} onLogout={handleLogout} />
        <div className="flex-1">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginOnboardingPage onAuthenticated={handleAuth} />} />
            <Route
              path="/dashboard"
              element={user ? <DashboardPage user={user} /> : <Navigate to="/login" replace />}
            />
            <Route
              path="/interview"
              element={<InterviewPage user={user} onQuickGuestLogin={handleAuth} />}
            />
            <Route path="/report/:reportId" element={<ReportPage />} />
            <Route
              path="/progress"
              element={user ? <ProgressPage user={user} /> : <Navigate to="/login" replace />}
            />
            <Route
              path="/faculty"
              element={user ? <FacultyDashboardPage /> : <Navigate to="/login?role=faculty" replace />}
            />
            <Route
              path="/admin"
              element={user ? <AdminPage /> : <Navigate to="/login?role=admin" replace />}
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
        <Footer />
      </div>
    </BrowserRouter>
  );
}

export default App;
