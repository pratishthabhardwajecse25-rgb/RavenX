import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  BriefcaseBusiness,
  FileText,
  ScanLine,
  TrendingUp,
  UsersRound,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { api } from '../services/api';
import { useApi } from '../hooks/useApi';
import { PageHeader } from '../components/PageHeader';
import { Avatar, Badge, Button, Card, SampleTag } from '../components/ui/primitives';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/states';
import { activityMeta, experienceRange, formatDate, jobStatusMeta, stageMeta } from '../lib/utils';

function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
  to,
  loading,
}: {
  label: string;
  value: string | number;
  detail: string;
  icon: LucideIcon;
  to: string;
  loading: boolean;
}) {
  return (
    <Link to={to} className="card-surface card-surface-hover block p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-400">{label}</p>
        <Icon className="h-4 w-4 text-slate-500" strokeWidth={1.8} />
      </div>
      {loading ? (
        <Skeleton className="mt-4 h-8 w-16" />
      ) : (
        <p className="mt-3 font-display text-[30px] font-semibold leading-none tracking-[-0.03em] text-white">{value}</p>
      )}
      <p className="mt-2 text-xs leading-5 text-slate-500">{detail}</p>
    </Link>
  );
}

export default function Dashboard() {
  const { data, loading, error, reload } = useApi(api.analytics.dashboard, []);
  const stats = data?.stats;
  const candidates = data?.recentCandidates ?? [];
  const jobs = data?.activeJobs ?? [];
  const screeningActivity = (data?.recentActivity ?? []).filter((item) =>
    ['resume_processed', 'resume_failed', 'match_run'].includes(item.type),
  ).slice(0, 5);
  const interviewCount = (data?.pipeline ?? [])
    .filter((stage) => ['interview', 'offer', 'hired'].includes(stage.stage))
    .reduce((sum, stage) => sum + stage.count, 0);
  const sampleTotal = (data?.sampleData.candidates ?? 0) + (data?.sampleData.jobs ?? 0) + (data?.sampleData.resumes ?? 0);

  if (error) {
    return <ErrorState message={error} onRetry={reload} />;
  }

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="A clear view of your candidates, job openings and screening activity."
        actions={<Link to="/screening"><Button icon={ScanLine}>Screen resumes</Button></Link>}
      />

      {sampleTotal > 0 && (
        <div className="mb-5 flex flex-col gap-2 rounded-lg border border-amber-400/15 bg-amber-400/[0.04] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <SampleTag className="mt-0.5 shrink-0" />
            <p className="text-xs leading-5 text-amber-100/80">These are sample records for demonstration. Real hiring data is kept separate.</p>
          </div>
          <Link to="/settings" className="shrink-0 text-xs font-medium text-amber-200 hover:text-white">Manage sample data</Link>
        </div>
      )}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Hiring summary">
        <MetricCard
          label="Candidates"
          value={stats?.totalCandidates ?? 0}
          detail={stats?.totalCandidates ? 'People in your candidate list' : 'Add your first candidate'}
          icon={UsersRound}
          to="/candidates"
          loading={loading}
        />
        <MetricCard
          label="Active jobs"
          value={stats?.activeJobs ?? 0}
          detail={stats?.activeJobs ? 'Job openings currently active' : 'Add your first job'}
          icon={BriefcaseBusiness}
          to="/jobs"
          loading={loading}
        />
        <MetricCard
          label="Resumes screened"
          value={stats?.resumesProcessed ?? 0}
          detail={stats?.resumesThisWeek ? `${stats.resumesThisWeek} screened in the last 7 days` : 'Upload resumes to start screening'}
          icon={FileText}
          to="/screening"
          loading={loading}
        />
        <MetricCard
          label="Hiring progress"
          value={`${stats?.interviewStageRate ?? 0}%`}
          detail={stats?.totalCandidates ? `${interviewCount} of ${stats.totalCandidates} in interview or beyond` : 'Progress appears after candidates are added'}
          icon={TrendingUp}
          to="/reports"
          loading={loading}
        />
      </section>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-5 py-4">
            <div>
              <h2 className="font-display text-base font-semibold text-white">Recent candidates</h2>
              <p className="mt-0.5 text-xs text-slate-500">Latest people added to your list</p>
            </div>
            <Link to="/candidates" className="text-xs font-medium text-accent-soft hover:text-white">View all</Link>
          </div>
          {loading ? (
            <div className="space-y-4 p-5">{Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-12 w-full" />)}</div>
          ) : candidates.length === 0 ? (
            <EmptyState
              className="border-0 bg-transparent py-12"
              icon={UsersRound}
              title="No candidates yet"
              description="Add a candidate manually or upload a resume to get started."
              action={<Link to="/candidates?add=1"><Button size="sm">Add candidate</Button></Link>}
            />
          ) : (
            <div className="divide-y divide-white/[0.05]">
              {candidates.slice(0, 5).map((candidate) => (
                <Link key={candidate.id} to={`/candidates/${candidate.id}`} className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-white/[0.025]">
                  <Avatar name={candidate.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-100">{candidate.name}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {candidate.latestJobTitle ?? candidate.title ?? 'No job match yet'}
                    </p>
                  </div>
                  <div className="hidden shrink-0 text-right sm:block">
                    <p className="text-xs text-slate-400">{candidate.yearsExperience || 0} yrs experience</p>
                    <p className="mt-0.5 text-[11px] text-slate-600">{formatDate(candidate.createdAt)}</p>
                  </div>
                  <Badge className={stageMeta[candidate.stage]?.className}>{stageMeta[candidate.stage]?.label}</Badge>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-5 py-4">
            <div>
              <h2 className="font-display text-base font-semibold text-white">Active job openings</h2>
              <p className="mt-0.5 text-xs text-slate-500">Roles you are hiring for now</p>
            </div>
            <Link to="/jobs" className="text-xs font-medium text-accent-soft hover:text-white">View all</Link>
          </div>
          {loading ? (
            <div className="space-y-4 p-5">{Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-14 w-full" />)}</div>
          ) : jobs.length === 0 ? (
            <EmptyState
              className="border-0 bg-transparent py-12"
              icon={BriefcaseBusiness}
              title="No active job openings"
              description="Add a job opening to start matching candidates."
              action={<Link to="/jobs?add=1"><Button size="sm">Add job</Button></Link>}
            />
          ) : (
            <div className="divide-y divide-white/[0.05]">
              {jobs.slice(0, 5).map((job) => (
                <Link key={job.id} to={`/jobs/${job.id}`} className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-white/[0.025]">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-100">{job.title}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {[job.department, job.location].filter(Boolean).join(' · ') || 'No department added'}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-xs text-slate-300">{job.candidateCount ?? 0} matched</p>
                    <p className="mt-0.5 text-[11px] text-slate-600">{experienceRange(job.minExperience, job.maxExperience, true)}</p>
                  </div>
                  <Badge className={jobStatusMeta[job.status]?.className}>{jobStatusMeta[job.status]?.label}</Badge>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card className="mt-5 overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-white/[0.06] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-white">Recent screening activity</h2>
            <p className="mt-0.5 text-xs text-slate-500">Resume uploads and job matches from your workspace</p>
          </div>
          <Link to="/screening" className="inline-flex items-center gap-1 text-xs font-medium text-accent-soft hover:text-white">
            Go to screening <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
        {loading ? (
          <div className="space-y-4 p-5">{Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-10 w-full" />)}</div>
        ) : screeningActivity.length === 0 ? (
          <EmptyState
            className="border-0 bg-transparent py-12"
            icon={ScanLine}
            title="No screening activity yet"
            description="Upload your first resume to see screening results here."
            action={<Link to="/screening"><Button size="sm">Screen resumes</Button></Link>}
          />
        ) : (
          <div className="divide-y divide-white/[0.05]">
            {screeningActivity.map((item) => {
              const meta = activityMeta[item.type];
              return (
                <div key={item.id} className="flex items-start gap-3 px-5 py-3.5">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-slate-600" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm leading-6 text-slate-300">{item.message}</p>
                    <p className="mt-0.5 text-[11px] text-slate-600">{formatDate(item.created_at)}</p>
                  </div>
                  {meta && <Badge variant="outline" className="hidden shrink-0 sm:inline-flex">{meta.label}</Badge>}
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
