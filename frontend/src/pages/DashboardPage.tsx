import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Flame, Mic, Clock, MessageSquare, Users, TrendingUp, Lock } from 'lucide-react';
import { api } from '../api/client';
import type { CoachReport, SessionMode, TargetRole, UserProfile } from '../types/interviewiq';
import { LevelBadge } from '../components/ScoreCard';

interface DashboardPageProps {
  user: UserProfile;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ user }) => {
  const navigate = useNavigate();
  const [reports, setReports] = useState<CoachReport[]>([]);
  const [selectedRole, setSelectedRole] = useState<TargetRole>(user.target_role || 'hr_round');
  const [questionCount, setQuestionCount] = useState(3);

  useEffect(() => {
    api.getUserReports(user.id).then(setReports).catch(() => setReports([]));
  }, [user.id]);

  const latest = reports.length > 0 ? reports[reports.length - 1] : null;
  const firstScore = reports.length > 0 ? reports[0].overall_score : null;
  const scoreDelta = latest && firstScore !== null ? Math.round((latest.overall_score - firstScore) * 10) / 10 : 0;

  const launchMode = (mode: SessionMode) => {
    navigate(`/interview?mode=${mode}&role=${selectedRole}&count=${questionCount}`);
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:py-10 sm:px-6 lg:px-8">
      {/* Header & Streak */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-borderline pb-6">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-forest">
            {user.college} · {user.course}
          </div>
          <h1 className="mt-1 font-display text-3xl font-semibold text-ink">
            Welcome back, {user.name.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-muted">
            Goal habit: 2 short mock rounds per week builds steady placement-day confidence.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-borderline bg-white px-4 py-2.5">
            <Flame className="h-4 w-4 text-terracotta" />
            <div>
              <div className="font-mono text-sm font-semibold text-ink">{user.streak_days} session streak</div>
              <div className="text-[11px] text-muted">{reports.length} completed</div>
            </div>
          </div>
          {latest && (
            <Link
              to={`/report/${latest.report_id}`}
              className="flex items-center gap-2 rounded-xl border border-borderline bg-white px-4 py-2.5 hover:border-forest transition-colors"
            >
              <TrendingUp className="h-4 w-4 text-forest" />
              <div>
                <div className="font-mono text-sm font-semibold text-ink">
                  Latest: {latest.overall_score}{' '}
                  {reports.length > 1 && (
                    <span className={scoreDelta >= 0 ? 'text-forest' : 'text-terracotta'}>
                      ({scoreDelta >= 0 ? `+${scoreDelta}` : scoreDelta})
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-muted">View last report →</div>
              </div>
            </Link>
          )}
        </div>
      </div>

      {/* Target Role & Question Count Bar */}
      <section className="mt-8 rounded-2xl border border-borderline bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-ink">1. Pick your focus &amp; length</h2>
            <p className="text-xs text-muted">Questions adapt dynamically with follow-ups based on what you say.</p>
          </div>
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 w-full md:w-auto">
            <select
              aria-label="Target interview role"
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value as TargetRole)}
              className="w-full sm:w-auto rounded-lg border border-borderline bg-paper px-3 py-2.5 text-sm font-medium text-ink"
            >
              <option value="hr_round">HR &amp; Behavioural Round</option>
              <option value="software">Software Engineering</option>
              <option value="core_engineering">Core Engineering (ECE/Mech/Civil)</option>
              <option value="communication_round">Communication Screening</option>
            </select>

            <select
              aria-label="Question count"
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-full sm:w-auto rounded-lg border border-borderline bg-paper px-3 py-2.5 text-sm font-medium text-ink"
            >
              <option value={2}>Quick Warm-Up (2 questions)</option>
              <option value={3}>Standard Round (3 questions)</option>
              <option value={5}>Full Placement Mock (5 questions)</option>
            </select>
          </div>
        </div>
      </section>

      {/* Mode Selection */}
      <section className="mt-6">
        <h2 className="font-display text-xl font-semibold text-ink">2. Choose an interview mode</h2>
        <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col justify-between rounded-2xl border border-borderline bg-white p-5">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-md bg-forest-soft px-2.5 py-1 text-xs font-semibold text-forest">
                <Mic className="h-3.5 w-3.5" />
                <span>Fear Reduction</span>
              </div>
              <h3 className="mt-3 font-display text-xl font-semibold text-ink">Practice Mode</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Unpressured warm-up with gentle coaching hints before each question and encouraging follow-ups.
              </p>
            </div>
            <button
              type="button"
              onClick={() => launchMode('practice')}
              className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-lg bg-forest px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest-dark transition-colors"
            >
              <span>Start Practice</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-borderline bg-white p-5">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-md bg-terracotta-soft px-2.5 py-1 text-xs font-semibold text-terracotta">
                <Clock className="h-3.5 w-3.5" />
                <span>Timed Simulation</span>
              </div>
              <h3 className="mt-3 font-display text-xl font-semibold text-ink">Mock Interview</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Realistic panel pacing with live timer, adaptive probing follow-ups, and full weighted scorecard.
              </p>
            </div>
            <button
              type="button"
              onClick={() => launchMode('mock')}
              className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-lg border border-ink bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-ink/90 transition-colors"
            >
              <span>Start Timed Mock</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-borderline bg-white p-5">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-md bg-stone px-2.5 py-1 text-xs font-semibold text-ink">
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Campus Screening</span>
              </div>
              <h3 className="mt-3 font-display text-xl font-semibold text-ink">Communication Round</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Covers &ldquo;Tell me about yourself&rdquo;, Picture Description, 60-second Topic Talk, and Situational prompts.
              </p>
            </div>
            <button
              type="button"
              onClick={() => launchMode('communication')}
              className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-lg border border-borderline bg-paper px-4 py-2.5 text-sm font-semibold text-ink hover:bg-stone transition-colors"
            >
              <span>Start Comm Round</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-dashed border-borderline bg-stone/40 p-5">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-md bg-white px-2.5 py-1 text-xs font-medium text-muted border border-borderline">
                <Lock className="h-3.5 w-3.5" />
                <span>Phase 2 Roadmap</span>
              </div>
              <h3 className="mt-3 font-display text-xl font-semibold text-ink">Group Discussion</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Multi-speaker turn-taking and polite interruption practice arrives in Phase 2 after 1-on-1 pilot rollout.
              </p>
            </div>
            <div className="mt-5 inline-flex items-center gap-2 text-xs font-medium text-muted">
              <Users className="h-4 w-4" />
              <span>Scheduled after v1 pilot</span>
            </div>
          </div>
        </div>
      </section>

      {/* Recent Reports Table */}
      <section className="mt-10 rounded-2xl border border-borderline bg-white p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-ink">Recent Sessions</h2>
            <p className="text-xs text-muted">Click any session to review timestamped moments and your 7-day plan.</p>
          </div>
          <Link to="/progress" className="text-xs font-semibold text-forest hover:underline">
            Full Progress Trends →
          </Link>
        </div>

        {reports.length === 0 ? (
          <div className="mt-6 rounded-xl bg-stone/50 p-6 text-center text-sm text-muted">
            No completed sessions yet. Start with a 2-question Practice warm-up above!
          </div>
        ) : (
          <>
            {/* Mobile Stacked Cards */}
            <div className="mt-4 space-y-3 sm:hidden">
              {[...reports].reverse().map((r) => (
                <Link
                  key={r.report_id}
                  to={`/report/${r.report_id}`}
                  className="block rounded-xl border border-borderline bg-paper p-4 hover:border-forest transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-muted">{new Date(r.created_at).toLocaleDateString()}</span>
                    <LevelBadge level={r.overall_level} />
                  </div>
                  <div className="mt-2 flex items-baseline justify-between">
                    <div>
                      <div className="text-sm font-semibold capitalize text-ink">{r.mode} Mode</div>
                      <div className="text-xs text-muted">{r.target_role.replace('_', ' ')}</div>
                    </div>
                    <div className="font-mono text-xl font-bold text-ink">{r.overall_score}</div>
                  </div>
                </Link>
              ))}
            </div>

            {/* Tablet & Desktop Table */}
            <div className="mt-4 hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-borderline text-xs uppercase tracking-wider text-muted">
                    <th className="py-2.5 pr-4">Date</th>
                    <th className="py-2.5 pr-4">Mode</th>
                    <th className="py-2.5 pr-4">Role</th>
                    <th className="py-2.5 pr-4">Overall Score</th>
                    <th className="py-2.5 pr-4">Level</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borderline/60">
                  {[...reports].reverse().map((r) => (
                    <tr key={r.report_id} className="hover:bg-paper">
                      <td className="py-3 pr-4 font-mono text-xs text-muted">
                        {new Date(r.created_at).toLocaleDateString()}
                      </td>
                      <td className="py-3 pr-4 capitalize font-medium text-ink">{r.mode}</td>
                      <td className="py-3 pr-4 text-muted">{r.target_role.replace('_', ' ')}</td>
                      <td className="py-3 pr-4 font-mono font-semibold text-ink">{r.overall_score}</td>
                      <td className="py-3 pr-4">
                        <LevelBadge level={r.overall_level} />
                      </td>
                      <td className="py-3 text-right">
                        <Link to={`/report/${r.report_id}`} className="text-xs font-semibold text-forest hover:underline">
                          Open Report
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </main>
  );
};
