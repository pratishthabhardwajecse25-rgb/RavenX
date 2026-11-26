import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import type {
  AppSettings,
  Candidate,
  CandidateStage,
  Job,
  JobStatus,
  MatchResult,
  MatchWeights,
  ResumeRecord,
  StoredMatch,
} from './types.js';
import { DEFAULT_WEIGHTS } from './services/matchingEngine.js';
import { seedDemoData } from './seed.js';

let db: DatabaseSync | null = null;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS candidates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  location TEXT,
  title TEXT,
  summary TEXT,
  skills TEXT NOT NULL DEFAULT '[]',
  education TEXT NOT NULL DEFAULT '[]',
  experience TEXT NOT NULL DEFAULT '[]',
  years_experience REAL NOT NULL DEFAULT 0,
  resume_text TEXT NOT NULL DEFAULT '',
  stage TEXT NOT NULL DEFAULT 'new',
  source TEXT NOT NULL DEFAULT 'manual',
  is_sample INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_candidates_email ON candidates(lower(email)) WHERE email IS NOT NULL AND email <> '';
CREATE INDEX IF NOT EXISTS idx_candidates_stage ON candidates(stage);

CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  department TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  employment_type TEXT NOT NULL DEFAULT 'Full-time',
  description TEXT NOT NULL DEFAULT '',
  required_skills TEXT NOT NULL DEFAULT '[]',
  preferred_skills TEXT NOT NULL DEFAULT '[]',
  min_experience REAL NOT NULL DEFAULT 0,
  max_experience REAL NOT NULL DEFAULT 0,
  education_requirement TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active',
  is_sample INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);

