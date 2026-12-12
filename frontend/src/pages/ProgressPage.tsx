import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Award, Flame, Trash2, ArrowRight } from 'lucide-react';
import { api } from '../api/client';
import type { CoachReport, UserProfile } from '../types/interviewiq';

interface ProgressPageProps {
  user: UserProfile;
}

export const ProgressPage: React.FC<ProgressPageProps> = ({ user }) => {
  const [reports, setReports] = useState<CoachReport[]>([]);
  const [deletedMsg, setDeletedMsg] = useState<string | null>(null);

  useEffect(() => {
    api.getUserReports(user.id).then(setReports).catch(() => setReports([]));
  }, [user.id]);

  const chartData = reports.map((r, idx) => ({
    label: `S${idx + 1}`,
    date: new Date(r.created_at).toLocaleDateString(),
    overall: r.overall_score,
    content: r.content_summary.score,
    delivery: r.speech_summary.score,
    english: r.language_summary.score,
  }));

  const latest = reports[reports.length - 1];
  const badges = [
    {
      name: 'First Step',
      desc: 'Completed your first recorded practice round',
      earned: reports.length >= 1,
    },
    {
      name: 'Placement Habit',
      desc: 'Completed 3+ sessions (adoption benchmark)',
      earned: reports.length >= 3,
    },
    {
      name: 'Steady Pace',
      desc: 'Hit 110–150 WPM in a session',
      earned: reports.some((r) => r.speech_summary.wpm >= 110 && r.speech_summary.wpm <= 150),
    },
    {
      name: 'STAR Builder',
      desc: 'Scored 75+ on Content & Relevance',
      earned: reports.some((r) => r.content_summary.score >= 75),
    },
  ];

  const handleDeleteAll = async () => {
    const confirmed = window.confirm(
      'Delete all your InterviewIQ session transcripts and reports? This cannot be undone (DPDP Act 2023).'
    );
    if (!confirmed) return;
    const res = await api.deleteMyData(user.id);
    setReports([]);
    setDeletedMsg(res.message);
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-borderline pb-6">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-forest">Personal Growth</div>
          <h1 className="mt-1 font-display text-3xl font-semibold text-ink">Progress &amp; Consistency</h1>
          <p className="mt-1 text-sm text-muted">
            Track weekly score trends across Content, English, Fluency, and Presence.
          </p>
        </div>

        <Link
          to="/interview"
          className="inline-flex items-center gap-2 rounded-lg bg-forest px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest-dark"
        >
          <span>New Practice Session</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {deletedMsg && (
        <div className="mt-6 rounded-xl border border-forest/30 bg-forest-soft p-4 text-sm text-forest">
          {deletedMsg}
        </div>
      )}

      {/* Trend Chart */}
      <section className="mt-8 rounded-2xl border border-borderline bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold text-ink">Score Trend Across Sessions</h2>
            <p className="text-xs text-muted">Comparing overall score, content, English, and delivery over time.</p>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-stone px-3 py-1.5 text-xs font-medium text-ink">
            <Flame className="h-4 w-4 text-terracotta" />
            <span>{user.streak_days} session streak</span>
          </div>
        </div>

        {chartData.length === 0 ? (
          <div className="mt-6 rounded-xl bg-paper p-8 text-center text-sm text-muted">
            Complete at least one session to see your trend line.
          </div>
        ) : (
          <div className="mt-6 h-56 sm:h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4DDD2" />
                <XAxis dataKey="label" stroke="#525C65" fontSize={12} />
                <YAxis domain={[30, 100]} stroke="#525C65" fontSize={12} />
                <Tooltip />
                <Line type="monotone" dataKey="overall" name="Overall" stroke="#1B5E4A" strokeWidth={3} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="content" name="Content" stroke="#B85D19" strokeWidth={2} />
                <Line type="monotone" dataKey="delivery" name="Delivery" stroke="#525C65" strokeWidth={2} strokeDasharray="4 4" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Milestones & DPDP Privacy Controls */}
      <section className="mt-8 grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-2xl border border-borderline bg-white p-6">
          <h2 className="font-display text-xl font-semibold text-ink">Practice Milestones</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {badges.map((b) => (
              <div
                key={b.name}
                className={`rounded-xl border p-4 ${
                  b.earned ? 'border-forest/30 bg-forest-soft/40' : 'border-borderline bg-paper opacity-70'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Award className={`h-4 w-4 ${b.earned ? 'text-forest' : 'text-muted'}`} />
                  <span className="text-sm font-semibold text-ink">{b.name}</span>
                </div>
                <p className="mt-1 text-xs text-muted">{b.desc}</p>
                <div className="mt-2 font-mono text-[11px] font-semibold uppercase text-forest">
                  {b.earned ? 'Unlocked' : 'In progress'}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-borderline bg-white p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-ink">Your Data &amp; Privacy</h2>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Under India&apos;s DPDP Act 2023, you can erase all stored practice transcripts, metrics, and reports at
              any time. Raw video was never stored on our servers.
            </p>
            {latest && (
              <div className="mt-4 rounded-lg bg-paper border border-borderline/70 p-3 text-xs text-muted">
                Latest session: <strong className="text-ink">{new Date(latest.created_at).toLocaleDateString()}</strong>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleDeleteAll}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-crimson-ink/30 bg-crimson-soft px-4 py-2.5 text-xs font-semibold text-crimson-ink hover:bg-crimson-ink hover:text-white transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete My Practice Data</span>
          </button>
        </div>
      </section>
    </main>
  );
};
