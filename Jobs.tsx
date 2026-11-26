import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BriefcaseBusiness, ChevronRight, MapPin, Plus, Search } from 'lucide-react';
import { api } from '../services/api';
import { useApi } from '../hooks/useApi';
import { PageHeader } from '../components/PageHeader';
import { JobFormModal } from '../components/forms/JobFormModal';
import { Badge, Button, Card, inputClass, SampleTag } from '../components/ui/primitives';
import { EmptyState, ErrorState, TableSkeleton } from '../components/ui/states';
import { experienceRange, formatDate, jobStatusMeta } from '../lib/utils';

type StatusFilter = '' | 'active' | 'draft' | 'closed';

export default function Jobs() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('');
  const [addOpen, setAddOpen] = useState(false);

  const { data, loading, error, reload } = useApi(
    () => api.jobs.list({ search: search.trim() || undefined, status: status || undefined }),
    [search, status],
  );

  useEffect(() => {
    if (searchParams.get('add') === '1') setAddOpen(true);
  }, [searchParams]);

  const closeAdd = () => {
    setAddOpen(false);
    if (searchParams.has('add')) {
      const next = new URLSearchParams(searchParams);
      next.delete('add');
      setSearchParams(next, { replace: true });
    }
  };

  const jobs = data?.jobs ?? [];
  const counts = data?.counts;
  const sampleCount = jobs.filter((job) => job.isSample).length;
  const statusFilters: { value: StatusFilter; label: string; count?: number }[] = [
    { value: '', label: 'All', count: (counts?.active ?? 0) + (counts?.draft ?? 0) + (counts?.closed ?? 0) },
    { value: 'active', label: 'Active', count: counts?.active },
    { value: 'draft', label: 'Draft', count: counts?.draft },
    { value: 'closed', label: 'Closed', count: counts?.closed },
  ];

  if (error) return <ErrorState message={error} onRetry={reload} />;

  return (
    <div>
      <PageHeader
        title="Jobs"
        description="Create job openings and see how many candidates match each role."
        actions={<Button icon={Plus} onClick={() => setAddOpen(true)}>Add job</Button>}
      />

      {sampleCount > 0 && (
        <div className="mb-5 flex items-center gap-2.5 rounded-lg border border-amber-400/15 bg-amber-400/[0.04] px-4 py-2.5">
          <SampleTag />
          <p className="text-xs text-amber-100/80">Sample job openings are included so you can explore the workspace.</p>
        </div>
      )}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            className={`${inputClass} pl-9`}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search jobs by title, skill or location"
            aria-label="Search jobs"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {statusFilters.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setStatus(item.value)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition ${status === item.value ? 'border-accent/40 bg-accent/10 text-white' : 'border-white/[0.07] bg-white/[0.02] text-slate-400 hover:border-white/[0.12] hover:text-white'}`}
            >
              {item.label}
              {item.count !== undefined && <span className="text-[10px] text-slate-500">{item.count}</span>}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <Card><TableSkeleton rows={4} /></Card>
      ) : jobs.length === 0 ? (
        <Card>
          <EmptyState
            className="border-0 bg-transparent"
            icon={BriefcaseBusiness}
            title={search || status ? 'No jobs match this view' : 'Add your first job opening'}
            description={search || status ? 'Try a different search or status filter.' : 'Add the role, skills and experience you need. Then screen resumes against it.'}
            action={search || status
              ? <Button variant="secondary" size="sm" onClick={() => { setSearch(''); setStatus(''); }}>Clear filters</Button>
              : <Button size="sm" icon={Plus} onClick={() => setAddOpen(true)}>Add job</Button>}
          />
        </Card>
      ) : (
        <>
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left">
                <thead>
                  <tr className="border-b border-white/[0.06] text-[11px] font-medium uppercase tracking-wide text-slate-500">
                    <th className="px-5 py-3">Job opening</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Experience</th>
                    <th className="px-4 py-3">Matched candidates</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {jobs.map((job) => (
                    <tr key={job.id} className="transition hover:bg-white/[0.02]">
                      <td className="px-5 py-4">
                        <Link to={`/jobs/${job.id}`} className="flex items-center gap-1.5 text-sm font-medium text-slate-100 hover:text-white">
                          {job.title}
                          {job.isSample && <span className="rounded border border-dashed border-amber-400/30 px-1 py-0 text-[9px] text-amber-300/80">Sample</span>}
                        </Link>
                        <p className="mt-0.5 text-xs text-slate-500">{job.department || 'No department added'} · Added {formatDate(job.createdAt)}</p>
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-300">
                        <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-slate-600" />{job.location || 'Not set'}</span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-300">
                        {experienceRange(job.minExperience, job.maxExperience, true)}
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-300">
                        {job.candidateCount ?? 0}
                        {(job.candidateCount ?? 0) > 0 && <span className="ml-1 text-xs text-slate-500">matched</span>}
                      </td>
                      <td className="px-4 py-4"><Badge className={jobStatusMeta[job.status]?.className}>{jobStatusMeta[job.status]?.label}</Badge></td>
                      <td className="px-5 py-4 text-right">
                        <Link to={`/jobs/${job.id}`} className="inline-flex items-center gap-1 text-xs font-medium text-accent-soft hover:text-white">View <ChevronRight className="h-3.5 w-3.5" /></Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="space-y-3 md:hidden">
            {jobs.map((job) => (
              <Link key={job.id} to={`/jobs/${job.id}`} className="card-surface card-surface-hover block p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-100">{job.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{[job.department, job.location].filter(Boolean).join(' · ') || 'No department added'}</p>
                  </div>
                  <Badge className={jobStatusMeta[job.status]?.className}>{jobStatusMeta[job.status]?.label}</Badge>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                  <span>{experienceRange(job.minExperience, job.maxExperience, true)}</span>
                  <span>{job.candidateCount ?? 0} matched candidates</span>
                  <span>Added {formatDate(job.createdAt)}</span>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}

      <JobFormModal open={addOpen} onClose={closeAdd} onSaved={() => { closeAdd(); reload(); }} />
    </div>
  );
}
