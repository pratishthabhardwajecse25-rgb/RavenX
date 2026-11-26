import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  BriefcaseBusiness,
  Check,
  ChevronDown,
  Download,
  Eye,
  FileText,
  Loader2,
  RefreshCw,
  ScanLine,
  Search,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import type { Job, ResumeRecord, StoredMatch, UploadResult } from '../types';
import { api, ApiError } from '../services/api';
import { useApi } from '../hooks/useApi';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/PageHeader';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { Badge, Button, Card, inputClass, ProgressBar, SampleTag, ScoreRing } from '../components/ui/primitives';
import { EmptyState, ErrorState, LoadingState, Skeleton } from '../components/ui/states';
import { MatchDetailModal } from '../components/MatchDetailModal';
import { experienceRange, formatDateTime, formatFileSize, matchRecommendation, scoreColor } from '../lib/utils';

type QueueStatus = 'queued' | 'processing' | 'done' | 'error';

interface QueueItem {
  id: string;
  file: File;
  status: QueueStatus;
  error?: string;
  result?: UploadResult;
}

const MAX_FILES = 10;

function queueId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `upload-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function resultMatch(item: QueueItem): StoredMatch | null {
  return item.result?.match ?? null;
}

export default function Screening() {
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const requestedJob = searchParams.get('job');
  const inputRef = useRef<HTMLInputElement>(null);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState('');
  const [screenedJobId, setScreenedJobId] = useState<string | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [librarySearch, setLibrarySearch] = useState('');
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [preview, setPreview] = useState<ResumeRecord | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [deleteResume, setDeleteResume] = useState<ResumeRecord | null>(null);
  const [deletingResume, setDeletingResume] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState<{ match: StoredMatch; job: Job } | null>(null);

  const jobsApi = useApi(() => api.jobs.list({ sort: 'recent' }), []);
  const settingsApi = useApi(api.settings.get, []);
  const resumesApi = useApi(api.resumes.list, []);
  const candidatesApi = useApi(() => api.candidates.list({ pageSize: 100 }), []);

  const jobs = jobsApi.data?.jobs ?? [];
  const activeJobs = jobs.filter((job) => job.status === 'active');
  const selectedJob = jobs.find((job) => job.id === selectedJobId);
  const maxMb = settingsApi.data?.system.maxUploadMb ?? 10;
  const maxBytes = maxMb * 1024 * 1024;
  const allResumes = resumesApi.data?.resumes ?? [];

  const candidateNames = (() => {
    const map = new Map<string, string>();
    for (const candidate of candidatesApi.data?.candidates ?? []) map.set(candidate.id, candidate.name);
    return map;
  })();

  useEffect(() => {
    if (!requestedJob || selectedJobId) return;
    const requested = jobs.find((job) => job.id === requestedJob && job.status === 'active');
    if (requested) setSelectedJobId(requested.id);
  }, [requestedJob, jobs, selectedJobId]);

  useEffect(() => {
    if (!previewId) {
      setPreview(null);
      return;
    }
    let cancelled = false;
    setPreviewLoading(true);
    setPreviewError(null);
    api.resumes.get(previewId)
      .then((resume) => { if (!cancelled) setPreview(resume); })
      .catch((caught: Error) => { if (!cancelled) setPreviewError(caught.message); })
      .finally(() => { if (!cancelled) setPreviewLoading(false); });
    return () => { cancelled = true; };
  }, [previewId]);

  const queuedCount = queue.filter((item) => item.status === 'queued').length;
  const doneItems = queue.filter((item) => item.status === 'done');
  const errorItems = queue.filter((item) => item.status === 'error');
  const completedCount = queue.filter((item) => item.status === 'done' || item.status === 'error').length;
  const progress = queue.length ? Math.round((completedCount / queue.length) * 100) : 0;

  const filteredResumes = allResumes.filter((resume) => {
    if (!librarySearch.trim()) return true;
    const name = resume.candidateId ? candidateNames.get(resume.candidateId) ?? '' : '';
    return `${resume.originalName} ${name}`.toLowerCase().includes(librarySearch.toLowerCase());
  });

  const addFiles = (files: FileList | File[]) => {
    const next: QueueItem[] = [];
    const errors: string[] = [];
    const existingNames = new Set(queue.map((item) => item.file.name.toLowerCase()));
    for (const file of Array.from(files)) {
      if (queue.length + next.length >= MAX_FILES) {
        errors.push(`You can screen up to ${MAX_FILES} resumes at a time.`);
        break;
      }
      if (!/\.(pdf|docx)$/i.test(file.name)) {
        errors.push(`${file.name} is not a PDF or DOCX file.`);
        continue;
      }
      if (file.size > maxBytes) {
        errors.push(`${file.name} is larger than ${maxMb} MB.`);
        continue;
      }
      if (existingNames.has(file.name.toLowerCase())) {
        errors.push(`${file.name} is already in this batch.`);
        continue;
      }
      existingNames.add(file.name.toLowerCase());
      next.push({ id: queueId(), file, status: 'queued' });
    }
    if (next.length) setQueue((current) => [...current, ...next]);
    if (errors.length) toast.error(errors[0], errors.length > 1 ? `${errors.length} files were skipped` : 'File not added');
  };

  const handleInput = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) addFiles(event.target.files);
    event.target.value = '';
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    if (event.dataTransfer.files) addFiles(event.dataTransfer.files);
  };

  const removeItem = (id: string) => {
    if (uploading) return;
    setQueue((current) => current.filter((item) => item.id !== id));
  };

  const screenResumes = async () => {
    if (!selectedJob || uploading) return;
    const pending = queue.filter((item) => item.status === 'queued');
    if (!pending.length) return;
    setUploading(true);
    setScreenedJobId(selectedJob.id);
    let succeeded = 0;
    let failed = 0;
    for (const item of pending) {
      setQueue((current) => current.map((entry) => entry.id === item.id ? { ...entry, status: 'processing', error: undefined } : entry));
      try {
        const result = await api.resumes.upload(item.file, selectedJob.id);
        succeeded += 1;
        setQueue((current) => current.map((entry) => entry.id === item.id ? { ...entry, status: 'done', result } : entry));
      } catch (caught) {
        failed += 1;
        const message = caught instanceof ApiError ? caught.message : 'This resume could not be screened.';
        setQueue((current) => current.map((entry) => entry.id === item.id ? { ...entry, status: 'error', error: message } : entry));
      }
    }
    setUploading(false);
    jobsApi.reload();
    resumesApi.reload();
    candidatesApi.reload();
    if (succeeded > 0) {
      toast.success(`${succeeded} resume${succeeded === 1 ? '' : 's'} screened.`, failed ? `${failed} could not be screened` : `Results are ready for ${selectedJob.title}`);
    } else if (failed > 0) {
      toast.error('None of the resumes could be screened.', 'Review the messages below and try again.');
    }
  };

  const screenMore = () => {
    setQueue([]);
    setScreenedJobId(null);
    inputRef.current?.click();
  };

  const removeResumeRecord = async () => {
    if (!deleteResume) return;
    setDeletingResume(true);
    try {
      await api.resumes.remove(deleteResume.id);
      toast.success('Resume removed from this workspace.');
      setDeleteResume(null);
      resumesApi.reload();
      candidatesApi.reload();
    } catch (caught) {
      toast.error(caught instanceof ApiError ? caught.message : 'Unable to remove this resume.', 'Resume not removed');
    } finally {
      setDeletingResume(false);
    }
  };

  const resultsJob = jobs.find((job) => job.id === screenedJobId) ?? selectedJob;
  const step = doneItems.length > 0 || errorItems.length > 0 ? 3 : selectedJobId ? 2 : 1;

  return (
    <div>
      <PageHeader
        title="Resume Screening"
        description="Choose a job, upload resumes and review how each candidate matches."
        actions={<Link to="/candidates"><Button variant="secondary">View candidates</Button></Link>}
      />

      <div className="mb-5 grid grid-cols-3 gap-2">
        {[
          { number: 1, label: 'Choose job' },
          { number: 2, label: 'Upload resumes' },
          { number: 3, label: 'Review results' },
        ].map((item) => (
          <div key={item.number} className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 ${step === item.number ? 'border-accent/30 bg-accent/[0.06]' : 'border-white/[0.06] bg-white/[0.015]'}`}>
            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${step > item.number ? 'bg-emerald-400/15 text-emerald-300' : step === item.number ? 'bg-accent text-white' : 'bg-white/[0.05] text-slate-500'}`}>
              {step > item.number ? <Check className="h-3 w-3" /> : item.number}
            </span>
            <span className={`truncate text-xs font-medium ${step === item.number ? 'text-white' : 'text-slate-500'}`}>{item.label}</span>
          </div>
        ))}
      </div>

      {jobsApi.error ? (
        <ErrorState message={jobsApi.error} onRetry={jobsApi.reload} />
      ) : jobsApi.loading ? (
        <Card className="p-5"><Skeleton className="h-24 w-full" /></Card>
      ) : activeJobs.length === 0 ? (
        <Card>
          <EmptyState
            className="border-0 bg-transparent"
            icon={BriefcaseBusiness}
            title="Add a job opening first"
            description="Resume screening compares candidates against a job. Create an active job to get started."
            action={<Link to="/jobs?add=1"><Button size="sm">Add job opening</Button></Link>}
          />
        </Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-5">
            <Card className="p-5">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-semibold text-white">1. Choose a job</h2>
                  <p className="mt-0.5 text-xs text-slate-500">Resumes will be compared against this role.</p>
                </div>
                <Badge variant="outline">{activeJobs.length} active</Badge>
              </div>
              <select
                className={inputClass}
                value={selectedJobId}
                onChange={(event) => { setSelectedJobId(event.target.value); setScreenedJobId(null); }}
                disabled={uploading}
                aria-label="Choose a job for screening"
              >
                <option value="">Select a job opening</option>
                {activeJobs.map((job) => <option key={job.id} value={job.id}>{job.title} — {job.location || 'Location not set'}</option>)}
              </select>
              {selectedJob && (
                <div className="mt-3 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3.5 py-3">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                    <span className="font-medium text-slate-200">{selectedJob.department || 'No department'}</span>
                    <span>{experienceRange(selectedJob.minExperience, selectedJob.maxExperience, true)} experience</span>
                    {selectedJob.educationRequirement && <span>{selectedJob.educationRequirement}</span>}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {selectedJob.requiredSkills.map((skill) => <span key={skill} className="rounded border border-accent/15 bg-accent/[0.06] px-1.5 py-0.5 text-[10px] text-accent-soft">{skill}</span>)}
                  </div>
                </div>
              )}
            </Card>

            <Card className="p-5">
              <div className="mb-3">
                <h2 className="font-display text-base font-semibold text-white">2. Upload resumes</h2>
                <p className="mt-0.5 text-xs text-slate-500">PDF or DOCX, up to {maxMb} MB each and {MAX_FILES} at a time.</p>
              </div>
              <div
                onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                className={`rounded-lg border border-dashed px-4 py-8 text-center transition ${dragging ? 'border-accent/60 bg-accent/[0.06]' : 'border-white/[0.1] bg-white/[0.015]'}`}
              >
                <input ref={inputRef} type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" multiple className="hidden" onChange={handleInput} />
                <UploadCloud className="mx-auto h-7 w-7 text-slate-500" strokeWidth={1.6} />
                <p className="mt-2.5 text-sm font-medium text-slate-200">Drop resumes here, or choose files</p>
                <p className="mt-1 text-xs text-slate-500">Each resume is saved as a candidate profile.</p>
                <Button variant="secondary" size="sm" className="mt-3" onClick={() => inputRef.current?.click()} disabled={uploading}>Choose resumes</Button>
              </div>

              {queue.length > 0 && (
                <div className="mt-4 space-y-2">
                  {queue.map((item) => (
                    <div key={item.id} className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <FileText className="h-4 w-4 shrink-0 text-slate-500" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium text-slate-200">{item.file.name}</p>
                          <p className="mt-0.5 text-[10px] text-slate-500">
                            {formatFileSize(item.file.size)}
                            {item.status === 'processing' && ' · Screening…'}
                            {item.status === 'queued' && ' · Ready'}
                            {item.status === 'done' && ' · Screened'}
                            {item.status === 'error' && ' · Could not screen'}
                          </p>
                        </div>
                        {item.status === 'processing' && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-accent-soft" />}
                        {item.status === 'done' && <Check className="h-4 w-4 shrink-0 text-emerald-400" />}
                        {item.status === 'error' && <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />}
                        {item.status === 'queued' && (
                          <button type="button" onClick={() => removeItem(item.id)} className="rounded p-1 text-slate-500 hover:bg-white/5 hover:text-white" aria-label={`Remove ${item.file.name}`}>
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      {item.error && <p className="mt-2 rounded border border-rose-400/15 bg-rose-400/[0.05] px-2 py-1.5 text-[11px] leading-4 text-rose-200">{item.error}</p>}
                    </div>
                  ))}
                  {uploading && (
                    <div className="pt-1">
                      <div className="mb-1.5 flex justify-between text-[11px] text-slate-500"><span>Screening resumes…</span><span>{completedCount} of {queue.length}</span></div>
                      <ProgressBar value={progress} height="h-1.5" />
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <button type="button" onClick={() => setQueue([])} disabled={uploading} className="text-xs text-slate-500 hover:text-white disabled:opacity-40">Clear list</button>
                    <Button onClick={screenResumes} loading={uploading} disabled={!selectedJobId || queuedCount === 0} icon={ScanLine}>
                      {uploading ? 'Screening…' : `Screen ${queuedCount} resume${queuedCount === 1 ? '' : 's'}`}
                    </Button>
                  </div>
                </div>
              )}
            </Card>

            {(doneItems.length > 0 || errorItems.length > 0) && (
              <Card className="overflow-hidden">
                <div className="flex flex-col gap-2 border-b border-white/[0.06] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="font-display text-base font-semibold text-white">3. Review results</h2>
                    <p className="mt-0.5 text-xs text-slate-500">{doneItems.length} screened{errorItems.length ? ` · ${errorItems.length} failed` : ''}{resultsJob ? ` for ${resultsJob.title}` : ''}</p>
                  </div>
                  <Button variant="secondary" size="sm" icon={RefreshCw} onClick={screenMore} disabled={uploading}>Screen more</Button>
                </div>
                <div className="divide-y divide-white/[0.05]">
                  {doneItems.map((item) => {
                    const match = resultMatch(item);
                    const candidate = item.result?.candidate;
                    if (!match || !candidate) return null;
                    const job = match.job ?? resultsJob;
                    const recommendation = matchRecommendation(match.overallScore);
                    return (
                      <div key={item.id} className="p-5">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                          <div className="flex min-w-0 flex-1 items-start gap-3">
                            <ScoreRing score={match.overallScore} size={58} stroke={4} />
                            <div className="min-w-0 flex-1">
                              <Link to={`/candidates/${candidate.id}`} className="text-sm font-semibold text-white hover:text-accent-soft">{candidate.name}</Link>
                              <p className="mt-0.5 text-xs text-slate-500">{candidate.title || 'Candidate'} · {candidate.yearsExperience || 0} yrs experience</p>
                              <p className="mt-1.5 text-xs leading-5" style={{ color: scoreColor(match.overallScore) }}>{recommendation}</p>
                            </div>
                          </div>
                          <Button variant="secondary" size="sm" onClick={() => job && setSelectedMatch({ match, job })}>View details</Button>
                        </div>
                        <div className="mt-3 grid gap-3 border-t border-white/[0.05] pt-3 sm:grid-cols-3">
                          <div>
                            <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">Matching skills</p>
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {match.matchedSkills.slice(0, 6).map((skill) => <span key={skill} className="rounded border border-emerald-400/15 bg-emerald-400/[0.06] px-1.5 py-0.5 text-[10px] text-emerald-300">{skill}</span>)}
                              {match.matchedSkills.length === 0 && <span className="text-xs text-slate-600">None found</span>}
                            </div>
                          </div>
                          <div>
                            <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">Missing skills</p>
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {match.missingSkills.slice(0, 6).map((skill) => <span key={skill} className="rounded border border-amber-400/15 bg-amber-400/[0.06] px-1.5 py-0.5 text-[10px] text-amber-300">{skill}</span>)}
                              {match.missingSkills.length === 0 && <span className="text-xs text-slate-600">No missing skills</span>}
                            </div>
                          </div>
                          <div>
                            <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">Relevant experience</p>
                            <p className="mt-1.5 text-xs leading-5 text-slate-300">{candidate.yearsExperience || 0} years{candidate.latestJobTitle ? ` · latest match: ${candidate.latestJobTitle}` : ''}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {errorItems.map((item) => (
                    <div key={item.id} className="flex items-start gap-3 px-5 py-4">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-200">{item.file.name}</p>
                        <p className="mt-0.5 text-xs leading-5 text-rose-200/80">{item.error}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>

          <div className="space-y-5">
            <Card className="p-5">
              <h2 className="font-display text-base font-semibold text-white">How screening works</h2>
              <ol className="mt-3 space-y-3 text-xs leading-5 text-slate-400">
                <li className="flex gap-2.5"><span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/[0.05] text-[10px] text-slate-400">1</span>Choose the job you are hiring for.</li>
                <li className="flex gap-2.5"><span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/[0.05] text-[10px] text-slate-400">2</span>Upload one or more PDF or DOCX resumes.</li>
                <li className="flex gap-2.5"><span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/[0.05] text-[10px] text-slate-400">3</span>Review the job match, matching skills and missing skills.</li>
              </ol>
              <p className="mt-4 border-t border-white/[0.06] pt-3 text-[11px] leading-5 text-slate-500">Always review candidates yourself. Screening is a guide, not a hiring decision.</p>
            </Card>

            <Card className="overflow-hidden">
              <button type="button" onClick={() => setLibraryOpen((value) => !value)} className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left">
                <span>
                  <span className="block text-sm font-semibold text-white">Previous uploads</span>
                  <span className="mt-0.5 block text-xs text-slate-500">{allResumes.length} resume{allResumes.length === 1 ? '' : 's'} in this workspace</span>
                </span>
                <ChevronDown className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${libraryOpen ? 'rotate-180' : ''}`} />
              </button>
              {libraryOpen && (
                <div className="border-t border-white/[0.06] px-4 pb-4 pt-3">
                  <div className="relative mb-2">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                    <input className={`${inputClass} h-9 pl-8 text-xs`} value={librarySearch} onChange={(event) => setLibrarySearch(event.target.value)} placeholder="Search resumes" />
                  </div>
                  {resumesApi.loading ? (
                    <div className="space-y-2 py-2">{Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-10 w-full" />)}</div>
                  ) : filteredResumes.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-500">{allResumes.length ? 'No resumes match your search.' : 'No resumes uploaded yet.'}</p>
                  ) : (
                    <div className="max-h-[420px] space-y-1 overflow-y-auto pr-1">
                      {filteredResumes.slice(0, 20).map((resume) => (
                        <div key={resume.id} className="flex items-center gap-2 rounded-lg px-2 py-2 hover:bg-white/[0.03]">
                          <FileText className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[11px] font-medium text-slate-300">{resume.candidateId ? (candidateNames.get(resume.candidateId) ?? resume.originalName) : resume.originalName}</p>
                            <p className="mt-0.5 flex items-center gap-1 truncate text-[10px] text-slate-600">{resume.isSample && <SampleTag className="px-1 py-0 text-[8px]" />}{formatDateTime(resume.createdAt)}</p>
                          </div>
                          <button type="button" onClick={() => setPreviewId(resume.id)} className="rounded p-1 text-slate-500 hover:bg-white/5 hover:text-white" aria-label="Preview resume"><Eye className="h-3.5 w-3.5" /></button>
                          {!resume.isSample && <a href={api.resumes.downloadUrl(resume.id)} className="rounded p-1 text-slate-500 hover:bg-white/5 hover:text-white" aria-label="Download resume"><Download className="h-3.5 w-3.5" /></a>}
                          <button type="button" onClick={() => setDeleteResume(resume)} className="rounded p-1 text-slate-500 hover:bg-rose-400/10 hover:text-rose-300" aria-label="Remove resume"><Trash2 className="h-3.5 w-3.5" /></button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(previewId)}
        onClose={() => setPreviewId(null)}
        title={preview?.candidateName ?? preview?.originalName ?? 'Resume'}
        description={preview ? `${preview.originalName} · ${formatFileSize(preview.fileSize)}` : undefined}
        size="xl"
      >
        {previewLoading ? <LoadingState label="Opening resume…" /> : previewError ? <ErrorState message={previewError} /> : preview ? (
          <div>
            {preview.isSample && <div className="mb-3 flex items-center gap-2 rounded-lg border border-amber-400/15 bg-amber-400/[0.04] px-3 py-2 text-[11px] text-amber-200"><SampleTag />This is sample resume text, not a real document.</div>}
            <pre className="max-h-[55vh] overflow-y-auto whitespace-pre-wrap rounded-lg border border-white/[0.06] bg-[#0d121a] p-4 font-mono text-[11px] leading-6 text-slate-400">{preview.resumeText || 'No extracted text is available for this resume.'}</pre>
            {!preview.isSample && <div className="mt-4 flex justify-end"><a href={api.resumes.downloadUrl(preview.id)} className="inline-flex h-9 items-center gap-2 rounded-lg bg-accent px-3.5 text-xs font-medium text-white"><Download className="h-3.5 w-3.5" />Download original</a></div>}
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteResume)}
        onClose={() => setDeleteResume(null)}
        onConfirm={removeResumeRecord}
        loading={deletingResume}
        title="Remove this resume?"
        description="The uploaded file will be removed from the workspace. The candidate profile and any job matches will stay."
        confirmLabel="Remove resume"
      />

      <MatchDetailModal
        open={Boolean(selectedMatch)}
        onClose={() => setSelectedMatch(null)}
        match={selectedMatch?.match ?? null}
        candidate={selectedMatch?.match.candidate}
        job={selectedMatch?.job}
      />
    </div>
  );
}