CREATE TABLE IF NOT EXISTS resumes (
  id TEXT PRIMARY KEY,
  candidate_id TEXT,
  original_name TEXT NOT NULL,
  stored_name TEXT,
  file_type TEXT NOT NULL,
  file_size INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'processed',
  error_message TEXT,
  text_length INTEGER NOT NULL DEFAULT 0,
  is_sample INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_resumes_candidate ON resumes(candidate_id);

CREATE TABLE IF NOT EXISTS matches (
  id TEXT PRIMARY KEY,
  candidate_id TEXT NOT NULL,
  job_id TEXT NOT NULL,
  overall_score REAL NOT NULL,
  skills_score REAL NOT NULL,
  experience_score REAL NOT NULL,
  education_score REAL NOT NULL,
  keyword_score REAL NOT NULL,
  matched_skills TEXT NOT NULL DEFAULT '[]',
  missing_skills TEXT NOT NULL DEFAULT '[]',
  missing_required_skills TEXT NOT NULL DEFAULT '[]',
  strengths TEXT NOT NULL DEFAULT '[]',
  gaps TEXT NOT NULL DEFAULT '[]',
  review_flags TEXT NOT NULL DEFAULT '[]',
  explanation TEXT NOT NULL DEFAULT '{}',
  weights TEXT NOT NULL DEFAULT '{}',
  source TEXT NOT NULL DEFAULT 'deterministic',
  created_at TEXT NOT NULL,
  FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE,
  FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_matches_job ON matches(job_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_matches_candidate ON matches(candidate_id, created_at DESC);

CREATE TABLE IF NOT EXISTS activities (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  message TEXT NOT NULL,
  candidate_id TEXT,
  job_id TEXT,
  meta TEXT NOT NULL DEFAULT '{}',
  is_sample INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE SET NULL,
  FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS idx_activities_created ON activities(created_at DESC);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
`;

export interface InitDatabaseOptions {
  dbPath?: string;
  seed?: boolean;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function newId(): string {
  return randomUUID();
}

export function resolveDatabasePath(input?: string): string {
  return path.resolve(process.cwd(), input || process.env.DATABASE_PATH || './data/talentiq.db');
}

export function initDatabase(options: InitDatabaseOptions = {}): DatabaseSync {
  if (db) return db;
  const dbPath = resolveDatabasePath(options.dbPath);
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');
  db.exec(SCHEMA);
  ensureJobColumns(db);
  ensureDefaultSettings(db);
  const shouldSeed = options.seed ?? process.env.SEED_DEMO_DATA === 'true';
  if (shouldSeed) seedDemoData(db);
  return db;
}

export function getDb(): DatabaseSync {
  if (!db) throw new Error('Database has not been initialized.');
  return db;
}

export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
  }
}

export function removeDemoData(): { candidates: number; jobs: number; resumes: number; matches: number; activities: number } {
  const database = getDb();
  const count = (table: string, where: string): number => {
    const row = database.prepare(`SELECT COUNT(*) AS count FROM ${table} WHERE ${where}`).get() as { count: number };
    return Number(row.count) || 0;
  };
  const counts = {
    candidates: count('candidates', 'is_sample = 1'),
    jobs: count('jobs', 'is_sample = 1'),
    resumes: count('resumes', 'is_sample = 1 OR candidate_id IN (SELECT id FROM candidates WHERE is_sample = 1)'),
    matches: count('matches', 'candidate_id IN (SELECT id FROM candidates WHERE is_sample = 1) OR job_id IN (SELECT id FROM jobs WHERE is_sample = 1)'),
    activities: count('activities', 'is_sample = 1'),
  };
  database.exec('BEGIN');
  try {
    database.exec('DELETE FROM activities WHERE is_sample = 1');
    database.exec('DELETE FROM resumes WHERE is_sample = 1 OR candidate_id IN (SELECT id FROM candidates WHERE is_sample = 1)');
    database.exec('DELETE FROM matches WHERE candidate_id IN (SELECT id FROM candidates WHERE is_sample = 1) OR job_id IN (SELECT id FROM jobs WHERE is_sample = 1)');
    database.exec('DELETE FROM candidates WHERE is_sample = 1');
    database.exec('DELETE FROM jobs WHERE is_sample = 1');
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
  return counts;
}

function ensureJobColumns(database: DatabaseSync): void {
  const columns = database.prepare('PRAGMA table_info(jobs)').all() as { name: string }[];
  if (!columns.some((column) => column.name === 'max_experience')) {
    database.exec('ALTER TABLE jobs ADD COLUMN max_experience REAL NOT NULL DEFAULT 0');
  }
}

function ensureDefaultSettings(database: DatabaseSync): void {
  const defaults = {
    weights: DEFAULT_WEIGHTS,
    ai: {
      enabled: true,
      model: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
    },
  };
  const insert = database.prepare('INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES (?, ?, ?)');
  const existing = database.prepare('SELECT key FROM settings WHERE key = ?');
  for (const [key, value] of Object.entries(defaults)) {
    if (!existing.get(key)) insert.run(key, JSON.stringify(value), nowIso());
  }
}

export function withTransaction<T>(fn: () => T): T {
  const database = getDb();
  database.exec('BEGIN');
  try {
    const result = fn();
    database.exec('COMMIT');
    return result;
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

export function parseJson<T>(value: unknown, fallback: T): T {
  if (value === null || value === undefined || value === '') return fallback;
  if (typeof value === 'object') return value as T;
  try {
    return JSON.parse(String(value)) as T;
  } catch {
    return fallback;
  }
}

interface CandidateRow {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  location: string | null;
  title: string | null;
  summary: string | null;
  skills: string;
  education: string;
  experience: string;
  years_experience: number;
  resume_text: string;
  stage: string;
  source: string;
  is_sample: number;
  created_at: string;
  updated_at: string;
}

interface JobRow {
  id: string;
  title: string;
  department: string;
  location: string;
  employment_type: string;
  description: string;
  required_skills: string;
  preferred_skills: string;
  min_experience: number;
  max_experience: number;
  education_requirement: string;
  status: string;
  is_sample: number;
  created_at: string;
  updated_at: string;
}

interface ResumeRow {
  id: string;
  candidate_id: string | null;
  original_name: string;
  stored_name: string | null;
  file_type: string;
  file_size: number;
  status: string;
  error_message: string | null;
  text_length: number;
  is_sample: number;
  created_at: string;
  resume_text?: string;
  candidate_name?: string | null;
}

interface MatchRow {
  id: string;
  candidate_id: string;
  job_id: string;
  overall_score: number;
  skills_score: number;
  experience_score: number;
  education_score: number;
  keyword_score: number;
  matched_skills: string;
  missing_skills: string;
  missing_required_skills: string;
  strengths: string;
  gaps: string;
  review_flags: string;
  explanation: string;
  weights: string;
  source: string;
  created_at: string;
}

export function mapCandidate(row: CandidateRow, includeResumeText = false): Candidate {
  const candidate: Candidate = {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    location: row.location,
    title: row.title,
    summary: row.summary,
    skills: parseJson<string[]>(row.skills, []),
    education: parseJson(row.education, []),
    experience: parseJson(row.experience, []),
    yearsExperience: Number(row.years_experience) || 0,
    stage: row.stage as CandidateStage,
    source: row.source,
    isSample: Boolean(row.is_sample),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
  if (includeResumeText) candidate.resumeText = row.resume_text;
  return candidate;
}

export function mapJob(row: JobRow): Job {
  return {
    id: row.id,
    title: row.title,
    department: row.department,
    location: row.location,
    employmentType: row.employment_type,
    description: row.description,
    requiredSkills: parseJson<string[]>(row.required_skills, []),
    preferredSkills: parseJson<string[]>(row.preferred_skills, []),
    minExperience: Number(row.min_experience) || 0,
    maxExperience: Number(row.max_experience) || 0,
    educationRequirement: row.education_requirement,
    status: row.status as JobStatus,
    isSample: Boolean(row.is_sample),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapResume(row: ResumeRow, includeText = false): ResumeRecord {
  const resume: ResumeRecord = {
    id: row.id,
    candidateId: row.candidate_id,
    originalName: row.original_name,
    fileType: row.file_type,
    fileSize: Number(row.file_size) || 0,
    status: row.status as 'processed' | 'failed',
    errorMessage: row.error_message,
    textLength: Number(row.text_length) || 0,
    isSample: Boolean(row.is_sample),
    createdAt: row.created_at,
  };
  if (includeText) {
    (resume as ResumeRecord & { resumeText?: string }).resumeText = row.resume_text ?? '';
    (resume as ResumeRecord & { candidateName?: string | null }).candidateName = row.candidate_name ?? null;
  }
  if (row.stored_name) resume.storedName = row.stored_name;
  return resume;
}

export function mapMatch(row: MatchRow, result?: MatchResult): StoredMatch {
  const explanation = result?.explanation ?? parseJson(row.explanation, {
    summary: '',
    factors: [],
    methodology: '',
  });
  return {
    id: row.id,
    candidateId: row.candidate_id,
    jobId: row.job_id,
    overallScore: Number(row.overall_score),
    skillsScore: Number(row.skills_score),
    experienceScore: Number(row.experience_score),
    educationScore: Number(row.education_score),
    keywordScore: Number(row.keyword_score),
    matchedSkills: result?.matchedSkills ?? parseJson<string[]>(row.matched_skills, []),
    missingSkills: result?.missingSkills ?? parseJson<string[]>(row.missing_skills, []),
    missingRequiredSkills: result?.missingRequiredSkills ?? parseJson<string[]>(row.missing_required_skills, []),
    strengths: result?.strengths ?? parseJson<string[]>(row.strengths, []),
    gaps: result?.gaps ?? parseJson<string[]>(row.gaps, []),
    reviewFlags: result?.reviewFlags ?? parseJson<string[]>(row.review_flags, []),
    explanation,
    weights: result?.weights ?? parseJson<MatchWeights>(row.weights, DEFAULT_WEIGHTS),
    source: 'deterministic',
    createdAt: row.created_at,
  };
}

export function getSettings(): AppSettings {
  const database = getDb();
  const rows = database.prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[];
  const values = new Map(rows.map((row) => [row.key, parseJson(row.value, null)]));
  const weights = { ...DEFAULT_WEIGHTS, ...(values.get('weights') as Partial<MatchWeights> | null ?? {}) };
  const aiDefaults = {
    enabled: true,
    model: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
  };
  const ai = { ...aiDefaults, ...((values.get('ai') as Partial<AppSettings['ai']> | null) ?? {}) };
  return {
    weights,
    ai,
    apiKeyConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()),
  };
}

export function saveSettings(next: { weights?: MatchWeights; ai?: AppSettings['ai'] }): AppSettings {
  const database = getDb();
  const upsert = database.prepare(
    'INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at',
  );
  if (next.weights) upsert.run('weights', JSON.stringify(next.weights), nowIso());
  if (next.ai) upsert.run('ai', JSON.stringify(next.ai), nowIso());
  return getSettings();
}

export function logActivity(
  type: string,
  message: string,
  options: { candidateId?: string | null; jobId?: string | null; meta?: Record<string, unknown>; isSample?: boolean } = {},
): void {
  const database = getDb();
  database.prepare(
    'INSERT INTO activities (id, type, message, candidate_id, job_id, meta, is_sample, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
  ).run(
    newId(),
    type,
    message,
    options.candidateId ?? null,
    options.jobId ?? null,
    JSON.stringify(options.meta ?? {}),
    options.isSample ? 1 : 0,
    nowIso(),
  );
}

export function getDatabasePath(): string {
  return resolveDatabasePath();
}
