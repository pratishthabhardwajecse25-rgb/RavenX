import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  GraduationCap,
  MapPin,
  Pencil,
  RefreshCw,
  ScanLine,
  Search,
  Target,
  Trash2,
  UsersRound,
} from 'lucide-react';
import type { StoredMatch } from '../types';
import { api, ApiError } from '../services/api';
import { useApi } from '../hooks/useApi';
import { useToast } from '../context/ToastContext';
import { JobFormModal } from '../components/forms/JobFormModal';
import { ConfirmDialog } from '../components/ui/Modal';
import { Avatar, Badge, Button, Card, SampleTag, ScoreRing } from '../components/ui/primitives';
import { EmptyState, ErrorState, LoadingState, Skeleton } from '../components/ui/states';
import { MatchDetailModal } from '../components/MatchDetailModal';
import { experienceRange, formatDate, jobStatusMeta, matchRecommendation, relativeTime } from '../lib/utils';

export default function JobDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const { data, loading, error, reload, setData } = useApi(() => api.matches.job(id as string), [id], { enabled: Boolean(id) });
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [running, setRunning] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState<StoredMatch | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => { setSearch(''); }, [id]);

  const job = data?.job;
  const matches = data?.matches ?? [];
  const filteredMatches = search.trim()
    ? matches.filter((match) => [match.candidate?.name, match.candidate?.title, match.matchedSkills.join(' ')].filter(Boolean).join(' ').toLowerCase().includes(search.toLowerCase()))
    : matches;

  const runMatching = async () => {
    if (!job) return;
    setRunning(true);
    try {
      const result = await api.matches.runJob(job.id);
      setData(result);
      toast.success('Job matches updated.', `${result.candidateCount} candidates compared with ${job.title}`);
    } catch (caught) {
      toast.error(caught instanceof ApiError ? caught.message : 'Unable to update job matches.', 'Job matches not updated');
    } finally {
      setRunning(false);
    }
  };

  const removeJob = async () => {
    if (!job) return;
    setDeleting(true);
    try {
      await api.jobs.remove(job.id);
      toast.success(`${job.title} was removed.`);
      navigate('/jobs');
    } catch (caught) {
      toast.error(caught instanceof ApiError ? caught.message : 'Unable to remove this job.', 'Job not removed');
      setDeleting(false);
    }
  };

  if (loading && !data) return <LoadingState label="Loading job opening…" />;
  if (error || !job) return <ErrorState message={error ?? 'Job not found.'} onRetry={reload} />;

  return (
    <div>
      <Link to="/jobs" className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-white">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to jobs
      </Link>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className={jobStatusMeta[job.status]?.className}>{jobStatusMeta[job.status]?.label}</Badge>
              {job.isSample && <SampleTag />}
              <span className="text-[11px] text-slate-600">Added {formatDate(job.createdAt)}</span>
            </div>
            <h1 className="mt-3 font-display text-2xl font-semibold tracking-tight text-white">{job.title}</h1>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
              <span className="flex items-center gap-1.5"><UsersRound className="h-3 w-3 text-slate-600" />{job.department || 'No department'}</span>
              <span className="flex items-center gap-1.5"><MapPin className="h-3 w-3 text-slate-600" />{job.location || 'Location not set'}</span>
              <span className="flex items-center gap-1.5"><Clock3 className="h-3 w-3 text-slate-600" />{experienceRange(job.minExperience, job.maxExperience)}</span>
              <span className="flex items-center gap-1.5"><GraduationCap className="h-3 w-3 text-slate-600" />{job.educationRequirement || 'No education requirement'}</span>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              <Badge variant="outline">{matches.length} matched candidate{matches.length === 1 ? '' : 's'}</Badge>
              {matches.length > 0 && <span className="text-slate-500">Top match {Math.round(Math.max(...matches.map((match) => match.overallScore)))}%</span>}
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Link to={`/screening?job=${job.id}`}><Button size="sm" icon={ScanLine}>Screen resumes</Button></Link>
            <Button variant="secondary" size="sm" icon={Pencil} onClick={() => setEditOpen(true)}>Edit</Button>
            <button type="button" onClick={() => setDeleteOpen(true)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.07] px-3 text-xs font-medium text-slate-400 transition hover:border-rose-400/20 hover:text-rose-300" aria-label="Delete job"><Trash2 className="h-4 w-4" />Delete</button>
          </div>
        </div>
      </Card>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-4">
          <Card className="p-5">
            <h2 className="font-display text-base font-semibold text-white">About the role</h2>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-400">{job.description}</p>
          </Card>

          <Card className="p-5">
            <h2 className="font-display text-base font-semibold text-white">Hiring requirements</h2>
            <div className="mt-4">
              <p className="text-[11px] font-medium text-slate-500">Required skills</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {job.requiredSkills.map((skill) => <span key={skill} className="rounded-md border border-accent/15 bg-accent/[0.06] px-2 py-1 text-xs text-accent-soft">{skill}</span>)}
              </div>
            </div>
            {job.preferredSkills.length > 0 && (
              <div className="mt-4">
                <p className="text-[11px] font-medium text-slate-500">Preferred skills</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {job.preferredSkills.map((skill) => <span key={skill} className="rounded-md border border-white/[0.07] bg-white/[0.03] px-2 py-1 text-xs text-slate-300">{skill}</span>)}
                </div>
              </div>
            )}
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/[0.06] pt-4">
              <div><p className="text-[11px] text-slate-500">Experience</p><p className="mt-1 text-xs text-slate-300">{experienceRange(job.minExperience, job.maxExperience)}</p></div>
              <div><p className="text-[11px] text-slate-500">Education</p><p className="mt-1 text-xs text-slate-300">{job.educationRequirement || 'Not required'}</p></div>
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-slate-500" />
              <h2 className="font-display text-base font-semibold text-white">Matching status</h2>
            </div>
            <p className="mt-2 text-xs leading-5 text-slate-500">
              {data?.lastRunAt ? `Candidates were last compared ${relativeTime(data.lastRunAt)}.` : 'Candidates have not been compared with this job yet.'}
            </p>
            <Button variant="secondary" size="sm" className="mt-3" icon={RefreshCw} loading={running} onClick={runMatching}>
              {matches.length ? 'Refresh matches' : 'Find matches'}
            </Button>
            <p className="mt-3 text-[11px] leading-5 text-slate-600">Job matches are a guide based on skills, experience, education and the job description. Always review candidates yourself.</p>
          </Card>
        </div>

        <Card className="overflow-hidden lg:col-span-8">
          <div className="border-b border-white/[0.06] p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-white">Matched candidates</h2>
                <p className="mt-0.5 text-xs text-slate-500">Ordered by how well each candidate matches this job</p>
              </div>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search candidates…" className="h-9 w-full rounded-lg border border-white/[0.08] bg-white/[0.03] pl-8 pr-3 text-xs text-slate-200 outline-none placeholder:text-slate-600 focus:border-accent/40 sm:w-52" aria-label="Search matched candidates" />
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Badge variant="outline">{filteredMatches.length} candidate{filteredMatches.length === 1 ? '' : 's'}</Badge>
              {data?.lastRunAt && <span className="text-[11px] text-slate-600">Last checked {formatDate(data.lastRunAt)}</span>}
            </div>
          </div>

          {loading ? (
            <div className="space-y-3 p-4">{Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-24" />)}</div>
          ) : filteredMatches.length ? (
            <div className="divide-y divide-white/[0.05]">
              {filteredMatches.map((match, index) => (
                <div key={match.id} className="p-4 transition hover:bg-white/[0.02] sm:p-5">
                  <div className="flex items-start gap-3">
                    <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border text-[10px] font-semibold tabular-nums ${index === 0 ? 'border-accent/30 bg-accent/15 text-accent-soft' : 'border-white/[0.07] bg-white/[0.025] text-slate-500'}`}>#{index + 1}</div>
                    <Link to={`/candidates/${match.candidateId}`} className="shrink-0"><Avatar name={match.candidate?.name ?? 'Candidate'} /></Link>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Link to={`/candidates/${match.candidateId}`} className="truncate text-sm font-medium text-slate-200 hover:text-white">{match.candidate?.name ?? 'Unknown candidate'}</Link>
                        {match.candidate?.isSample && <SampleTag />}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {match.candidate?.title || 'Job title not added'} · {match.candidate?.yearsExperience ?? 0} yrs · {match.candidate?.location || 'Location not set'}
                      </p>
                      <p className="mt-1 text-[11px]" style={{ color: match.overallScore >= 70 ? '#8b7dff' : '#94a3b8' }}>{matchRecommendation(match.overallScore)}</p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {match.matchedSkills.slice(0, 4).map((skill) => <span key={skill} className="rounded border border-emerald-400/15 bg-emerald-400/[0.06] px-1.5 py-0.5 text-[10px] text-emerald-300">{skill}</span>)}
                        {match.missingRequiredSkills.length > 0 && <span className="rounded border border-amber-400/15 bg-amber-400/[0.06] px-1.5 py-0.5 text-[10px] text-amber-300">{match.missingRequiredSkills.length} required skill{match.missingRequiredSkills.length === 1 ? '' : 's'} missing</span>}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <ScoreRing score={match.overallScore} size={48} stroke={4} />
                      <button type="button" onClick={() => setSelectedMatch(match)} className="text-[10px] font-medium text-accent-soft hover:text-white">View match</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-5">
              <EmptyState
                className="border-0 bg-transparent"
                icon={Target}
                title={matches.length ? 'No candidates match this search' : 'No matched candidates yet'}
                description={matches.length ? 'Try a different name or skill.' : 'Compare candidates already in your list with this job, or upload resumes to add new candidates.'}
                action={matches.length
                  ? <Button variant="secondary" size="sm" onClick={() => setSearch('')}>Clear search</Button>
                  : <div className="flex flex-wrap justify-center gap-2"><Button size="sm" icon={RefreshCw} loading={running} onClick={runMatching}>Find matches</Button><Link to={`/screening?job=${job.id}`}><Button size="sm" variant="secondary" icon={ScanLine}>Screen resumes</Button></Link></div>}
              />
            </div>
          )}
          {filteredMatches.length > 0 && (
            <div className="border-t border-white/[0.05] px-5 py-3">
              <p className="text-[11px] leading-5 text-slate-600">A job match is a guide, not a hiring decision. Review the candidate's profile and resume before moving forward.</p>
            </div>
          )}
        </Card>
      </div>

      <JobFormModal open={editOpen} onClose={() => setEditOpen(false)} job={job} onSaved={() => { setEditOpen(false); reload(); }} />
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={removeJob}
        loading={deleting}
        title="Remove this job opening?"
        description={`This removes ${job.title} and its job match history. Candidate profiles and resumes will stay.`}
        confirmLabel="Remove job"
      />
      <MatchDetailModal open={Boolean(selectedMatch)} onClose={() => setSelectedMatch(null)} match={selectedMatch} candidate={selectedMatch?.candidate} job={job} />
    </div>
  );
}
