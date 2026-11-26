import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  Download,
  Eye,
  FileText,
  GraduationCap,
  Mail,
  MapPin,
  Pencil,
  Phone,
  ScanLine,
  Target,
  Trash2,
} from 'lucide-react';
import type { CandidateStage, ResumeRecord, StoredMatch } from '../types';
import { api, ApiError } from '../services/api';
import { useApi } from '../hooks/useApi';
import { useToast } from '../context/ToastContext';
import { CandidateFormModal } from '../components/forms/CandidateFormModal';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { Avatar, Badge, Button, Card, SampleTag, ScoreRing } from '../components/ui/primitives';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/states';
import { MatchDetailModal } from '../components/MatchDetailModal';
import { formatDate, formatFileSize, matchRecommendation, relativeTime, stageMeta } from '../lib/utils';

const stages: CandidateStage[] = ['new', 'screening', 'interview', 'offer', 'hired', 'rejected'];

function Section({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold text-white">{title}</h2>
          {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
        </div>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </Card>
  );
}

export default function CandidateDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const { data, loading, error, reload } = useApi(() => api.candidates.get(id as string), [id], { enabled: Boolean(id) });
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [stageUpdating, setStageUpdating] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState<StoredMatch | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [preview, setPreview] = useState<ResumeRecord | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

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

  const changeStage = async (stage: CandidateStage) => {
    if (!data || stage === data.stage) return;
    setStageUpdating(true);
    try {
      await api.candidates.updateStage(data.id, stage);
      toast.success(`${data.name} moved to ${stageMeta[stage]?.label}.`);
      reload();
    } catch (caught) {
      toast.error(caught instanceof ApiError ? caught.message : 'Unable to update hiring status.', 'Status not updated');
    } finally {
      setStageUpdating(false);
    }
  };

  const deleteCandidate = async () => {
    if (!data) return;
    setDeleting(true);
    try {
      await api.candidates.remove(data.id);
      toast.success(`${data.name} was removed.`);
      navigate('/candidates');
    } catch (caught) {
      toast.error(caught instanceof ApiError ? caught.message : 'Unable to remove this candidate.', 'Candidate not removed');
      setDeleting(false);
    }
  };

  if (loading && !data) return <LoadingState label="Loading candidate profile…" />;
  if (error || !data) return <ErrorState message={error ?? 'Candidate not found.'} onRetry={reload} />;

  return (
    <div>
      <Link to="/candidates" className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-white">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to candidates
      </Link>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start">
            <Avatar name={data.name} size="xl" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-semibold tracking-tight text-white">{data.name}</h1>
                {data.isSample && <SampleTag />}
              </div>
              <p className="mt-1 text-sm text-slate-400">{data.title || 'Job title not added'}</p>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
                {data.email && <a href={`mailto:${data.email}`} className="flex items-center gap-1.5 hover:text-slate-200"><Mail className="h-3 w-3 text-slate-600" />{data.email}</a>}
                {data.phone && <a href={`tel:${data.phone}`} className="flex items-center gap-1.5 hover:text-slate-200"><Phone className="h-3 w-3 text-slate-600" />{data.phone}</a>}
                {data.location && <span className="flex items-center gap-1.5"><MapPin className="h-3 w-3 text-slate-600" />{data.location}</span>}
                <span className="flex items-center gap-1.5"><CalendarDays className="h-3 w-3 text-slate-600" />Added {formatDate(data.createdAt)}</span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">Hiring status</span>
                  <select
                    value={data.stage}
                    disabled={stageUpdating}
                    onChange={(event) => changeStage(event.target.value as CandidateStage)}
                    className={`h-7 rounded-md border px-2 text-[11px] font-medium outline-none transition disabled:opacity-50 ${stageMeta[data.stage]?.className ?? ''}`}
                    aria-label="Hiring status"
                  >
                    {stages.map((stage) => <option key={stage} value={stage} className="bg-[#11161f] text-slate-200">{stageMeta[stage].label}</option>)}
                  </select>
                </div>
                <span className="text-xs text-slate-500">{data.yearsExperience || 0} years experience</span>
              </div>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button variant="secondary" size="sm" icon={Pencil} onClick={() => setEditOpen(true)}>Edit profile</Button>
            <button type="button" onClick={() => setDeleteOpen(true)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.07] px-3 text-xs font-medium text-slate-400 transition hover:border-rose-400/20 hover:text-rose-300" aria-label="Delete candidate"><Trash2 className="h-4 w-4" />Delete</button>
          </div>
        </div>
      </Card>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <Section title="Profile summary">
            <p className="whitespace-pre-wrap text-sm leading-6 text-slate-400">
              {data.summary || 'No summary has been added yet. Edit the profile to add a short note.'}
            </p>
          </Section>

          <Section title="Skills" action={<Badge variant="outline">{data.skills.length}</Badge>}>
            {data.skills.length ? (
              <div className="flex flex-wrap gap-1.5">
                {data.skills.map((skill) => <span key={skill} className="rounded-md border border-white/[0.07] bg-white/[0.03] px-2 py-1 text-xs text-slate-300">{skill}</span>)}
              </div>
            ) : <p className="text-xs text-slate-500">No skills added yet.</p>}
          </Section>

          <Section title="Work experience" description={`${data.yearsExperience || 0} years in total`}>
            {data.experience.length ? (
              <div className="space-y-5">
                {data.experience.map((entry, index) => (
                  <div key={index} className="relative border-l border-white/[0.08] pl-4 last:pb-0">
                    <span className="absolute -left-1 top-1.5 h-2 w-2 rounded-full bg-accent-soft" />
                    <p className="text-sm font-medium text-slate-200">{entry.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{[entry.company, [entry.start, entry.end].filter(Boolean).join(' – ')].filter(Boolean).join(' · ')}</p>
                    {entry.description && <p className="mt-1.5 text-xs leading-5 text-slate-500">{entry.description}</p>}
                  </div>
                ))}
              </div>
            ) : <p className="text-xs text-slate-500">No work history added. Total experience is based on the years entered.</p>}
          </Section>

          <Section title="Education">
            {data.education.length ? (
              <div className="space-y-4">
                {data.education.map((entry, index) => (
                  <div key={index} className="flex gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-white/[0.07] bg-white/[0.03]"><GraduationCap className="h-3.5 w-3.5 text-slate-500" /></div>
                    <div>
                      <p className="text-sm font-medium text-slate-200">{entry.degree}{entry.field ? ` · ${entry.field}` : ''}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{[entry.institution, entry.year].filter(Boolean).join(' · ') || 'Institution not added'}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : <p className="text-xs text-slate-500">No education added yet.</p>}
          </Section>
        </div>

        <div className="space-y-5 lg:col-span-5">
          <Section title="Job match results" description="Latest results from resume screening">
            {data.matches.length ? (
              <div className="space-y-2.5">
                {data.matches.slice(0, 4).map((match) => (
                  <button key={match.id} type="button" onClick={() => setSelectedMatch(match)} className="flex w-full items-center gap-3 rounded-lg border border-white/[0.06] bg-white/[0.02] p-3 text-left transition hover:border-accent/20 hover:bg-white/[0.035]">
                    <ScoreRing score={match.overallScore} size={48} stroke={4} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-200">{match.job?.title ?? 'Job opening removed'}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">{relativeTime(match.createdAt)} · {matchRecommendation(match.overallScore)}</p>
                    </div>
                  </button>
                ))}
                <p className="pt-1 text-[11px] leading-5 text-slate-600">Scores are a guide. Always review the candidate and resume yourself.</p>
              </div>
            ) : (
              <EmptyState
                className="border-0 bg-transparent py-6"
                icon={Target}
                title="No job match yet"
                description="Screen this candidate's resume against a job to see how they match."
                action={<Link to="/screening"><Button size="sm" variant="secondary" icon={ScanLine}>Screen resumes</Button></Link>}
              />
            )}
          </Section>

          <Section title="Resumes" action={<Link to="/screening" className="text-xs font-medium text-accent-soft hover:text-white">Upload</Link>}>
            {data.resumes.length ? (
              <div className="space-y-2.5">
                {data.resumes.map((resume) => (
                  <div key={resume.id} className="flex items-center gap-2.5 rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-white/[0.07] bg-white/[0.03] text-[9px] font-bold uppercase text-slate-400">{resume.fileType}</div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-xs font-medium text-slate-200">{resume.originalName}</p>
                        {resume.isSample && <SampleTag className="px-1 py-0 text-[8px]" />}
                      </div>
                      <p className="mt-0.5 text-[10px] text-slate-500">{formatFileSize(resume.fileSize)} · {formatDate(resume.createdAt)}</p>
                    </div>
                    <button type="button" onClick={() => setPreviewId(resume.id)} className="rounded p-1 text-slate-500 hover:bg-white/5 hover:text-white" aria-label="Preview resume"><Eye className="h-3.5 w-3.5" /></button>
                    {!resume.isSample && <a href={api.resumes.downloadUrl(resume.id)} className="rounded p-1 text-slate-500 hover:bg-white/5 hover:text-white" aria-label="Download resume"><Download className="h-3.5 w-3.5" /></a>}
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                className="border-0 bg-transparent py-6"
                icon={FileText}
                title="No resume on file"
                description="This profile was added manually. Upload a PDF or DOCX to add a resume."
                action={<Link to="/screening"><Button size="sm" variant="secondary">Upload resume</Button></Link>}
              />
            )}
          </Section>
        </div>
      </div>

      <CandidateFormModal open={editOpen} onClose={() => setEditOpen(false)} candidate={data} onSaved={() => reload()} />
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={deleteCandidate}
        loading={deleting}
        title="Remove this candidate?"
        description={`This permanently removes ${data.name}, their resumes and job match history from the workspace.`}
        confirmLabel="Remove candidate"
      />
      <MatchDetailModal
        open={Boolean(selectedMatch)}
        onClose={() => setSelectedMatch(null)}
        match={selectedMatch}
        candidate={data}
        job={selectedMatch?.job}
      />
      <Modal
        open={Boolean(previewId)}
        onClose={() => setPreviewId(null)}
        title={preview?.originalName ?? 'Resume preview'}
        description={preview ? `${formatFileSize(preview.fileSize)} · added ${formatDate(preview.createdAt)}` : 'Opening resume…'}
        size="lg"
      >
        {previewLoading ? <LoadingState label="Opening resume…" /> : previewError ? <ErrorState message={previewError} /> : preview ? (
          <div>
            {preview.isSample && <div className="mb-3 flex items-center gap-2 rounded-lg border border-amber-400/15 bg-amber-400/[0.04] px-3 py-2 text-[11px] text-amber-200"><SampleTag />This is sample resume text, not a real document.</div>}
            <pre className="max-h-[55vh] overflow-y-auto whitespace-pre-wrap rounded-lg border border-white/[0.06] bg-[#0d121a] p-4 font-mono text-[11px] leading-6 text-slate-400">{preview.resumeText || 'No extracted text is available for this resume.'}</pre>
            {!preview.isSample && <div className="mt-4 flex justify-end"><a href={api.resumes.downloadUrl(preview.id)} className="inline-flex h-9 items-center gap-2 rounded-lg bg-accent px-3.5 text-xs font-medium text-white"><Download className="h-3.5 w-3.5" />Download original</a></div>}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
