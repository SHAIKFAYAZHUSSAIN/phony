import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, GraduationCap, Users, Shield } from 'lucide-react';
import { api } from '../api/client';
import type { TargetRole, UserProfile, UserRole } from '../types/interviewiq';

interface LoginOnboardingPageProps {
  onAuthenticated: (user: UserProfile) => void;
}

const DEMO_ACCOUNTS: { label: string; email: string; role: UserRole; desc: string }[] = [
  {
    label: 'Ananya Sharma (Student)',
    email: 'ananya.sharma@rvit.edu.in',
    role: 'student',
    desc: 'B.Tech CSE · 3 historical sessions & trend line',
  },
  {
    label: 'Prof. Meera Deshmukh (Faculty)',
    email: 'prof.meera@rvit.edu.in',
    role: 'faculty',
    desc: 'Placement Cell · Batch analytics & rubric editor',
  },
  {
    label: 'Campus Admin',
    email: 'admin@rvit.edu.in',
    role: 'admin',
    desc: 'Batches, question banks & user role console',
  },
];

export const LoginOnboardingPage: React.FC<LoginOnboardingPageProps> = ({ onAuthenticated }) => {
  const [searchParams] = useSearchParams();
  const initialRole = (searchParams.get('role') as UserRole) || 'student';
  const navigate = useNavigate();

  const [step, setStep] = useState<'login' | 'onboarding'>('login');
  const [email, setEmail] = useState('ananya.sharma@rvit.edu.in');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>(initialRole);
  const [course, setCourse] = useState('B.Tech CSE');
  const [batch, setBatch] = useState('CSE 2027 (Final Year)');
  const [targetRole, setTargetRole] = useState<TargetRole>('software');
  const [languageComfort, setLanguageComfort] = useState('comfortable_with_hints');
  const [pendingUser, setPendingUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const routeAfterAuth = (user: UserProfile) => {
    onAuthenticated(user);
    if (user.role === 'faculty') navigate('/faculty');
    else if (user.role === 'admin') navigate('/admin');
    else navigate('/dashboard');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const user = await api.login({ email, name: name || undefined, role, course, batch, target_role: targetRole });
      if (user.role === 'student') {
        setPendingUser(user);
        setCourse(user.course);
        setBatch(user.batch);
        setTargetRole(user.target_role);
        setLanguageComfort(user.language_comfort);
        setStep('onboarding');
      } else {
        routeAfterAuth(user);
      }
    } catch (err: any) {
      setError(err.message || 'Could not reach InterviewIQ backend. Check that FastAPI is running on port 8000.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async (demo: (typeof DEMO_ACCOUNTS)[number]) => {
    setError(null);
    setLoading(true);
    try {
      const user = await api.login({ email: demo.email, role: demo.role });
      routeAfterAuth(user);
    } catch (err: any) {
      setError(err.message || 'Login failed. Ensure backend server is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingUser) return;
    setLoading(true);
    try {
      const dept =
        course.toLowerCase().includes('ece')
          ? 'Electronics & ECE'
          : course.toLowerCase().includes('mech')
          ? 'Mechanical Engineering'
          : 'Computer Science';
      const updated = await api.updateOnboarding(pendingUser.id, {
        course,
        department: dept,
        batch,
        target_role: targetRole,
        language_comfort: languageComfort,
      });
      routeAfterAuth(updated);
    } catch (err: any) {
      setError(err.message || 'Could not save onboarding preferences.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:py-12 sm:px-6 lg:px-8">
      {step === 'login' ? (
        <div className="grid gap-6 lg:gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7 min-w-0 rounded-2xl border border-borderline bg-white p-5 sm:p-8">
            <h1 className="font-display text-3xl font-semibold text-ink">College Email Sign In</h1>
            <p className="mt-1.5 text-sm text-muted">
              Sign in with your campus email to save progress, or pick a ready sample account on the right.
            </p>

            {error && (
              <div className="mt-4 rounded-lg border border-crimson-ink/30 bg-crimson-soft px-4 py-3 text-xs text-crimson-ink">
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-muted">Role</label>
                <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    { id: 'student', label: 'Student', icon: GraduationCap },
                    { id: 'faculty', label: 'Faculty', icon: Users },
                    { id: 'admin', label: 'Admin', icon: Shield },
                  ].map((r) => {
                    const Icon = r.icon;
                    const active = role === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setRole(r.id as UserRole)}
                        className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors ${
                          active ? 'border-forest bg-forest-soft text-forest' : 'border-borderline bg-paper text-muted hover:text-ink'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{r.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="college-email" className="block text-sm font-medium text-ink">
                  College Email
                </label>
                <input
                  id="college-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@college.edu.in"
                  className="mt-1.5 w-full rounded-lg border border-borderline bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-forest focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="full-name" className="block text-sm font-medium text-ink">
                  Full Name <span className="text-xs font-normal text-muted">(optional for returning users)</span>
                </label>
                <input
                  id="full-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Aditya Kulkarni"
                  className="mt-1.5 w-full rounded-lg border border-borderline bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-forest focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-forest px-4 py-3 text-sm font-semibold text-white hover:bg-forest-dark disabled:opacity-60 transition-colors"
              >
                <span>{loading ? 'Signing in...' : role === 'student' ? 'Continue to 2-Min Onboarding' : 'Enter Workspace'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl border border-borderline bg-stone/70 p-6">
              <div className="text-xs font-semibold uppercase tracking-wider text-forest">Instant Campus Accounts</div>
              <h2 className="mt-1 font-display text-xl font-semibold text-ink">Jump straight into a seeded profile</h2>
              <div className="mt-4 space-y-2.5">
                {DEMO_ACCOUNTS.map((demo) => (
                  <button
                    key={demo.email}
                    type="button"
                    disabled={loading}
                    onClick={() => handleQuickDemo(demo)}
                    className="w-full rounded-xl border border-borderline bg-white p-3.5 text-left hover:border-forest transition-colors"
                  >
                    <div className="text-sm font-semibold text-ink">{demo.label}</div>
                    <div className="mt-0.5 text-xs text-muted">{demo.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="mx-auto max-w-xl rounded-2xl border border-borderline bg-white p-6 sm:p-8">
          <div className="font-mono text-xs font-semibold uppercase tracking-wider text-forest">Step 1 · 2-Minute Onboarding</div>
          <h1 className="mt-1 font-display text-3xl font-semibold text-ink">Tailor your practice rounds</h1>
          <p className="mt-1.5 text-sm text-muted">
            Your answers here set your question bank and coaching tone—never used to restrict your practice.
          </p>

          <form onSubmit={handleSaveOnboarding} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-ink">Course / Branch</label>
                <select
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-borderline bg-paper px-3 py-2.5 text-sm text-ink"
                >
                  <option value="B.Tech CSE">B.Tech CSE / IT</option>
                  <option value="B.Tech ECE">B.Tech ECE / EEE</option>
                  <option value="B.Tech Mechanical">B.Tech Mechanical / Civil</option>
                  <option value="BBA / MBA">BBA / MBA / MCA</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-ink">Graduating Batch</label>
                <select
                  value={batch}
                  onChange={(e) => setBatch(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-borderline bg-paper px-3 py-2.5 text-sm text-ink"
                >
                  <option value="CSE 2027 (Final Year)">2027 (Final Year)</option>
                  <option value="2028 (Pre-Final Year)">2028 (Pre-Final Year)</option>
                  <option value="2029 (Second Year)">2029 (Second Year)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-ink">Primary Target Round</label>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {[
                  { id: 'hr_round', label: 'HR & Behavioural Round' },
                  { id: 'software', label: 'Software Engineering' },
                  { id: 'core_engineering', label: 'Core Engineering' },
                  { id: 'communication_round', label: 'Communication Screening' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTargetRole(opt.id as TargetRole)}
                    className={`rounded-lg border px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                      targetRole === opt.id
                        ? 'border-forest bg-forest-soft text-forest'
                        : 'border-borderline bg-paper text-ink hover:bg-stone'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-ink">English Speaking Comfort</label>
              <select
                value={languageComfort}
                onChange={(e) => setLanguageComfort(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-borderline bg-paper px-3 py-2.5 text-sm text-ink"
              >
                <option value="needs_gentle_pace">Nervous on camera — start gently with hints</option>
                <option value="comfortable_with_hints">Comfortable — want honest STAR &amp; grammar polish</option>
                <option value="fluent">Confident — challenge me with realistic follow-ups</option>
              </select>
            </div>

            <div className="flex items-center justify-between pt-3">
              <button
                type="button"
                onClick={() => pendingUser && routeAfterAuth(pendingUser)}
                className="text-sm font-medium text-muted hover:text-ink"
              >
                Skip for now
              </button>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-lg bg-forest px-5 py-2.5 text-sm font-semibold text-white hover:bg-forest-dark"
              >
                <span>Save &amp; Go to Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
};
