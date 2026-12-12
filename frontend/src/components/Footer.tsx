import React from 'react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => (
  <footer className="no-print border-t border-borderline bg-stone/60 py-8 sm:py-10 mt-12 sm:mt-16">
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 text-sm text-muted">
      <div>
        <div className="font-display text-lg font-semibold text-ink">InterviewIQ</div>
        <p className="mt-1 max-w-md text-xs leading-relaxed">
          Built for college placement cells and students. Compliant with India&apos;s DPDP Act 2023 principles:
          explicit consent, audio-only option, zero raw video upload, and never used for disciplinary decisions.
        </p>
      </div>
      <div className="flex flex-wrap gap-5 text-xs font-medium">
        <Link to="/login" className="hover:text-ink">Student Portal</Link>
        <Link to="/login?role=faculty" className="hover:text-ink">Faculty Dashboard</Link>
        <Link to="/login?role=admin" className="hover:text-ink">Admin Console</Link>
        <Link to="/interview?quick=1" className="hover:text-ink">Live Prototype</Link>
      </div>
    </div>
  </footer>
);
