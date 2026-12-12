import type {
  CoachReport,
  CreateSessionRequest,
  FacultyAnalytics,
  InterviewerNextResponse,
  SessionRecord,
  TurnSubmission,
  UserProfile,
  UserRole,
} from '../types/interviewiq';

const API_BASE = '/api';

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    ...init,
  });
  if (!res.ok) {
    const detail = await res.text();
    throw new Error(detail || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  health: () => apiFetch<{ status: string; rubric_version: string; llm_mode: string }>('/health'),

  login: (payload: {
    email: string;
    name?: string;
    role: UserRole;
    course?: string;
    batch?: string;
    target_role?: string;
    language_comfort?: string;
  }) =>
    apiFetch<UserProfile>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateOnboarding: (
    userId: string,
    payload: {
      name?: string;
      course: string;
      department?: string;
      batch: string;
      target_role: string;
      language_comfort: string;
    }
  ) =>
    apiFetch<UserProfile>(`/auth/users/${userId}/onboarding`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteMyData: (userId: string) =>
    apiFetch<{ status: string; deleted_reports: number; message: string }>(`/auth/users/${userId}/data`, {
      method: 'DELETE',
    }),

  getQuestionBank: () => apiFetch<{ version: string; roles: Record<string, any> }>('/sessions/question-bank'),

  createSession: (payload: CreateSessionRequest) =>
    apiFetch<SessionRecord>('/sessions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  submitTurn: (sessionId: string, payload: TurnSubmission) =>
    apiFetch<InterviewerNextResponse>(`/sessions/${sessionId}/turn`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  finishSession: (sessionId: string) =>
    apiFetch<CoachReport>(`/sessions/${sessionId}/finish`, {
      method: 'POST',
    }),

  getUserReports: (userId: string) => apiFetch<CoachReport[]>(`/reports/user/${userId}`),

  getReport: (reportId: string) => apiFetch<CoachReport>(`/reports/${reportId}`),

  flagReport: (reportId: string, reason: string) =>
    apiFetch<{ status: string }>(`/reports/${reportId}/flag`, {
      method: 'POST',
      body: JSON.stringify({ reason, flagged_by: 'faculty' }),
    }),

  getFacultyAnalytics: () => apiFetch<FacultyAnalytics>('/faculty/analytics'),

  updateRubricWeights: (payload: {
    department: string;
    content_weight: number;
    english_weight: number;
    delivery_weight: number;
    body_weight: number;
    confidence_weight: number;
  }) =>
    apiFetch('/faculty/rubrics', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  getAdminOverview: () => apiFetch<any>('/admin/overview'),

  createBatch: (payload: { college: string; department: string; batch_name: string; student_count: number }) =>
    apiFetch('/admin/batches', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createQuestion: (payload: {
    role: string;
    difficulty: string;
    type: string;
    prompt: string;
    follow_up_cues: string[];
  }) =>
    apiFetch('/admin/questions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateUserRole: (userId: string, role: UserRole) =>
    apiFetch(`/admin/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),
};
