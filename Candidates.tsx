import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Plus, ScanLine, Search, UsersRound } from 'lucide-react';
import { api } from '../services/api';
import { useApi } from '../hooks/useApi';
import { PageHeader } from '../components/PageHeader';
import { CandidateFormModal } from '../components/forms/CandidateFormModal';
import { Avatar, Badge, Button, Card, inputClass, SampleTag } from '../components/ui/primitives';
import { EmptyState, ErrorState, TableSkeleton } from '../components/ui/states';
import { formatDate, stageMeta } from '../lib/utils';

const PAGE_SIZE = 25;

export default function Candidates() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [stage, setStage] = useState('');
  const [experience, setExperience] = useState('');
  const [sort, setSort] = useState('recent');
  const [page, setPage] = useState(1);
  const [addOpen, setAddOpen] = useState(false);

  const { data, loading, error, reload } = useApi(
    () => api.candidates.list({
      search: search.trim() || undefined,
      stage: stage || undefined,
      minExperience: experience ? Number(experience) : undefined,
      sort,
      page,
      pageSize: PAGE_SIZE,
    }),
    [search, stage, experience, sort, page],
  );

  useEffect(() => {
    if (searchParams.get('add') === '1') setAddOpen(true);
  }, [searchParams]);

  useEffect(() => {
    setPage(1);
  }, [search, stage, experience, sort]);

  const candidates = data?.candidates ?? [];
  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hasFilters = Boolean(search.trim() || stage || experience || sort !== 'recent');
  const sampleCount = data?.sampleCount ?? 0;

  const closeAdd = () => {
    setAddOpen(false);
    if (searchParams.has('add')) {
      const next = new URLSearchParams(searchParams);
      next.delete('add');
      setSearchParams(next, { replace: true });
    }
  };

  const clearFilters = () => {
    setSearch('');
    setStage('');
    setExperience('');
    setSort('recent');
  };

  const summary = useMemo(() => {
    if (loading) return 'Loading candidates…';
    if (total === 0) return 'No candidates yet';
    return `${total} candidate${total === 1 ? '' : 's'}`;
  }, [loading, total]);

  if (error) return <ErrorState message={error} onRetry={reload} />;

  return (
    <div>
      <PageHeader
        title="Candidates"
        description="Everyone you have added or screened, with their latest job match."
        actions={
          <>
            <Link to="/screening"><Button variant="secondary" icon={ScanLine}>Screen resumes</Button></Link>
            <Button icon={Plus} onClick={() => setAddOpen(true)}>Add candidate</Button>
          </>
        }
      />

      {sampleCount > 0 && (
        <div className="mb-5 flex items-center gap-2.5 rounded-lg border border-amber-400/15 bg-amber-400/[0.04] px-4 py-2.5">
          <SampleTag />
          <p className="text-xs text-amber-100/80">Sample candidates are included so you can explore the workspace.</p>
        </div>
      )}

      <Card className="mb-4 p-3.5">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              className={`${inputClass} pl-9`}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name, skill or location"
              aria-label="Search candidates"
            />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:flex">
            <select className={`${inputClass} lg:w-[145px]`} value={stage} onChange={(event) => setStage(event.target.value)} aria-label="Filter by hiring status">
              <option value="">All statuses</option>
              <option value="new">New</option>
              <option value="screening">Screening</option>
              <option value="interview">Interview</option>
              <option value="offer">Offer</option>
              <option value="hired">Hired</option>
              <option value="rejected">Rejected</option>
            </select>
            <select className={`${inputClass} lg:w-[145px]`} value={experience} onChange={(event) => setExperience(event.target.value)} aria-label="Filter by experience">
              <option value="">Any experience</option>
              <option value="2">2+ years</option>
              <option value="5">5+ years</option>
              <option value="8">8+ years</option>
            </select>
            <select className={`${inputClass} col-span-2 sm:col-span-1 lg:w-[135px]`} value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort candidates">
              <option value="recent">Newest first</option>
              <option value="name">Name A–Z</option>
              <option value="experience">Most experience</option>
              <option value="match">Best job match</option>
            </select>
          </div>
        </div>
        {hasFilters && (
          <div className="mt-2.5 flex items-center justify-between gap-3">
            <p className="text-xs text-slate-500">{summary}</p>
            <button type="button" onClick={clearFilters} className="text-xs font-medium text-accent-soft hover:text-white">Clear filters</button>
          </div>
        )}
      </Card>

      {loading ? (
        <Card><TableSkeleton rows={5} /></Card>
      ) : candidates.length === 0 ? (
        <Card>
          <EmptyState
            className="border-0 bg-transparent"
            icon={UsersRound}
            title={hasFilters ? 'No candidates match your filters' : 'Add your first candidate'}
            description={hasFilters ? 'Try a different search or clear the filters.' : 'Add a candidate manually, or upload a resume and we will create the profile for you.'}
            action={hasFilters
              ? <Button variant="secondary" size="sm" onClick={clearFilters}>Clear filters</Button>
              : <div className="flex flex-wrap justify-center gap-2"><Button size="sm" icon={Plus} onClick={() => setAddOpen(true)}>Add candidate</Button><Link to="/screening"><Button size="sm" variant="secondary" icon={ScanLine}>Screen resumes</Button></Link></div>}
          />
        </Card>
      ) : (
        <>
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left">
                <thead>
                  <tr className="border-b border-white/[0.06] text-[11px] font-medium uppercase tracking-wide text-slate-500">
                    <th className="px-5 py-3">Candidate</th>
                    <th className="px-4 py-3">Job applied for</th>
                    <th className="px-4 py-3">Experience</th>
                    <th className="px-4 py-3">Skills</th>
                    <th className="px-4 py-3">Hiring status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {candidates.map((candidate) => (
                    <tr key={candidate.id} className="transition hover:bg-white/[0.02]">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar name={candidate.name} size="sm" />
                          <div className="min-w-0">
                            <Link to={`/candidates/${candidate.id}`} className="flex items-center gap-1.5 truncate text-sm font-medium text-slate-100 hover:text-white">
                              {candidate.name}
                              {candidate.isSample && <span className="rounded border border-dashed border-amber-400/30 px-1 py-0 text-[9px] text-amber-300/80">Sample</span>}
                            </Link>
                            <p className="mt-0.5 truncate text-xs text-slate-500">{candidate.email || candidate.location || 'No contact added'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="max-w-[190px] px-4 py-3.5">
                        {candidate.latestJobTitle ? (
                          <>
                            <p className="truncate text-sm text-slate-300">{candidate.latestJobTitle}</p>
                            <p className="mt-0.5 text-[11px] text-slate-500">{Math.round(candidate.latestJobScore ?? 0)}% job match</p>
                          </>
                        ) : <span className="text-sm text-slate-600">Not matched yet</span>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-sm text-slate-300">{candidate.yearsExperience || 0} yrs</td>
                      <td className="max-w-[220px] px-4 py-3.5">
                        <div className="flex flex-wrap gap-1">
                          {candidate.skills.slice(0, 3).map((skill) => (
                            <span key={skill} className="rounded border border-white/[0.06] bg-white/[0.03] px-1.5 py-0.5 text-[10px] text-slate-400">{skill}</span>
                          ))}
                          {candidate.skills.length > 3 && <span className="px-1 py-0.5 text-[10px] text-slate-600">+{candidate.skills.length - 3}</span>}
                          {candidate.skills.length === 0 && <span className="text-xs text-slate-600">No skills added</span>}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <Badge className={stageMeta[candidate.stage]?.className}>{stageMeta[candidate.stage]?.label}</Badge>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link to={`/candidates/${candidate.id}`} className="text-xs font-medium text-accent-soft hover:text-white">View details</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="space-y-3 md:hidden">
            {candidates.map((candidate) => (
              <Link key={candidate.id} to={`/candidates/${candidate.id}`} className="card-surface card-surface-hover block p-4">
                <div className="flex items-start gap-3">
                  <Avatar name={candidate.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-sm font-medium text-slate-100">{candidate.name}</p>
                      {candidate.isSample && <span className="rounded border border-dashed border-amber-400/30 px-1 text-[9px] text-amber-300/80">Sample</span>}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-500">{candidate.latestJobTitle ?? 'Not matched to a job yet'}</p>
                  </div>
                  <Badge className={stageMeta[candidate.stage]?.className}>{stageMeta[candidate.stage]?.label}</Badge>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                  <span>{candidate.yearsExperience || 0} yrs experience</span>
                  {candidate.latestJobScore != null && <span>{Math.round(candidate.latestJobScore)}% job match</span>}
                  <span>Added {formatDate(candidate.createdAt)}</span>
                </div>
                {candidate.skills.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {candidate.skills.slice(0, 4).map((skill) => <span key={skill} className="rounded border border-white/[0.06] bg-white/[0.03] px-1.5 py-0.5 text-[10px] text-slate-400">{skill}</span>)}
                  </div>
                )}
              </Link>
            ))}
          </div>

          {pages > 1 && (
            <div className="mt-4 flex items-center justify-between">
              <p className="text-xs text-slate-500">Page {page} of {pages}</p>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" icon={ChevronLeft} disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</Button>
                <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => setPage((value) => Math.min(pages, value + 1))}>Next <ChevronRight className="h-3.5 w-3.5" /></Button>
              </div>
            </div>
          )}
        </>
      )}

      <CandidateFormModal
        open={addOpen}
        onClose={closeAdd}
        onSaved={() => {
          closeAdd();
          reload();
        }}
      />
    </div>
  );
}
