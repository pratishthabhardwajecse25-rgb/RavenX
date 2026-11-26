import type {
  AiStatus,
  AiSuggestion,
  AnalyticsData,
  AppSettings,
  Candidate,
  CandidateDetail,
  CandidateStage,
  DashboardData,
  Job,
  JobRankings,
  MatchWeights,
  ResumeRecord,
  StoredMatch,
  UploadResult,
} from '../types';

export class ApiError extends Error {
  status: number;
  code: string;
  details?: { path?: string; message: string }[];

  constructor(status: number, code: string, message: string, details?: { path?: string; message: string }[]) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function queryString(params?: Record<string, string | number | boolean | undefined | null>): string {
  if (!params) return '';
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const output = search.toString();
  return output ? `?${output}` : '';
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...options,
      headers: {
        ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        ...(options.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Unable to reach the TalentIQ server. Check that it is running and try again.');
  }
  if (response.status === 204) return undefined as T;
  const contentType = response.headers.get('content-type') ?? '';
  const payload = contentType.includes('application/json') ? await response.json().catch(() => null) : null;
  if (!response.ok) {
    const message = payload?.error?.message ?? `Request failed with status ${response.status}.`;
    throw new ApiError(
      response.status,
      payload?.error?.code ?? 'REQUEST_FAILED',
      message,
      payload?.error?.details,
    );
  }
  return payload as T;
}

export const api = {
  health: () => request<{ status: string; database: string; aiConfigured: boolean }>('/api/health'),

  candidates: {
    list: (params?: { search?: string; stage?: string; skill?: string; minExperience?: number; sort?: string; page?: number; pageSize?: number }) =>
      request<{ candidates: Candidate[]; total: number; page: number; pageSize: number; sampleCount: number }>(
        '/api/candidates' + queryString(params),
      ),
    get: (id: string) => request<CandidateDetail>(`/api/candidates/${id}`),
    create: (body: Record<string, unknown>) =>
      request<Candidate>('/api/candidates', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, body: Record<string, unknown>) =>
      request<Candidate>(`/api/candidates/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    remove: (id: string) => request<void>(`/api/candidates/${id}`, { method: 'DELETE' }),
    updateStage: (id: string, stage: CandidateStage) =>
      request<Candidate>(`/api/candidates/${id}/stage`, { method: 'PATCH', body: JSON.stringify({ stage }) }),
  },

  jobs: {
    list: (params?: { search?: string; status?: string; sort?: string }) =>
      request<{ jobs: Job[]; total: number; counts: { active: number; draft: number; closed: number } }>(
        '/api/jobs' + queryString(params),
      ),
    get: (id: string) => request<Job>(`/api/jobs/${id}`),
    create: (body: Record<string, unknown>) =>
      request<Job>('/api/jobs', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, body: Record<string, unknown>) =>
      request<Job>(`/api/jobs/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    remove: (id: string) => request<void>(`/api/jobs/${id}`, { method: 'DELETE' }),
  },

  resumes: {
    list: (params?: { status?: string; candidateId?: string }) =>
      request<{ resumes: ResumeRecord[]; total: number }>('/api/resumes' + queryString(params)),
    get: (id: string) => request<ResumeRecord>(`/api/resumes/${id}`),
    upload: (file: File, jobId?: string) => {
      const form = new FormData();
      form.append('file', file);
      if (jobId) form.append('jobId', jobId);
      return request<UploadResult>('/api/resumes/upload', { method: 'POST', body: form });
    },
    remove: (id: string) => request<void>(`/api/resumes/${id}`, { method: 'DELETE' }),
    downloadUrl: (id: string) => `/api/resumes/${id}/download`,
  },

  matches: {
    job: (jobId: string) => request<JobRankings>(`/api/matches/job/${jobId}`),
    runJob: (jobId: string) =>
      request<JobRankings & { runAt: string; message: string }>('/api/matches/run', {
        method: 'POST',
        body: JSON.stringify({ jobId }),
      }),
    runCandidate: (candidateId: string, jobId: string) =>
      request<{ match: StoredMatch; job: Job; candidate: Candidate }>('/api/matches/run', {
        method: 'POST',
        body: JSON.stringify({ candidateId, jobId }),
      }),
    candidateHistory: (candidateId: string) =>
      request<{ candidate: Candidate; matches: StoredMatch[]; total: number }>(`/api/matches/candidate/${candidateId}`),
  },

  analytics: {
    dashboard: () => request<DashboardData>('/api/analytics/dashboard'),
    all: () => request<AnalyticsData>('/api/analytics'),
  },

  settings: {
    get: () => request<AppSettings>('/api/settings'),
    update: (body: { weights?: MatchWeights; ai?: { enabled: boolean; model: string } }) =>
      request<AppSettings>('/api/settings', { method: 'PUT', body: JSON.stringify(body) }),
    removeDemoData: () =>
      request<{ removed: { candidates: number; jobs: number; resumes: number; matches: number; activities: number } }>(
        '/api/settings/demo-data',
        { method: 'DELETE' },
      ),
  },

  ai: {
    status: () => request<AiStatus>('/api/ai/status'),
    summarizeCandidate: (candidateId: string) =>
      request<AiSuggestion>('/api/ai/summarize-candidate', {
        method: 'POST',
        body: JSON.stringify({ candidateId }),
      }),
    analyzeJob: (jobId: string) =>
      request<AiSuggestion>('/api/ai/analyze-job', { method: 'POST', body: JSON.stringify({ jobId }) }),
    explainMatch: (candidateId: string, jobId: string, matchId?: string) =>
      request<AiSuggestion>('/api/ai/explain-match', {
        method: 'POST',
        body: JSON.stringify({ candidateId, jobId, matchId }),
      }),
    interviewQuestions: (candidateId: string, jobId: string) =>
      request<AiSuggestion>('/api/ai/interview-questions', {
        method: 'POST',
        body: JSON.stringify({ candidateId, jobId }),
      }),
    test: () => request<AiSuggestion>('/api/ai/test', { method: 'POST' }),
  },
};
