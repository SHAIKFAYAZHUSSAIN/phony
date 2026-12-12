import React, { useEffect, useState } from 'react';
import { Plus, Users, BookOpen, Building2 } from 'lucide-react';
import { api } from '../api/client';
import type { TargetRole, UserRole } from '../types/interviewiq';

export const AdminPage: React.FC = () => {
  const [overview, setOverview] = useState<any>(null);
  const [batchName, setBatchName] = useState('');
  const [batchDept, setBatchDept] = useState('Computer Science');
  const [batchCount, setBatchCount] = useState(120);

  const [qRole, setQRole] = useState<TargetRole>('hr_round');
  const [qDiff, setQDiff] = useState('medium');
  const [qPrompt, setQPrompt] = useState('');
  const [qCue, setQCue] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const load = () => {
    api.getAdminOverview().then(setOverview);
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchName.trim()) return;
    await api.createBatch({
      college: overview?.college || 'RV Institute of Technology',
      department: batchDept,
      batch_name: batchName.trim(),
      student_count: batchCount,
    });
    setBatchName('');
    setStatusMsg('Batch added.');
    load();
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (qPrompt.trim().length < 12) return;
    await api.createQuestion({
      role: qRole,
      difficulty: qDiff,
      type: 'behavioural',
      prompt: qPrompt.trim(),
      follow_up_cues: qCue.trim() ? [qCue.trim()] : [],
    });
    setQPrompt('');
    setQCue('');
    setStatusMsg('Question added to question bank.');
    load();
  };

  const handleRoleChange = async (userId: string, role: UserRole) => {
    await api.updateUserRole(userId, role);
    setStatusMsg('User role updated.');
    load();
  };

  if (!overview) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-12 text-center text-sm text-muted">
        Loading college admin console...
      </main>
    );
  }

  const rolesMap = overview.question_bank?.roles || {};

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:py-10 sm:px-6 lg:px-8">
      <div className="border-b border-borderline pb-6">
        <div className="text-xs font-semibold uppercase tracking-wider text-forest">College Administration</div>
        <h1 className="mt-1 font-display text-3xl font-semibold text-ink">{overview.college}</h1>
        <p className="mt-1 text-sm text-muted">Manage departments, graduating batches, question banks, and user roles.</p>
      </div>

      {statusMsg && (
        <div className="mt-4 rounded-xl border border-forest/30 bg-forest-soft px-4 py-2.5 text-xs font-semibold text-forest">
          {statusMsg}
        </div>
      )}

      {/* Batches & Question Creation */}
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <section className="lg:col-span-5 rounded-2xl border border-borderline bg-white p-6">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-ink">
            <Building2 className="h-4 w-4 text-forest" />
            <span>Batches &amp; Departments</span>
          </h2>
          <div className="mt-4 space-y-2.5">
            {overview.batches.map((b: any) => (
              <div key={b.id} className="flex items-center justify-between rounded-xl border border-borderline bg-paper p-3 text-xs">
                <div>
                  <div className="font-semibold text-ink">{b.batch_name}</div>
                  <div className="text-muted">{b.department}</div>
                </div>
                <span className="font-mono font-semibold text-forest">{b.student_count} students</span>
              </div>
            ))}
          </div>

          <form onSubmit={handleCreateBatch} className="mt-5 space-y-3 border-t border-borderline pt-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted">Add New Batch</div>
            <input
              type="text"
              required
              value={batchName}
              onChange={(e) => setBatchName(e.target.value)}
              placeholder="e.g. ISE 2027"
              className="w-full rounded-lg border border-borderline bg-paper px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={batchDept}
                onChange={(e) => setBatchDept(e.target.value)}
                className="rounded-lg border border-borderline bg-paper px-2.5 py-2 text-xs"
              >
                <option value="Computer Science">Computer Science</option>
                <option value="Electronics & ECE">Electronics &amp; ECE</option>
                <option value="Mechanical Engineering">Mechanical Engineering</option>
                <option value="Management & Sales">Management &amp; Sales</option>
              </select>
              <input
                type="number"
                min={1}
                value={batchCount}
                onChange={(e) => setBatchCount(Number(e.target.value))}
                className="rounded-lg border border-borderline bg-paper px-2.5 py-2 text-xs font-mono"
              />
            </div>
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-forest px-4 py-2 text-xs font-semibold text-white hover:bg-forest-dark"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create Batch</span>
            </button>
          </form>
        </section>

        <section className="lg:col-span-7 rounded-2xl border border-borderline bg-white p-6">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-ink">
            <BookOpen className="h-4 w-4 text-forest" />
            <span>Question Bank ({Object.values(rolesMap).reduce((a: number, r: any) => a + r.questions.length, 0)} Prompts)</span>
          </h2>

          <form onSubmit={handleAddQuestion} className="mt-4 space-y-3 rounded-xl border border-borderline bg-paper p-4">
            <div className="grid gap-2 sm:grid-cols-2">
              <select
                value={qRole}
                onChange={(e) => setQRole(e.target.value as TargetRole)}
                className="rounded-lg border border-borderline bg-white px-3 py-2 text-xs font-medium"
              >
                <option value="hr_round">HR &amp; Behavioural</option>
                <option value="software">Software Engineering</option>
                <option value="core_engineering">Core Engineering</option>
                <option value="communication_round">Communication Round</option>
              </select>
              <select
                value={qDiff}
                onChange={(e) => setQDiff(e.target.value)}
                className="rounded-lg border border-borderline bg-white px-3 py-2 text-xs font-medium"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
            <textarea
              rows={2}
              required
              value={qPrompt}
              onChange={(e) => setQPrompt(e.target.value)}
              placeholder="Write a realistic campus interview question..."
              className="w-full rounded-lg border border-borderline bg-white p-2.5 text-sm"
            />
            <input
              type="text"
              value={qCue}
              onChange={(e) => setQCue(e.target.value)}
              placeholder="Optional follow-up cue for Interviewer Agent"
              className="w-full rounded-lg border border-borderline bg-white px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-forest px-4 py-2 text-xs font-semibold text-white hover:bg-forest-dark"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Question to Bank</span>
            </button>
          </form>

          <div className="mt-4 max-h-64 space-y-2 overflow-y-auto pr-1">
            {Object.entries(rolesMap).map(([roleKey, block]: [string, any]) =>
              block.questions.map((q: any) => (
                <div key={q.id} className="rounded-lg border border-borderline/70 bg-paper p-3 text-xs">
                  <div className="flex items-center justify-between text-[11px] font-mono text-muted">
                    <span>{roleKey} · {q.id}</span>
                    <span className="uppercase">{q.difficulty}</span>
                  </div>
                  <div className="mt-1 text-ink">{q.prompt}</div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* User Role Management */}
      <section className="mt-8 rounded-2xl border border-borderline bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-ink">
          <Users className="h-4 w-4 text-forest" />
          <span>Campus Users &amp; Roles</span>
        </h2>

        {/* Mobile Cards */}
        <div className="mt-4 space-y-2.5 sm:hidden">
          {overview.users.map((u: any) => (
            <div key={u.id} className="flex items-center justify-between gap-3 rounded-xl border border-borderline bg-paper p-3 text-xs">
              <div className="min-w-0">
                <div className="font-semibold text-ink truncate">{u.name}</div>
                <div className="text-muted truncate">{u.email}</div>
                <div className="text-[11px] text-muted">{u.department}</div>
              </div>
              <select
                value={u.role}
                onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                className="shrink-0 rounded border border-borderline bg-white px-2.5 py-1.5 text-xs font-medium"
              >
                <option value="student">student</option>
                <option value="faculty">faculty</option>
                <option value="admin">admin</option>
              </select>
            </div>
          ))}
        </div>

        {/* Tablet & Desktop Table */}
        <div className="mt-4 hidden sm:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-borderline text-xs uppercase tracking-wider text-muted">
                <th className="py-2 pr-4">Name</th>
                <th className="py-2 pr-4">Email</th>
                <th className="py-2 pr-4">Department</th>
                <th className="py-2">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderline/60">
              {overview.users.map((u: any) => (
                <tr key={u.id}>
                  <td className="py-2.5 pr-4 font-semibold text-ink">{u.name}</td>
                  <td className="py-2.5 pr-4 text-xs text-muted">{u.email}</td>
                  <td className="py-2.5 pr-4 text-xs text-muted">{u.department}</td>
                  <td className="py-2.5">
                    <select
                      value={u.role}
                      onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                      className="rounded border border-borderline bg-paper px-2.5 py-1 text-xs font-medium"
                    >
                      <option value="student">student</option>
                      <option value="faculty">faculty</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
};
