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
}

export interface ResumeDetail extends ResumeRecord {
  resumeText?: string;
  candidateName?: string | null;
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

export interface MatchResult {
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
}

export interface StoredMatch extends MatchResult {
  id: string;
  candidateId: string;
  jobId: string;
  source: 'deterministic';
  createdAt: string;
  candidate?: Candidate;
  job?: Job;
}

export interface AppSettings {
  weights: MatchWeights;
  ai: {
    enabled: boolean;
    model: string;
  };
  apiKeyConfigured: boolean;
}
