import { z } from 'zod';

export const candidateStageSchema = z.enum(['new', 'screening', 'interview', 'offer', 'hired', 'rejected']);
export const jobStatusSchema = z.enum(['active', 'draft', 'closed']);

const shortText = (label: string, max = 160) =>
  z.string().trim().max(max, `${label} must be ${max} characters or fewer.`);

const educationSchema = z.object({
  degree: z.string().trim().min(1, 'Degree is required.').max(160),
  field: z.string().trim().max(120).optional().default(''),
  institution: z.string().trim().max(160).optional().default(''),
  year: z.string().trim().max(20).optional().default(''),
});

const experienceSchema = z.object({
  title: z.string().trim().min(1, 'Role title is required.').max(160),
  company: z.string().trim().max(160).optional().default(''),
  start: z.string().trim().max(40).optional().default(''),
  end: z.string().trim().max(40).optional().default(''),
  description: z.string().trim().max(1200).optional().default(''),
});

export const createCandidateSchema = z.object({
  name: z.string().trim().min(1, 'Name is required.').max(120),
  email: z.union([z.string().trim().email('Enter a valid email address.').max(200), z.literal('')]).optional().default(''),
  phone: shortText('Phone', 40).optional().default(''),
  location: shortText('Location', 120).optional().default(''),
  title: shortText('Title', 120).optional().default(''),
  summary: z.string().trim().max(1500).optional().default(''),
  skills: z.array(z.string().trim().min(1).max(80)).max(60).optional().default([]),
  education: z.array(educationSchema).max(10).optional().default([]),
  experience: z.array(experienceSchema).max(20).optional().default([]),
  yearsExperience: z.number().min(0).max(60).optional().default(0),
  resumeText: z.string().max(200_000).optional().default(''),
  stage: candidateStageSchema.optional().default('new'),
});

export const updateCandidateSchema = createCandidateSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  { message: 'Provide at least one field to update.' },
);

export const stageSchema = z.object({ stage: candidateStageSchema });

export const jobSchema = z.object({
  title: z.string().trim().min(1, 'Job title is required.').max(140),
  department: shortText('Department', 100).optional().default(''),
  location: shortText('Location', 120).optional().default(''),
  employmentType: shortText('Employment type', 40).optional().default('Full-time'),
  description: z.string().trim().min(30, 'Add a job description (at least 30 characters).').max(20_000),
  requiredSkills: z.array(z.string().trim().min(1).max(80)).min(1, 'Add at least one required skill.').max(40),
  preferredSkills: z.array(z.string().trim().min(1).max(80)).max(40).optional().default([]),
  minExperience: z.number().min(0, 'Experience cannot be negative.').max(50).optional().default(0),
  maxExperience: z.number().min(0, 'Experience cannot be negative.').max(50).optional().default(0),
  educationRequirement: z.string().trim().max(120).optional().default(''),
  status: jobStatusSchema.optional().default('active'),
});

export const updateJobSchema = jobSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  { message: 'Provide at least one field to update.' },
);

export const runMatchSchema = z.object({
  candidateId: z.string().trim().min(1).max(100),
  jobId: z.string().trim().min(1).max(100),
});

export const runJobMatchSchema = z.object({
  jobId: z.string().trim().min(1).max(100),
  candidateId: z.string().trim().min(1).max(100).optional(),
});

export const weightsSchema = z.object({
  skills: z.number().min(0).max(100),
  experience: z.number().min(0).max(100),
  education: z.number().min(0).max(100),
  keywords: z.number().min(0).max(100),
}).refine(
  (weights) => Math.abs(weights.skills + weights.experience + weights.education + weights.keywords - 100) < 0.01,
  { message: 'Matching weights must add up to 100.' },
);

export const settingsSchema = z.object({
  weights: weightsSchema.optional(),
  ai: z.object({
    enabled: z.boolean(),
    model: z.string().trim().regex(/^[a-zA-Z0-9._-]+$/, 'Use a valid Gemini model identifier.').max(80).optional().default('gemini-2.0-flash'),
  }).optional(),
}).refine((value) => value.weights || value.ai, { message: 'Provide a setting to update.' });

export const aiCandidateSchema = z.object({ candidateId: z.string().trim().min(1).max(100) });
export const aiJobSchema = z.object({ jobId: z.string().trim().min(1).max(100) });
export const aiExplainSchema = z.object({
  candidateId: z.string().trim().min(1).max(100),
  jobId: z.string().trim().min(1).max(100),
  matchId: z.string().trim().min(1).max(100).optional(),
});
