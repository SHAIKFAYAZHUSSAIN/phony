import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Mic, Video, Shield, CheckCircle2, FileText, BarChart2, Sparkles } from 'lucide-react';

export const LandingPage: React.FC = () => {
  return (
    <main>
      {/* Hero Section: Editorial, calm, problem-focused */}
      <section className="mx-auto max-w-7xl px-4 pt-8 pb-12 sm:px-6 sm:pt-12 sm:pb-16 lg:px-8 lg:pt-16 lg:pb-20">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-10">
          <div className="lg:col-span-7 min-w-0">
            <div className="inline-flex items-center gap-2 rounded-full border border-borderline bg-stone px-3 py-1 text-[11px] sm:text-xs font-medium text-ink">
              <span className="h-2 w-2 shrink-0 rounded-full bg-forest" />
              <span>Built for college placement cells &amp; campus communication rounds</span>
            </div>

            <h1 className="mt-4 sm:mt-5 font-display text-3xl font-semibold leading-[1.14] text-ink sm:text-4xl lg:text-5xl">
              Placement interviews shouldn&apos;t be lost to preventable nerves.
            </h1>

            <p className="mt-4 sm:mt-5 max-w-2xl text-sm leading-relaxed text-muted sm:text-base lg:text-lg">
              InterviewIQ gives every student a private, supportive AI interviewer on camera and mic—returning
              evidence-backed feedback on answer structure, English clarity, vocal pace, and body language in under
              60 seconds.
            </p>

            <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
              <Link
                to="/login"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-forest px-5 py-3 text-sm font-semibold text-white hover:bg-forest-dark transition-colors"
              >
                <span>Open Campus Portal</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/interview?quick=1"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-borderline bg-white px-5 py-3 text-sm font-semibold text-ink hover:bg-stone transition-colors"
              >
                <Mic className="h-4 w-4 text-forest" />
                <span>Try Live Mic &amp; Cam Prototype</span>
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-4 border-t border-borderline pt-6 sm:grid-cols-4 text-xs">
              <div>
                <div className="font-mono text-sm font-semibold text-ink">110–150</div>
                <div className="mt-0.5 text-muted">Ideal WPM benchmark</div>
              </div>
              <div>
                <div className="font-mono text-sm font-semibold text-ink">0 bytes</div>
                <div className="mt-0.5 text-muted">Raw video uploaded</div>
              </div>
              <div>
                <div className="font-mono text-sm font-semibold text-ink">&lt; 60 sec</div>
                <div className="mt-0.5 text-muted">Full coach report</div>
              </div>
              <div>
                <div className="font-mono text-sm font-semibold text-ink">DPDP 2023</div>
                <div className="mt-0.5 text-muted">Consent-first design</div>
              </div>
            </div>
          </div>

          {/* Right Column: Authentic Rubric & Signal Breakdown */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-borderline bg-white p-6">
              <div className="flex items-center justify-between border-b border-borderline pb-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-forest">
                    Structured 5-Part Rubric
                  </div>
                  <div className="mt-0.5 font-display text-xl font-semibold text-ink">
                    Every score shows its evidence
                  </div>
                </div>
                <span className="rounded-md bg-stone px-2 py-1 font-mono text-xs text-muted">rubric-v1.0</span>
              </div>

              <div className="mt-5 space-y-4">
                {[
                  {
                    label: 'Content & Relevance',
                    weight: '25%',
                    detail: 'Checks STAR structure and rewrites using only your real project facts.',
                  },
                  {
                    label: 'English Grammar & Clarity',
                    weight: '20%',
                    detail: 'Judges intelligibility only—never penalises an Indian accent.',
                  },
                  {
                    label: 'Fluency & Vocal Delivery',
                    weight: '20%',
                    detail: 'Tracks WPM, pauses, and filler words (“um”, “like”, “basically”).',
                  },
                  {
                    label: 'Body Language (On-Device)',
                    weight: '20%',
                    detail: 'Measures camera eye contact & posture as coaching hints, never looks.',
                  },
                  {
                    label: 'Confidence & Structure',
                    weight: '15%',
                    detail: 'Combines pacing steadiness, STAR flow, and presence signals.',
                  },
                ].map((item) => (
                  <div key={item.label} className="flex items-start justify-between gap-4 border-b border-borderline/60 pb-3 last:border-none last:pb-0">
                    <div>
                      <div className="text-sm font-semibold text-ink">{item.label}</div>
                      <div className="mt-0.5 text-xs leading-relaxed text-muted">{item.detail}</div>
                    </div>
                    <span className="shrink-0 rounded bg-forest-soft px-2 py-0.5 font-mono text-xs font-semibold text-forest">
                      {item.weight}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Why Colleges Need This */}
      <section id="how-it-works" className="border-y border-borderline bg-stone/50 py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink">
              Four everyday placement barriers, addressed one habit at a time
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Faculty cannot run one-to-one mock interviews for 500+ students every semester. InterviewIQ fills that
              practice gap safely before recruiters arrive on campus.
            </p>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                tag: '01 · Fear Reduction',
                title: 'Unscored Practice Mode',
                body: 'First-time speakers start without grades—receiving gentle hints and a calm pace until camera anxiety drops.',
              },
              {
                tag: '02 · Spoken English',
                title: 'Accent-Safe Grammar Fixes',
                body: 'Highlights specific phrasing slips and suggests stronger verbs while respecting natural Indian English.',
              },
              {
                tag: '03 · Unseen Delivery',
                title: 'Fillers, Pace & Lens Gaze',
                body: 'Surfaces hidden habits like “basically”, rushed WPM, or looking away from the webcam with timestamped tips.',
              },
              {
                tag: '04 · Faculty Scale',
                title: 'Batch Readiness Analytics',
                body: 'Placement cells see cohort weak spots, identify students needing mentoring, and export CSV/PDF reports.',
              },
            ].map((card) => (
              <div key={card.title} className="rounded-xl border border-borderline bg-white p-5">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-terracotta">
                  {card.tag}
                </div>
                <h3 className="mt-2 font-display text-xl font-semibold text-ink">{card.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{card.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Architecture & Privacy Section */}
      <section id="privacy" className="mx-auto max-w-7xl px-4 py-12 sm:py-16 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-6 min-w-0">
            <div className="text-xs font-semibold uppercase tracking-wider text-forest">
              Trust &amp; DPDP Act 2023 Compliance
            </div>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-ink">
              Raw video stays on the student&apos;s device. Always.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Students practice honestly only when they know they are not being surveilled. InterviewIQ runs face
              and posture landmark detection locally in the browser and transmits only numeric coordinates.
            </p>

            <ul className="mt-6 space-y-3 text-sm text-ink">
              {[
                'Explicit consent screen in plain language before any microphone or camera starts.',
                'Full audio-only practice mode with neutral body-language scoring if camera is off or fails.',
                'Editable live transcript so students can correct speech-to-text slips before grading.',
                'One-click data deletion for students; faculty see scores and trends, never raw recordings.',
                'Practice tool only—never used for college admission or disciplinary decisions.',
              ].map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-borderline bg-white p-6">
              <h3 className="font-display text-xl font-semibold text-ink">
                Choose a role to explore the full platform
              </h3>
              <p className="mt-1 text-xs text-muted">
                All student, faculty, and admin workflows run live against the local FastAPI engine and SQLite database.
              </p>

              <div className="mt-5 space-y-3">
                <Link
                  to="/login?role=student"
                  className="flex items-center justify-between rounded-xl border border-borderline bg-paper p-4 hover:border-forest hover:bg-forest-soft/40 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Video className="h-5 w-5 text-forest" />
                    <div>
                      <div className="text-sm font-semibold text-ink">Student Workspace</div>
                      <div className="text-xs text-muted">Onboarding, device check, practice/mock studio, &lt;60s report &amp; 7-day plan</div>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted" />
                </Link>

                <Link
                  to="/login?role=faculty"
                  className="flex items-center justify-between rounded-xl border border-borderline bg-paper p-4 hover:border-forest hover:bg-forest-soft/40 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <BarChart2 className="h-5 w-5 text-forest" />
                    <div>
                      <div className="text-sm font-semibold text-ink">Faculty &amp; Placement Cell</div>
                      <div className="text-xs text-muted">Batch weak areas, students needing help, rubric weights, flagged reports &amp; CSV export</div>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted" />
                </Link>

                <Link
                  to="/login?role=admin"
                  className="flex items-center justify-between rounded-xl border border-borderline bg-paper p-4 hover:border-forest hover:bg-forest-soft/40 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="h-5 w-5 text-forest" />
                    <div>
                      <div className="text-sm font-semibold text-ink">College Admin Console</div>
                      <div className="text-xs text-muted">Manage departments, batches, question banks, and role permissions</div>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};
