import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Printer, Flag, CheckCircle2, Clock, Sparkles, ArrowLeft, AlertCircle } from 'lucide-react';
import { api } from '../api/client';
import { LevelBadge, ScoreCard } from '../components/ScoreCard';
import type { CoachReport } from '../types/interviewiq';

export const ReportPage: React.FC = () => {
  const { reportId } = useParams<{ reportId: string }>();
  const [report, setReport] = useState<CoachReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [flagOpen, setFlagOpen] = useState(false);
  const [flagReason, setFlagReason] = useState('');
  const [flagDone, setFlagDone] = useState(false);

  useEffect(() => {
    if (!reportId) return;
    api
      .getReport(reportId)
      .then((rep) => {
        setReport(rep);
        setFlagDone(rep.flagged);
      })
      .finally(() => setLoading(false));
  }, [reportId]);

  const handleSubmitFlag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!report || !flagReason.trim()) return;
    await api.flagReport(report.report_id, flagReason.trim());
    setFlagDone(true);
    setFlagOpen(false);
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-14 text-center text-sm text-muted">
        Loading coaching report...
      </main>
    );
  }

  if (!report) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-14 text-center">
        <h1 className="font-display text-2xl font-semibold text-ink">Report not found</h1>
        <Link to="/dashboard" className="mt-4 inline-block text-sm font-semibold text-forest hover:underline">
          Return to Dashboard
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:py-10 sm:px-6 lg:px-8">
      {/* Top Action Bar */}
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Dashboard</span>
        </Link>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-borderline bg-white px-3.5 py-2 text-xs font-semibold text-ink hover:bg-stone"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Export PDF / Print</span>
          </button>
          <button
            type="button"
            onClick={() => setFlagOpen((v) => !v)}
            disabled={flagDone}
            className="inline-flex items-center gap-1.5 rounded-lg border border-borderline bg-white px-3.5 py-2 text-xs font-semibold text-muted hover:text-ink disabled:opacity-60"
          >
            <Flag className="h-3.5 w-3.5" />
            <span>{flagDone ? 'Flagged for Faculty Review' : 'Flag Report'}</span>
          </button>
        </div>
      </div>

      {flagOpen && (
        <form onSubmit={handleSubmitFlag} className="no-print mb-6 rounded-xl border border-terracotta/40 bg-terracotta-soft/50 p-4">
          <label className="block text-xs font-semibold text-ink">
            Why should faculty/golden-set reviewers inspect this report?
          </label>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              required
              value={flagReason}
              onChange={(e) => setFlagReason(e.target.value)}
              placeholder="e.g. Transcript misheard technical terms or scoring felt off"
              className="flex-1 rounded-lg border border-borderline bg-white px-3 py-2 text-sm"
            />
            <button type="submit" className="rounded-lg bg-terracotta px-4 py-2 text-xs font-semibold text-white">
              Submit Flag
            </button>
          </div>
        </form>
      )}

      {/* Summary Hero */}
      <section className="rounded-2xl border border-borderline bg-white p-6 sm:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-muted">
              <span className="uppercase">{report.mode} mode</span>
              <span>·</span>
              <span>{report.target_role.replace('_', ' ')}</span>
              <span>·</span>
              <span>{report.rubric_version}</span>
            </div>
            <h1 className="mt-2 font-display text-3xl font-semibold text-ink">Your Interview Coaching Report</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-forest font-medium">
              &ldquo;{report.encouraging_line}&rdquo;
            </p>
          </div>

          <div className="shrink-0 rounded-2xl border border-borderline bg-paper px-5 py-4 flex items-center justify-between md:block md:text-center">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted">Overall Score</div>
            <div className="flex items-center gap-3 md:block">
              <div className="md:mt-1 font-mono text-3xl sm:text-4xl font-bold text-ink">{report.overall_score}</div>
              <div className="md:mt-2">
                <LevelBadge level={report.overall_level} />
              </div>
            </div>
          </div>
        </div>

        {/* Top 3 Strengths & Top 3 Fixes */}
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <div className="rounded-xl border border-forest/20 bg-forest-soft/40 p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-forest">
              <CheckCircle2 className="h-4 w-4" />
              <span>Top 3 Strengths</span>
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-ink">
              {report.top_strengths.map((s) => (
                <li key={s}>• {s}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-terracotta/25 bg-terracotta-soft/40 p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-terracotta">
              <AlertCircle className="h-4 w-4" />
              <span>Top 3 Things to Practise Next</span>
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-ink">
              {report.top_fixes.map((f) => (
                <li key={f}>• {f}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Weighted 5-Area Scorecard */}
      <section className="mt-8">
        <h2 className="font-display text-2xl font-semibold text-ink">Weighted Rubric Breakdown</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {report.area_scores.map((area) => (
            <ScoreCard key={area.area} area={area} />
          ))}
        </div>
      </section>

      {/* Rewritten Better Answer (fact-preserving) */}
      <section className="mt-8 rounded-2xl border border-borderline bg-white p-6">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-forest">
          <Sparkles className="h-4 w-4" />
          <span>Rewritten Sample Answer (Using Only Your Facts)</span>
        </div>
        <p className="mt-3 rounded-xl bg-paper border border-borderline/70 p-4 text-sm leading-relaxed text-ink">
          {report.rewritten_sample_answer}
        </p>

        {/* STAR & Grammar Details */}
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">STAR Structure Check</h3>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {Object.entries(report.content_summary.star_breakdown).map(([part, present]) => (
                <span
                  key={part}
                  className={`rounded-lg border px-3 py-1 text-xs font-semibold ${
                    present ? 'border-forest/30 bg-forest-soft text-forest' : 'border-borderline bg-stone text-muted'
                  }`}
                >
                  {part}: {present ? 'Present' : 'Missing'}
                </span>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">English &amp; Vocabulary Notes</h3>
            {report.language_summary.grammar_corrections.length > 0 ? (
              <ul className="mt-2 space-y-1.5 text-xs text-ink">
                {report.language_summary.grammar_corrections.map((g, idx) => (
                  <li key={idx} className="rounded-lg bg-paper p-2 border border-borderline/60">
                    <span className="line-through text-crimson-ink">{g.original}</span> →{' '}
                    <strong className="text-forest">{g.corrected}</strong> ({g.reason})
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-muted">
                No common placement-round grammar slips detected. {report.language_summary.stronger_phrases[0]}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Timestamped Moments & Body Language Hints */}
      <section className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-borderline bg-white p-6">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-ink">
            <Clock className="h-4 w-4 text-forest" />
            <span>Timestamped Moments</span>
          </h2>
          <div className="mt-4 space-y-3">
            {report.timestamped_moments.map((m, idx) => (
              <div key={idx} className="rounded-xl border border-borderline/80 bg-paper p-3.5 text-sm">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-forest">{m.timestamp_label}</span>
                  <span className="uppercase text-muted">{m.category}</span>
                </div>
                <div className="mt-1 font-medium text-ink">{m.observation}</div>
                <div className="mt-1 text-xs text-muted">{m.suggestion}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-borderline bg-white p-6">
          <h2 className="font-display text-xl font-semibold text-ink">7-Day Practice Plan</h2>
          <div className="mt-4 space-y-2.5">
            {report.seven_day_plan.map((d) => (
              <div key={d.day} className="flex items-start gap-3 rounded-xl border border-borderline/70 bg-paper p-3 text-xs">
                <span className="shrink-0 rounded bg-forest px-2 py-1 font-mono font-semibold text-white">
                  D{d.day}
                </span>
                <div>
                  <div className="font-semibold text-ink">
                    {d.focus} · <span className="font-mono text-muted">{d.duration_min} min</span>
                  </div>
                  <div className="mt-0.5 text-muted">{d.exercise}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
};
