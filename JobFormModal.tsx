import { useEffect, useState, type FormEvent } from 'react';
import type { Job, JobStatus } from '../../types';
import { api, ApiError } from '../../services/api';
import { Modal } from '../ui/Modal';
import { Button, Field, inputClass, textareaClass } from '../ui/primitives';
import { SkillsInput } from './SkillsInput';
import { useToast } from '../../context/ToastContext';

interface FormState {
  title: string;
  department: string;
  location: string;
  description: string;
  requiredSkills: string[];
  preferredSkills: string[];
  minExperience: string;
  maxExperience: string;
  educationRequirement: string;
  status: JobStatus;
}

const blank: FormState = {
  title: '',
  department: '',
  location: '',
  description: '',
  requiredSkills: [],
  preferredSkills: [],
  minExperience: '',
  maxExperience: '',
  educationRequirement: '',
  status: 'active',
};

export function JobFormModal({
  open,
  onClose,
  job,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  job?: Job | null;
  onSaved: (job: Job) => void;
}) {
  const toast = useToast();
  const [form, setForm] = useState<FormState>(blank);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (job) {
      setForm({
        title: job.title,
        department: job.department,
        location: job.location,
        description: job.description,
        requiredSkills: [...job.requiredSkills],
        preferredSkills: [...job.preferredSkills],
        minExperience: String(job.minExperience || ''),
        maxExperience: String(job.maxExperience || ''),
        educationRequirement: job.educationRequirement,
        status: job.status,
      });
    } else {
      setForm({ ...blank, requiredSkills: [], preferredSkills: [] });
    }
  }, [open, job]);

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!form.title.trim()) return setError('Job title is required.');
    if (form.description.trim().length < 30) return setError('Add a job description of at least 30 characters.');
    if (form.requiredSkills.length === 0) return setError('Add at least one required skill.');
    const minExperience = Number(form.minExperience) || 0;
    const maxExperience = Number(form.maxExperience) || 0;
    if (maxExperience > 0 && maxExperience < minExperience) {
      return setError('Maximum experience cannot be less than minimum experience.');
    }
    setSaving(true);
    try {
      const body = {
        title: form.title.trim(),
        department: form.department.trim(),
        location: form.location.trim(),
        description: form.description.trim(),
        requiredSkills: form.requiredSkills,
        preferredSkills: form.preferredSkills,
        minExperience,
        maxExperience,
        educationRequirement: form.educationRequirement.trim(),
        status: form.status,
      };
      const saved = job ? await api.jobs.update(job.id, body) : await api.jobs.create(body);
      toast.success(job ? `${saved.title} was updated.` : `${saved.title} was added.`);
      onSaved(saved);
      onClose();
    } catch (caught) {
      if (caught instanceof ApiError) {
        setError(caught.details?.map((item) => item.message).join(' ') || caught.message);
      } else {
        setError('Unable to save this job. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={job ? 'Edit job opening' : 'Add job opening'}
      description="Add the role details and skills you need. You can screen resumes against this job after saving."
      size="xl"
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button type="submit" form="job-form" loading={saving}>{job ? 'Save changes' : 'Add job'}</Button>
        </div>
      }
    >
      <form id="job-form" onSubmit={submit} className="space-y-5">
        {error && <div className="rounded-lg border border-rose-400/20 bg-rose-400/[0.06] px-3.5 py-3 text-sm leading-5 text-rose-200">{error}</div>}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Job title *"><input className={inputClass} value={form.title} onChange={(event) => setField('title', event.target.value)} placeholder="e.g. Frontend Developer" autoFocus /></Field>
          <Field label="Department"><input className={inputClass} value={form.department} onChange={(event) => setField('department', event.target.value)} placeholder="e.g. Engineering" /></Field>
          <Field label="Location"><input className={inputClass} value={form.location} onChange={(event) => setField('location', event.target.value)} placeholder="e.g. Bengaluru, Karnataka" /></Field>
          <Field label="Education requirement"><input className={inputClass} value={form.educationRequirement} onChange={(event) => setField('educationRequirement', event.target.value)} placeholder="e.g. B.Tech / BCA / MCA" /></Field>
          <Field label="Minimum experience (years)"><input type="number" min="0" max="50" step="0.5" className={inputClass} value={form.minExperience} onChange={(event) => setField('minExperience', event.target.value)} placeholder="e.g. 3" /></Field>
          <Field label="Maximum experience (years)" hint="Leave blank if there is no upper limit."><input type="number" min="0" max="50" step="0.5" className={inputClass} value={form.maxExperience} onChange={(event) => setField('maxExperience', event.target.value)} placeholder="e.g. 6" /></Field>
        </div>

        <Field label="Job description *" hint="Describe the role and the kind of person you need.">
          <textarea className={textareaClass} rows={5} value={form.description} onChange={(event) => setField('description', event.target.value)} placeholder="What will this person do? What skills and experience matter most?" />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <SkillsInput label="Required skills *" value={form.requiredSkills} onChange={(skills) => setField('requiredSkills', skills)} hint="Must-have skills for this role." />
          <SkillsInput label="Preferred skills" value={form.preferredSkills} onChange={(skills) => setField('preferredSkills', skills)} hint="Good to have, but not essential." />
        </div>

        <Field label="Job status">
          <select className={`${inputClass} sm:max-w-[220px]`} value={form.status} onChange={(event) => setField('status', event.target.value as JobStatus)}>
            <option value="active">Active — accepting candidates</option>
            <option value="draft">Draft — not open yet</option>
            <option value="closed">Closed — no longer hiring</option>
          </select>
        </Field>
      </form>
    </Modal>
  );
}
