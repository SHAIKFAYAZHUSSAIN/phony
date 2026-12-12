import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Download, Printer, Flag, AlertTriangle, Check } from 'lucide-react';
import { api } from '../api/client';
import { LevelBadge } from '../components/ScoreCard';
import type { FacultyAnalytics } from '../types/interviewiq';

export const FacultyDashboardPage: React.FC = () => {
  const [data, setData] = useState<FacultyAnalytics | null>(null);
  const [selectedDept, setSelectedDept] = useState('Computer Science');
  const [weights, setWeights] = useState({
    content_weight: 25,
    english_weight: 20,
    delivery_weight: 20,
    body_weight: 20,
    confidence_weight: 15,
  });
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const loadAnalytics = () => {
    api.getFacultyAnalytics().then((res) => {
      setData(res);
      const matched = res.rubrics.find((r) => r.department === selectedDept);
      if (matched) {
        setWeights({
          content_weight: matched.content_weight,
          english_weight: matched.english_weight,
          delivery_weight: matched.delivery_weight,
          body_weight: matched.body_weight,
          confidence_weight: matched.confidence_weight,
        });
      }
    });
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const handleDeptChange = (dept: string) => {
    setSelectedDept(dept);
    const matched = data?.rubrics.find((r) => r.department === dept);
    if (matched) {
      setWeights({
        content_weight: matched.content_weight,
        english_weight: matched.english_weight,
        delivery_weight: matched.delivery_weight,
        body_weight: matched.body_weight,
        confidence_weight: matched.confidence_weight,
      });
    }
  };

  const weightSum =
    weights.content_weight +
    weights.english_weight +
    weights.delivery_weight +
    weights.body_weight +
    weights.confidence_weight;

  const handleSaveWeights = async (e: React.FormEvent) => {
    e.preventDefault();
    if (weightSum !== 100) return;
    await api.updateRubricWeights({ department: selectedDept, ...weights });
    setSavedNotice(`Saved rubric weights for ${selectedDept}.`);
    loadAnalytics();
    window.setTimeout(() => setSavedNotice(null), 3000);
  };

  if (!data) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-12 text-center text-sm text-muted">
        Loading placement cell analytics...
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-borderline pb-6">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-forest">
            Faculty &amp; Placement Cell
          </div>
          <h1 className="mt-1 font-display text-3xl font-semibold text-ink">Batch Readiness Analytics</h1>
          <p className="mt-1 text-sm text-muted">
            Scores and cohort trends only—student videos and raw audio remain private on device.
          </p>
        </div>

        <div className="no-print flex flex-wrap gap-2.5">
          <a
            href="/api/faculty/export/csv"
            className="inline-flex items-center gap-1.5 rounded-lg border border-borderline bg-white px-3.5 py-2 text-xs font-semibold text-ink hover:bg-stone"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Excel / CSV</span>
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-forest px-3.5 py-2 text-xs font-semibold text-white hover:bg-forest-dark"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print PDF Summary</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[
          { label: 'Active Students', value: data.summary.total_students, sub: `${data.summary.adoption_rate_pct}% adoption` },
          { label: 'Sessions Completed', value: data.summary.total_sessions, sub: 'Across all modes' },
          { label: 'Batch Avg Score', value: data.summary.batch_avg_score, sub: 'Scale 15–98' },
          { label: 'Flagged Reports', value: data.summary.flagged_count, sub: 'Human-in-the-loop review' },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-xl border border-borderline bg-white p-4 sm:p-5">
            <div className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-muted">{kpi.label}</div>
            <div className="mt-1 font-mono text-2xl sm:text-3xl font-semibold text-ink">{kpi.value}</div>
            <div className="mt-1 text-[11px] sm:text-xs text-muted">{kpi.sub}</div>
          </div>
        ))}
      </div>

      {/* Cohort Weak Areas Chart + Students Needing Help */}
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <section className="lg:col-span-7 min-w-0 rounded-2xl border border-borderline bg-white p-5 sm:p-6">
          <h2 className="font-display text-xl font-semibold text-ink">Cohort Performance by Skill Area</h2>
          <p className="text-xs text-muted">Helps faculty target workshops on the weakest placement skills.</p>

          {/* Mobile Stacked Skill Bars */}
          <div className="mt-4 space-y-3 sm:hidden">
            {data.area_averages.map((item) => (
              <div key={item.area}>
                <div className="flex items-center justify-between text-xs font-medium text-ink">
                  <span>{item.area}</span>
                  <span className="font-mono font-semibold">{item.avg_score}</span>
                </div>
                <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-stone">
                  <div className="h-full rounded-full bg-forest" style={{ width: `${Math.min(100, item.avg_score)}%` }} />
                </div>
              </div>
            ))}
          </div>

          {/* Tablet & Desktop Horizontal Bar Chart */}
          <div className="mt-5 hidden sm:block h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.area_averages} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4DDD2" />
                <XAxis type="number" domain={[0, 100]} stroke="#525C65" fontSize={12} />
                <YAxis dataKey="area" type="category" width={160} stroke="#182026" fontSize={11} />
                <Tooltip />
                <Bar dataKey="avg_score" name="Batch Avg" fill="#1B5E4A" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-5 min-w-0 rounded-2xl border border-borderline bg-white p-5 sm:p-6">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-ink">
            <AlertTriangle className="h-4 w-4 text-terracotta" />
            <span>Students Needing Mentoring</span>
          </h2>
          <p className="text-xs text-muted">Bottom-scoring cohort members for supportive 1-on-1 faculty follow-up.</p>
          <div className="mt-4 space-y-3">
            {data.students_needing_help.length === 0 ? (
              <div className="rounded-xl bg-paper p-4 text-xs text-muted">All active students are scoring above 72.</div>
            ) : (
              data.students_needing_help.map((s) => (
                <div key={s.user_id} className="flex items-center justify-between rounded-xl border border-borderline bg-paper p-3.5">
                  <div>
                    <div className="text-sm font-semibold text-ink">{s.name}</div>
                    <div className="text-xs text-muted">
                      {s.department} · Focus: <strong className="text-terracotta">{s.weakest_area}</strong>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-lg font-semibold text-ink">{s.latest_score}</div>
                    <Link to={`/report/${s.latest_report_id}`} className="text-[11px] font-semibold text-forest hover:underline">
                      Review →
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Department Rubric Weights + Flagged Reports */}
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <section className="lg:col-span-6 rounded-2xl border border-borderline bg-white p-6">
          <h2 className="font-display text-xl font-semibold text-ink">Department Scoring Rubric Weights</h2>
          <p className="text-xs text-muted">Adjust weights per department (must total 100%).</p>

          <form onSubmit={handleSaveWeights} className="mt-4 space-y-3">
            <select
              value={selectedDept}
              onChange={(e) => handleDeptChange(e.target.value)}
              className="w-full rounded-lg border border-borderline bg-paper px-3 py-2 text-sm font-medium text-ink"
            >
              {data.rubrics.map((r) => (
                <option key={r.department} value={r.department}>
                  {r.department}
                </option>
              ))}
            </select>

            {[
              { key: 'content_weight', label: 'Content & Relevance' },
              { key: 'english_weight', label: 'English (Grammar & Vocab)' },
              { key: 'delivery_weight', label: 'Fluency & Delivery' },
              { key: 'body_weight', label: 'Body Language & Presence' },
              { key: 'confidence_weight', label: 'Confidence & Structure' },
            ].map((field) => (
              <div key={field.key} className="flex items-center justify-between gap-4 text-sm">
                <label className="text-ink">{field.label}</label>
                <input
                  type="number"
                  min={5}
                  max={60}
                  value={(weights as any)[field.key]}
                  onChange={(e) => setWeights({ ...weights, [field.key]: Number(e.target.value) })}
                  className="w-20 rounded-lg border border-borderline bg-paper px-2.5 py-1.5 text-right font-mono text-sm"
                />
              </div>
            ))}

            <div className="flex items-center justify-between pt-2">
              <span className={`font-mono text-xs font-semibold ${weightSum === 100 ? 'text-forest' : 'text-crimson-ink'}`}>
                Total: {weightSum}% {weightSum !== 100 && '(Must equal 100%)'}
              </span>
              <button
                type="submit"
                disabled={weightSum !== 100}
                className="rounded-lg bg-forest px-4 py-2 text-xs font-semibold text-white hover:bg-forest-dark disabled:opacity-40"
              >
                Save Rubric Weights
              </button>
            </div>
            {savedNotice && (
              <div className="flex items-center gap-1.5 text-xs text-forest font-medium">
                <Check className="h-3.5 w-3.5" />
                <span>{savedNotice}</span>
              </div>
            )}
          </form>
        </section>

        <section className="lg:col-span-6 rounded-2xl border border-borderline bg-white p-6">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-ink">
            <Flag className="h-4 w-4 text-terracotta" />
            <span>Flagged Reports (Golden-Set QA)</span>
          </h2>
          <p className="text-xs text-muted">
            Every flagged AI report feeds into golden-set evaluation tests before prompt updates.
          </p>

          <div className="mt-4 space-y-3">
            {data.flagged_reports.length === 0 ? (
              <div className="rounded-xl bg-paper p-5 text-xs text-muted">
                No reports flagged yet. Any student or faculty flag appears here.
              </div>
            ) : (
              data.flagged_reports.map((f) => (
                <div key={f.report_id} className="rounded-xl border border-terracotta/30 bg-terracotta-soft/40 p-3.5 text-xs">
                  <div className="flex items-center justify-between font-semibold text-ink">
                    <span>{f.student_name} (Score {f.overall_score})</span>
                    <Link to={`/report/${f.report_id}`} className="text-forest hover:underline">
                      Inspect →
                    </Link>
                  </div>
                  <div className="mt-1 text-muted">Reason: {f.flag_reason}</div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Full Cohort Table (Desktop/Tablet) & Stacked Cards (Mobile) */}
      <section className="mt-8 rounded-2xl border border-borderline bg-white p-5 sm:p-6">
        <h2 className="font-display text-xl font-semibold text-ink">Student Batch Roster</h2>

        <div className="mt-4 space-y-3 sm:hidden">
          {data.students.map((s) => (
            <div key={s.user_id} className="rounded-xl border border-borderline bg-paper p-3.5 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-ink">{s.name}</div>
                  <div className="text-muted">{s.department}</div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-base font-bold text-ink">{s.latest_score}</div>
                  <LevelBadge level={s.latest_level} />
                </div>
              </div>
              <div className="mt-2 flex items-center justify-between text-muted border-t border-borderline/60 pt-2">
                <span>{s.sessions_completed} session(s)</span>
                <span className="truncate ml-2">Focus: {s.weakest_area}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 hidden sm:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-borderline text-xs uppercase tracking-wider text-muted">
                <th className="py-2.5 pr-4">Student</th>
                <th className="py-2.5 pr-4">Department</th>
                <th className="py-2.5 pr-4">Sessions</th>
                <th className="py-2.5 pr-4">Latest Score</th>
                <th className="py-2.5 pr-4">Level</th>
                <th className="py-2.5">Weakest Area</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderline/60">
              {data.students.map((s) => (
                <tr key={s.user_id}>
                  <td className="py-3 pr-4">
                    <div className="font-semibold text-ink">{s.name}</div>
                    <div className="text-xs text-muted">{s.email}</div>
                  </td>
                  <td className="py-3 pr-4 text-muted">{s.department}</td>
                  <td className="py-3 pr-4 font-mono">{s.sessions_completed}</td>
                  <td className="py-3 pr-4 font-mono font-semibold">{s.latest_score}</td>
                  <td className="py-3 pr-4">
                    <LevelBadge level={s.latest_level} />
                  </td>
                  <td className="py-3 text-xs text-muted">{s.weakest_area}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
};
