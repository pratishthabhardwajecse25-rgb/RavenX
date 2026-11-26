import { AlertTriangle, CheckCircle2, CircleAlert } from 'lucide-react';
import type { Candidate, Job, StoredMatch } from '../types';
import { Badge, ProgressBar, ScoreRing } from './ui/primitives';
import { experienceRange, matchRecommendation, scoreColor } from '../lib/utils';

const factorHelp: Record<string, string> = {
  skills: 'How many of the skills this job asks for are on the candidate profile.',
  experience: 'How closely the candidate’s total experience fits the job requirement.',
  education: 'How well the candidate’s education fits the job requirement.',
  keywords: 'How much the resume wording matches the job description.',
};

export function MatchBreakdown({ match, candidate, job }: { match: StoredMatch; candidate?: Candidate; job?: Job }) {
  const displayCandidate = candidate ?? match.candidate;
  const displayJob = job ?? match.job;
  const factors = match.explanation?.factors?.length
    ? match.explanation.factors
    : [
        { key: 'skills', label: 'Skills', score: match.skillsScore, weight: match.weights.skills, contribution: 0, detail: '' },
        { key: 'experience', label: 'Experience', score: match.experienceScore, weight: match.weights.experience, contribution: 0, detail: '' },
        { key: 'education', label: 'Education', score: match.educationScore, weight: match.weights.education, contribution: 0, detail: '' },
        { key: 'keywords', label: 'Job description', score: match.keywordScore, weight: match.weights.keywords, contribution: 0, detail: '' },
      ];
  const labels: Record<string, string> = { skills: 'Skills', experience: 'Experience', education: 'Education', keywords: 'Job description' };
  const years = displayCandidate?.yearsExperience ?? 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 rounded-lg border border-white/[0.07] bg-white/[0.02] p-4 sm:flex-row sm:items-center">
        <ScoreRing score={match.overallScore} size={80} stroke={5} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-display text-base font-semibold text-white">{displayCandidate?.name ?? 'Candidate'}</p>
            <Badge variant="outline">Job match</Badge>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">{displayJob?.title ?? 'Job opening'}</p>
          <p className="mt-2 text-sm font-medium" style={{ color: scoreColor(match.overallScore) }}>{matchRecommendation(match.overallScore)}</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-[11px] font-medium text-slate-500">Matching skills</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {match.matchedSkills.length > 0
              ? match.matchedSkills.map((skill) => <span key={skill} className="rounded border border-emerald-400/15 bg-emerald-400/[0.06] px-1.5 py-0.5 text-[11px] text-emerald-300">{skill}</span>)
              : <span className="text-xs text-slate-500">No matching skills found.</span>}
          </div>
        </div>
        <div>
          <p className="text-[11px] font-medium text-slate-500">Missing skills</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {match.missingSkills.length > 0
              ? match.missingSkills.map((skill) => <span key={skill} className="rounded border border-amber-400/15 bg-amber-400/[0.06] px-1.5 py-0.5 text-[11px] text-amber-300">{skill}</span>)
              : <span className="text-xs text-slate-500">No missing skills from the job requirements.</span>}
          </div>
        </div>
      </div>

      <div className="grid gap-3 rounded-lg border border-white/[0.06] p-4 sm:grid-cols-3">
        <div>
          <p className="text-[11px] text-slate-500">Relevant experience</p>
          <p className="mt-1 text-sm font-medium text-slate-200">{years} years</p>
          {displayJob && <p className="mt-0.5 text-[11px] text-slate-500">Job asks for {experienceRange(displayJob.minExperience, displayJob.maxExperience)}</p>}
        </div>
        <div>
          <p className="text-[11px] text-slate-500">Education</p>
          <p className="mt-1 text-sm font-medium text-slate-200">{displayCandidate?.education[0]?.degree || 'Not added'}</p>
          {displayJob && <p className="mt-0.5 text-[11px] text-slate-500">Job asks for {displayJob.educationRequirement || 'no specific degree'}</p>}
        </div>
        <div>
          <p className="text-[11px] text-slate-500">Current job title</p>
          <p className="mt-1 text-sm font-medium text-slate-200">{displayCandidate?.title || 'Not added'}</p>
          <p className="mt-0.5 text-[11px] text-slate-500">{displayCandidate?.location || 'Location not added'}</p>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-white">How this match was worked out</h3>
        <div className="mt-3 space-y-3.5 rounded-lg border border-white/[0.06] p-4">
          {factors.map((factor) => (
            <div key={factor.key}>
              <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
                <span className="font-medium text-slate-300">{labels[factor.key] ?? factor.label}</span>
                <span className="font-semibold tabular-nums" style={{ color: scoreColor(factor.score) }}>{Math.round(factor.score)}%</span>
              </div>
              <ProgressBar value={factor.score} color={scoreColor(factor.score)} height="h-1.5" />
              <p className="mt-1.5 text-[11px] leading-4 text-slate-500">{factorHelp[factor.key] ?? 'How this part of the job requirement is met.'}</p>
            </div>
          ))}
        </div>
      </div>

      {(match.strengths.length > 0 || match.gaps.length > 0) && (
        <div className="grid gap-4 sm:grid-cols-2">
          {match.strengths.length > 0 && (
            <div className="rounded-lg border border-emerald-400/10 bg-emerald-400/[0.025] p-4">
              <div className="mb-2.5 flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-400" /><h3 className="text-xs font-semibold text-emerald-300">What looks good</h3></div>
              <ul className="space-y-2">
                {match.strengths.map((item, index) => <li key={index} className="flex gap-2 text-[11px] leading-5 text-slate-400"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-emerald-400" />{item}</li>)}
              </ul>
            </div>
          )}
          {match.gaps.length > 0 && (
            <div className="rounded-lg border border-amber-400/10 bg-amber-400/[0.025] p-4">
              <div className="mb-2.5 flex items-center gap-2"><CircleAlert className="h-4 w-4 text-amber-400" /><h3 className="text-xs font-semibold text-amber-300">What to check</h3></div>
              <ul className="space-y-2">
                {match.gaps.map((item, index) => <li key={index} className="flex gap-2 text-[11px] leading-5 text-slate-400"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-amber-400" />{item}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}

      {match.reviewFlags.length > 0 && (
        <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3.5">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
            <div>
              <p className="text-[11px] font-semibold text-slate-400">Before you decide</p>
              <ul className="mt-1.5 space-y-1">
                {match.reviewFlags.map((flag, index) => <li key={index} className="text-[11px] leading-5 text-slate-500">• {flag}</li>)}
              </ul>
            </div>
          </div>
        </div>
      )}

      <p className="text-[11px] leading-5 text-slate-600">This is a guide based on the job details and resume. It is not a hiring decision. Review the candidate profile and original resume yourself.</p>
    </div>
  );
}
