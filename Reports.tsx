import { Link } from 'react-router-dom';
import { BarChart3, BriefcaseBusiness, Download, RefreshCw, UsersRound } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../services/api';
import { useApi } from '../hooks/useApi';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/PageHeader';
import { Badge, Button, Card, SampleTag } from '../components/ui/primitives';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/states';
import { downloadCsv, formatDate, jobStatusMeta } from '../lib/utils';

const tooltipProps = {
  contentStyle: {
    background: '#11161f',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 8,
    fontSize: 11,
    color: '#e2e8f0',
  },
  itemStyle: { color: '#94a3b8', fontSize: 11 },
  labelStyle: { color: '#fff', fontSize: 11, marginBottom: 4 },
  cursor: { fill: 'rgba(255,255,255,.025)' },
};

const stageColors: Record<string, string> = {
  new: '#38bdf8',
  screening: '#8b7dff',
  interview: '#22d3ee',
  offer: '#fbbf24',
  hired: '#34d399',
  rejected: '#fb7185',
};

export default function Reports() {
  const toast = useToast();
  const { data, loading, error, reload } = useApi(api.analytics.all, []);

  const summary = data?.summary;
  const pipeline = data?.pipeline;
  const stages = data?.stages ?? [];
  const skills = data?.skills ?? [];
  const jobs = data?.jobs ?? [];
  const totalEvaluated = stages.reduce((sum, stage) => sum + stage.count, 0);
  const isEmpty = !loading && (summary?.totalCandidates ?? 0) === 0 && (summary?.totalJobs ?? 0) === 0;

  const exportReport = () => {
    if (!data) return;
    const rows: (string | number | null | undefined)[][] = [
      ['TalentIQ hiring report'],
      ['Generated', formatDate(new Date().toISOString())],
      [],
      ['Summary', 'Value'],
      ['Candidates', data.summary.totalCandidates],
      ['Active job openings', data.summary.activeJobs],
      ['Resumes screened', data.summary.resumesProcessed],
      ['Average job match', data.summary.averageMatchScore === null ? 'No matches yet' : `${Math.round(data.summary.averageMatchScore)}%`],
      ['Interview or beyond', data.pipeline.interviewsOrBeyond],
      ['Offers', data.pipeline.offers],
      ['Hired', data.pipeline.hired],
      [],
      ['Hiring progress', 'Candidates'],
      ...data.stages.map((stage) => [stage.label, stage.count]),
      [],
      ['Skill', 'Candidates with this skill'],
      ...data.skills.map((skill) => [skill.skill, skill.count]),
      [],
      ['Job opening', 'Status', 'Matched candidates', 'Average job match'],
      ...data.jobs.map((job) => [
        job.title,
        jobStatusMeta[job.status]?.label ?? job.status,
        job.candidateCount ?? 0,
        job.averageMatchScore === null || job.averageMatchScore === undefined ? '' : `${Math.round(job.averageMatchScore)}%`,
      ]),
    ];
    downloadCsv(`talentiq-report-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    toast.success('Report exported as CSV.', 'The file includes candidates, skills and job openings.');
  };

  if (error) return <ErrorState message={error} onRetry={reload} />;

  return (
    <div>
      <PageHeader
        title="Reports"
        description="A simple view of hiring progress, skills and job-wise results."
        actions={
          <>
            <Button variant="secondary" icon={RefreshCw} onClick={reload} disabled={loading}>Refresh</Button>
            <Button icon={Download} onClick={exportReport} disabled={!data || isEmpty}>Export CSV</Button>
          </>
        }
      />

      {!loading && (summary?.sampleCandidates ?? 0) > 0 && (
        <div className="mb-5 flex items-center gap-2.5 rounded-lg border border-amber-400/15 bg-amber-400/[0.04] px-4 py-2.5">
          <SampleTag />
          <p className="text-xs text-amber-100/80">Sample candidates are included in these figures. Remove them in Settings when you no longer need them.</p>
        </div>
      )}

      {loading ? (
        <div className="space-y-5">
          <Card className="p-5"><Skeleton className="h-16 w-full" /></Card>
          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="p-5"><Skeleton className="h-[260px] w-full" /></Card>
            <Card className="p-5"><Skeleton className="h-[260px] w-full" /></Card>
          </div>
        </div>
      ) : isEmpty ? (
        <Card>
          <EmptyState
            className="border-0 bg-transparent py-16"
            icon={BarChart3}
            title="No reports yet"
            description="Add a job opening and a few candidates to see your hiring progress here."
            action={<div className="flex flex-wrap justify-center gap-2"><Link to="/jobs?add=1"><Button size="sm">Add job opening</Button></Link><Link to="/candidates?add=1"><Button size="sm" variant="secondary">Add candidate</Button></Link></div>}
          />
        </Card>
      ) : (
        <>
          <Card className="p-4 sm:p-5">
            <div className="grid grid-cols-2 gap-y-4 sm:grid-cols-4">
              {[
                { label: 'Candidates', value: summary?.totalCandidates ?? 0, note: 'in your candidate list' },
                { label: 'Resumes screened', value: summary?.resumesProcessed ?? 0, note: `${summary?.failedResumes ?? 0} could not be read` },
                { label: 'Average job match', value: summary?.averageMatchScore === null || summary?.averageMatchScore === undefined ? '—' : `${Math.round(summary.averageMatchScore)}%`, note: 'across current matches' },
                { label: 'Interview or beyond', value: pipeline?.interviewsOrBeyond ?? 0, note: `of ${pipeline?.total ?? 0} candidates` },
              ].map((item, index) => (
                <div key={item.label} className={`${index > 0 ? 'sm:border-l sm:border-white/[0.06] sm:pl-5' : ''} ${index % 2 === 1 ? 'border-l border-white/[0.06] pl-4 sm:pl-5' : ''}`}>
                  <p className="text-[11px] font-medium text-slate-500">{item.label}</p>
                  <p className="mt-1 font-display text-xl font-semibold text-white">{item.value}</p>
                  <p className="mt-0.5 text-[10px] text-slate-600">{item.note}</p>
                </div>
              ))}
            </div>
          </Card>

          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <Card className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-semibold text-white">Hiring progress</h2>
                  <p className="mt-0.5 text-xs text-slate-500">Candidates at each hiring stage</p>
                </div>
                <Badge variant="outline">{totalEvaluated} total</Badge>
              </div>
              {totalEvaluated === 0 ? (
                <div className="flex h-[240px] flex-col items-center justify-center text-center">
                  <UsersRound className="h-5 w-5 text-slate-600" />
                  <p className="mt-2 text-xs text-slate-500">Add candidates to see hiring progress.</p>
                </div>
              ) : (
                <div className="mt-4 h-[240px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stages} layout="vertical" margin={{ top: 0, right: 24, left: 0, bottom: 0 }}>
                      <CartesianGrid horizontal={false} stroke="rgba(255,255,255,.04)" />
                      <XAxis type="number" hide allowDecimals={false} />
                      <YAxis type="category" dataKey="label" axisLine={false} tickLine={false} width={78} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                      <Tooltip {...tooltipProps} />
                      <Bar dataKey="count" name="Candidates" radius={[0, 4, 4, 0]} barSize={18}>
                        {stages.map((stage) => <Cell key={stage.stage} fill={stageColors[stage.stage] ?? '#8b7dff'} fillOpacity={0.85} />)}
                        <LabelList dataKey="count" position="right" fill="#64748b" fontSize={10} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-semibold text-white">Skills in your candidate pool</h2>
                  <p className="mt-0.5 text-xs text-slate-500">Most common skills added to candidate profiles</p>
                </div>
                <Badge variant="outline">{skills.length ? `Top ${Math.min(8, skills.length)}` : 'No skills'}</Badge>
              </div>
              {skills.length === 0 ? (
                <div className="flex h-[240px] flex-col items-center justify-center text-center">
                  <BarChart3 className="h-5 w-5 text-slate-600" />
                  <p className="mt-2 text-xs text-slate-500">Add skills to candidate profiles to see this report.</p>
                </div>
              ) : (
                <div className="mt-4 h-[240px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={skills.slice(0, 8)} layout="vertical" margin={{ top: 0, right: 24, left: 0, bottom: 0 }}>
                      <CartesianGrid horizontal={false} stroke="rgba(255,255,255,.04)" />
                      <XAxis type="number" hide allowDecimals={false} />
                      <YAxis type="category" dataKey="skill" axisLine={false} tickLine={false} width={86} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                      <Tooltip {...tooltipProps} />
                      <Bar dataKey="count" name="Candidates" radius={[0, 4, 4, 0]} barSize={14}>
                        {skills.slice(0, 8).map((skill, index) => <Cell key={skill.skill} fill={index < 3 ? '#8b7dff' : '#475569'} />)}
                        <LabelList dataKey="count" position="right" fill="#64748b" fontSize={10} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>
          </div>

          <Card className="mt-5 overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-5 py-4">
              <div>
                <h2 className="font-display text-base font-semibold text-white">Results by job opening</h2>
                <p className="mt-0.5 text-xs text-slate-500">How many candidates match each role</p>
              </div>
              <Link to="/jobs" className="text-xs font-medium text-accent-soft hover:text-white">View jobs</Link>
            </div>
            {jobs.length === 0 ? (
              <EmptyState className="border-0 bg-transparent py-10" icon={BriefcaseBusiness} title="No job openings yet" description="Add a job opening to see results by role." action={<Link to="/jobs?add=1"><Button size="sm">Add job opening</Button></Link>} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left">
                  <thead>
                    <tr className="border-b border-white/[0.05] text-[11px] font-medium uppercase tracking-wide text-slate-500">
                      <th className="px-5 py-2.5">Job opening</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5">Matched candidates</th>
                      <th className="px-4 py-2.5">Average job match</th>
                      <th className="px-5 py-2.5" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {[...jobs].sort((a, b) => (b.candidateCount ?? 0) - (a.candidateCount ?? 0)).slice(0, 8).map((job) => (
                      <tr key={job.id} className="transition hover:bg-white/[0.02]">
                        <td className="px-5 py-3">
                          <Link to={`/jobs/${job.id}`} className="text-sm font-medium text-slate-200 hover:text-white">{job.title}</Link>
                          <p className="mt-0.5 text-[11px] text-slate-600">{job.department || 'No department'} · {job.location || 'No location'}</p>
                        </td>
                        <td className="px-4 py-3"><Badge className={jobStatusMeta[job.status]?.className}>{jobStatusMeta[job.status]?.label}</Badge></td>
                        <td className="px-4 py-3 text-sm text-slate-300">{job.candidateCount ?? 0}</td>
                        <td className="px-4 py-3 text-sm text-slate-300">{job.averageMatchScore === null || job.averageMatchScore === undefined ? 'Not matched yet' : `${Math.round(job.averageMatchScore)}%`}</td>
                        <td className="px-5 py-3 text-right"><Link to={`/jobs/${job.id}`} className="text-xs font-medium text-accent-soft hover:text-white">View</Link></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
