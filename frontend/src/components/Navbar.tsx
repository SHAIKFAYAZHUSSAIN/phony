import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck, LogOut, Mic, BarChart3, Users, Settings, Menu, X } from 'lucide-react';
import type { UserProfile } from '../types/interviewiq';

interface NavbarProps {
  user: UserProfile | null;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ user, onLogout }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (path: string) =>
    location.pathname === path
      ? 'text-forest font-semibold bg-forest-soft'
      : 'text-muted hover:text-ink hover:bg-stone';

  const closeMenu = () => setMobileOpen(false);

  return (
    <header className="no-print sticky top-0 z-40 border-b border-borderline bg-paper/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" onClick={closeMenu} className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-forest text-white font-serif text-lg font-semibold">
            IQ
          </div>
          <div className="truncate">
            <span className="font-display text-xl font-semibold text-ink tracking-tight">InterviewIQ</span>
            <span className="hidden sm:inline-block ml-2 rounded border border-borderline bg-stone px-1.5 py-0.5 text-[11px] font-medium text-muted">
              Campus Coach
            </span>
          </div>
        </Link>

        {/* Desktop & Tablet Navigation */}
        <nav className="hidden md:flex items-center gap-1.5 lg:gap-2 text-sm">
          {!user ? (
            <>
              <a href="/#how-it-works" className="rounded-lg px-3 py-1.5 text-muted hover:text-ink">
                How it works
              </a>
              <a href="/#privacy" className="rounded-lg px-3 py-1.5 text-muted hover:text-ink">
                Privacy
              </a>
              <Link
                to="/interview?quick=1"
                className="rounded-lg border border-borderline bg-white px-3 py-1.5 font-medium text-ink hover:bg-stone transition-colors"
              >
                Live Prototype
              </Link>
              <Link
                to="/login"
                className="rounded-lg bg-forest px-3.5 py-1.5 font-medium text-white hover:bg-forest-dark transition-colors"
              >
                College Sign In
              </Link>
            </>
          ) : (
            <>
              {user.role === 'student' && (
                <>
                  <Link to="/dashboard" className={`rounded-lg px-3 py-1.5 transition-colors ${isActive('/dashboard')}`}>
                    Dashboard
                  </Link>
                  <Link
                    to="/interview"
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors ${isActive('/interview')}`}
                  >
                    <Mic className="h-3.5 w-3.5" />
                    <span>Studio</span>
                  </Link>
                  <Link
                    to="/progress"
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors ${isActive('/progress')}`}
                  >
                    <BarChart3 className="h-3.5 w-3.5" />
                    <span>Progress</span>
                  </Link>
                </>
              )}
              {user.role === 'faculty' && (
                <Link
                  to="/faculty"
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors ${isActive('/faculty')}`}
                >
                  <Users className="h-3.5 w-3.5" />
                  <span>Batch Analytics</span>
                </Link>
              )}
              {user.role === 'admin' && (
                <>
                  <Link to="/faculty" className={`rounded-lg px-3 py-1.5 transition-colors ${isActive('/faculty')}`}>
                    Analytics
                  </Link>
                  <Link
                    to="/admin"
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors ${isActive('/admin')}`}
                  >
                    <Settings className="h-3.5 w-3.5" />
                    <span>Admin</span>
                  </Link>
                </>
              )}

              <div className="ml-2 flex items-center gap-2.5 border-l border-borderline pl-3">
                <div className="hidden lg:block text-right leading-tight">
                  <div className="text-xs font-semibold text-ink">{user.name}</div>
                  <div className="text-[11px] text-muted capitalize">{user.role} · {user.batch}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onLogout();
                    navigate('/');
                  }}
                  title="Sign out"
                  className="inline-flex items-center gap-1 rounded-lg border border-borderline bg-white px-2.5 py-1.5 text-xs font-medium text-muted hover:text-ink hover:bg-stone"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign out</span>
                </button>
              </div>
            </>
          )}
        </nav>

        {/* Mobile Quick Action + Menu Toggle */}
        <div className="flex items-center gap-2 md:hidden">
          {!user && (
            <Link
              to="/login"
              onClick={closeMenu}
              className="rounded-lg bg-forest px-3 py-1.5 text-xs font-semibold text-white hover:bg-forest-dark"
            >
              Sign In
            </Link>
          )}
          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-borderline bg-white text-ink hover:bg-stone"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-borderline bg-white px-4 py-4 md:hidden">
          {!user ? (
            <div className="flex flex-col gap-2 text-sm">
              <a href="/#how-it-works" onClick={closeMenu} className="rounded-lg px-3 py-2.5 text-ink hover:bg-stone">
                How it works
              </a>
              <a href="/#privacy" onClick={closeMenu} className="rounded-lg px-3 py-2.5 text-ink hover:bg-stone">
                Privacy &amp; DPDP 2023
              </a>
              <Link
                to="/interview?quick=1"
                onClick={closeMenu}
                className="rounded-lg border border-borderline bg-paper px-3 py-2.5 font-medium text-ink"
              >
                Try Live Mic &amp; Cam Prototype
              </Link>
              <Link
                to="/login"
                onClick={closeMenu}
                className="rounded-lg bg-forest px-3 py-2.5 text-center font-semibold text-white"
              >
                Open College Portal
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-2 text-sm">
              <div className="mb-1 rounded-lg bg-paper px-3 py-2 border border-borderline/70">
                <div className="text-xs font-semibold text-ink">{user.name}</div>
                <div className="text-[11px] text-muted capitalize">{user.role} · {user.batch}</div>
              </div>

              {user.role === 'student' && (
                <>
                  <Link to="/dashboard" onClick={closeMenu} className={`rounded-lg px-3 py-2.5 ${isActive('/dashboard')}`}>
                    Dashboard
                  </Link>
                  <Link to="/interview" onClick={closeMenu} className={`rounded-lg px-3 py-2.5 ${isActive('/interview')}`}>
                    Interview Studio
                  </Link>
                  <Link to="/progress" onClick={closeMenu} className={`rounded-lg px-3 py-2.5 ${isActive('/progress')}`}>
                    Progress &amp; Privacy
                  </Link>
                </>
              )}
              {user.role === 'faculty' && (
                <Link to="/faculty" onClick={closeMenu} className={`rounded-lg px-3 py-2.5 ${isActive('/faculty')}`}>
                  Batch Analytics
                </Link>
              )}
              {user.role === 'admin' && (
                <>
                  <Link to="/faculty" onClick={closeMenu} className={`rounded-lg px-3 py-2.5 ${isActive('/faculty')}`}>
                    Batch Analytics
                  </Link>
                  <Link to="/admin" onClick={closeMenu} className={`rounded-lg px-3 py-2.5 ${isActive('/admin')}`}>
                    Admin Console
                  </Link>
                </>
              )}

              <button
                type="button"
                onClick={() => {
                  closeMenu();
                  onLogout();
                  navigate('/');
                }}
                className="mt-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-borderline bg-paper px-3 py-2.5 text-xs font-semibold text-muted hover:text-ink"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign out</span>
              </button>
            </div>
          )}
        </div>
      )}

      <div className="border-t border-borderline/60 bg-stone/60 px-4 py-1 text-[11px] text-muted flex items-center justify-center gap-1.5 text-center">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-forest" />
        <span className="truncate sm:whitespace-normal">
          On-device camera landmarks only — raw video never leaves your browser.
        </span>
      </div>
    </header>
  );
};
