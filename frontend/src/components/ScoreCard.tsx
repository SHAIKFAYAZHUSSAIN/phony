import React from 'react';
import type { ScoreLevel, WeightedAreaScore } from '../types/interviewiq';

const LEVEL_STYLES: Record<ScoreLevel, string> = {
  Excellent: 'bg-forest-soft text-forest border-forest/20',
  Good: 'bg-forest-soft/70 text-forest border-forest/15',
  Developing: 'bg-amber-soft text-amber-coach border-amber-coach/25',
  'Needs work': 'bg-crimson-soft text-crimson-ink border-crimson-ink/20',
};

export const LevelBadge: React.FC<{ level: ScoreLevel }> = ({ level }) => (
  <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${LEVEL_STYLES[level]}`}>
    {level}
  </span>
);

export const ScoreCard: React.FC<{ area: WeightedAreaScore }> = ({ area }) => (
  <div className="print-break-inside-avoid rounded-xl border border-borderline bg-white p-4 sm:p-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0 flex-1">
        <div className="text-[11px] sm:text-xs font-medium uppercase tracking-wider text-muted">
          {area.measured_by} · Weight {area.weight_pct}%
        </div>
        <h3 className="mt-1 font-display text-lg font-semibold text-ink">{area.area}</h3>
      </div>
      <div className="shrink-0 text-right">
        <div className="font-mono text-2xl font-semibold text-ink">{area.score}</div>
        <div className="mt-1">
          <LevelBadge level={area.level} />
        </div>
      </div>
    </div>

    <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-stone">
      <div
        className="h-full rounded-full bg-forest transition-all duration-300"
        style={{ width: `${Math.min(100, Math.max(8, area.score))}%` }}
      />
    </div>

    <p className="mt-3 text-sm leading-relaxed text-muted">{area.evidence_line}</p>
  </div>
);
