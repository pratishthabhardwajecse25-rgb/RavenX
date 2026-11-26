export type CandidateStage = 'new' | 'screening' | 'interview' | 'offer' | 'hired' | 'rejected';
export type JobStatus = 'active' | 'draft' | 'closed';

export interface EducationEntry {
  degree: string;
  field?: string;
  institution?: string;
  year?: string;
}

export interface ExperienceEntry {
  title: string;
  company?: string;
  start?: string;
  end?: string;
  description?: string;
}

export interface Candidate {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  location: string | null;
  title: string | null;
  summary: string | null;
  skills: string[];
  education: EducationEntry[];
  experience: ExperienceEntry[];
  yearsExperience: number;
  resumeText?: string;
  stage: CandidateStage;
  source: string;
  isSample: boolean;
  createdAt: string;
  updatedAt: string;
  resumeCount?: number;
  matchCount?: number;
  averageMatchScore?: number | null;
  latestJobId?: string | null;
  latestJobTitle?: string | null;
  latestJobScore?: number | null;
}

export interface ResumeRecord {
  id: string;
  candidateId: string | null;
  originalName: string;
  fileType: string;
  fileSize: number;
  status: 'processed' | 'failed';
  errorMessage: string | null;
  textLength: number;
  isSample: boolean;
  createdAt: string;
  storedName?: string;
  resumeText?: string;
  candidateName?: string | null;
}

export interface Job {
  id: string;
  title: string;
  department: string;
  location: string;
  employmentType: string;
  description: string;
  requiredSkills: string[];
  preferredSkills: string[];
  minExperience: number;
  maxExperience: number;
  educationRequirement: string;
  status: JobStatus;
  isSample: boolean;
  createdAt: string;
  updatedAt: string;
  candidateCount?: number;
  averageMatchScore?: number | null;
}

export interface MatchWeights {
  skills: number;
  experience: number;
  education: number;
  keywords: number;
}

export interface MatchFactor {
  key: 'skills' | 'experience' | 'education' | 'keywords';
  label: string;
  score: number;
  weight: number;
  contribution: number;
  detail: string;
}

export interface MatchExplanation {
  summary: string;
  factors: MatchFactor[];
  methodology: string;
}

export interface StoredMatch {
  id: string;
  candidateId: string;
  jobId: string;
  overallScore: number;
  skillsScore: number;
  experienceScore: number;
  educationScore: number;
  keywordScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  missingRequiredSkills: string[];
  strengths: string[];
  gaps: string[];
  reviewFlags: string[];
  explanation: MatchExplanation;
  weights: MatchWeights;
  source: 'deterministic';
  createdAt: string;
  candidate?: Candidate;
  job?: Job;
}

export interface CandidateDetail extends Candidate {
  resumes: ResumeRecord[];
  matches: StoredMatch[];
}

export interface JobRankings {
  job: Job;
  matches: StoredMatch[];
  candidateCount: number;
  lastRunAt: string | null;
}

export interface AiSuggestion {
  kind: 'resume_summary' | 'job_analysis' | 'match_explanation' | 'interview_questions' | 'connection_test';
  suggestion: string;
  provider: 'gemini';
  model: string;
  generatedAt: string;
  disclaimer: string;
}

export interface AiStatus {
  provider: 'gemini';
  configured: boolean;
  enabled: boolean;
  model: string;
  localMatchingAvailable: boolean;
}

export interface AppSettings {
  weights: MatchWeights;
  ai: { enabled: boolean; model: string };
  apiKeyConfigured: boolean;
  sampleData: { candidates: number; jobs: number; resumes: number };
  provider: 'gemini';
  system: {
    apiBase: string;
    database: string;
    runtime: string;
    environment: string;
    maxUploadMb: number;
    aiKeyConfigured: boolean;
  };
}

export interface ActivityItem {
  id: string;
  type: string;
  message: string;
  candidate_id: string | null;
  job_id: string | null;
  meta: string;
  is_sample: number;
  created_at: string;
}

export interface DashboardData {
  stats: {
    totalCandidates: number;
    activeJobs: number;
    resumesProcessed: number;
    averageMatchScore: number | null;
    resumesThisWeek: number;
    interviewStageRate: number;
    offerConversion: number;
    sampleCandidates: number;
  };
  pipeline: { stage: CandidateStage; label: string; count: number }[];
  matchBands: { label: string; range: string; count: number; color: string }[];
  activeJobs: Job[];
  topMatches: StoredMatch[];
  recentActivity: ActivityItem[];
  recentCandidates: Candidate[];
  trend: { date: string; label: string; resumes: number; matches: number; pipeline: number }[];
  skills: { skill: string; count: number }[];
  sampleData: { candidates: number; jobs: number; resumes: number };
}

export interface AnalyticsData {
  summary: {
    totalCandidates: number;
    activeJobs: number;
    totalJobs: number;
    resumesProcessed: number;
    failedResumes: number;
    averageMatchScore: number | null;
    matchedCandidates: number;
    sampleCandidates: number;
  };
  stages: { stage: CandidateStage; label: string; count: number }[];
  seniority: { label: string; count: number }[];
  skills: { skill: string; count: number }[];
  matchBands: { label: string; range: string; count: number; color: string }[];
  jobs: Job[];
  pipeline: {
    total: number;
    inScreening: number;
    inInterview: number;
    offers: number;
    hired: number;
    rejected: number;
    interviewsOrBeyond: number;
    offerRate: number;
    resumeSuccessRate: number;
  };
  trend: { date: string; label: string; resumes: number; matches: number; pipeline: number }[];
  recentActivity: ActivityItem[];
  scoreBandLabel: string | null;
}

export interface UploadResult {
  resume: ResumeRecord;
  candidate: Candidate;
  match: StoredMatch | null;
  warnings: string[];
  duplicateCandidate: boolean;
}
