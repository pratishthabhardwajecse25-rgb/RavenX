import { useEffect, useState, type FormEvent } from 'react';
import { BriefcaseBusiness, ChevronDown, GraduationCap, Plus, Trash2 } from 'lucide-react';
import type { Candidate, CandidateStage, EducationEntry, ExperienceEntry } from '../../types';
import { api, ApiError } from '../../services/api';
import { Modal } from '../ui/Modal';
import { Button, Field, inputClass, textareaClass } from '../ui/primitives';
import { SkillsInput } from './SkillsInput';
import { useToast } from '../../context/ToastContext';

const STAGES: { value: CandidateStage; label: string }[] = [
  { value: 'new', label: 'New' },
  { value: 'screening', label: 'Screening' },
  { value: 'interview', label: 'Interview' },
  { value: 'offer', label: 'Offer' },
  { value: 'hired', label: 'Hired' },
  { value: 'rejected', label: 'Rejected' },
];

const emptyEducation: EducationEntry = { degree: '', field: '', institution: '', year: '' };
const emptyExperience: ExperienceEntry = { title: '', company: '', start: '', end: '', description: '' };

interface FormState {
  name: string;
  email: string;
  phone: string;
  location: string;
  title: string;
  yearsExperience: string;
  stage: CandidateStage;
  summary: string;
  skills: string[];
  education: EducationEntry[];
  experience: ExperienceEntry[];
}

const blankState: FormState = {
  name: '',
  email: '',
  phone: '',
  location: '',
  title: '',
  yearsExperience: '',
  stage: 'new',
  summary: '',
  skills: [],
  education: [],
  experience: [],
};

export function CandidateFormModal({
  open,
  onClose,
  candidate,
  onSaved,
  defaultStage = 'new',
}: {
  open: boolean;
  onClose: () => void;
  candidate?: Candidate | null;
  onSaved: (candidate: Candidate) => void;
  defaultStage?: CandidateStage;
}) {
  const toast = useToast();
  const [form, setForm] = useState<FormState>(blankState);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setShowHistory(Boolean(candidate && (candidate.education.length > 0 || candidate.experience.length > 0)));
    if (candidate) {
      setForm({
        name: candidate.name,
        email: candidate.email ?? '',
        phone: candidate.phone ?? '',
        location: candidate.location ?? '',
        title: candidate.title ?? '',
        yearsExperience: String(candidate.yearsExperience || ''),
        stage: candidate.stage,
        summary: candidate.summary ?? '',
        skills: [...candidate.skills],
        education: candidate.education.map((entry) => ({ ...entry })),
        experience: candidate.experience.map((entry) => ({ ...entry })),
      });
    } else {
      setForm({ ...blankState, stage: defaultStage, skills: [], education: [], experience: [] });
    }
  }, [open, candidate, defaultStage]);

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const updateEducation = (index: number, key: keyof EducationEntry, value: string) => {
    setForm((current) => ({
      ...current,
      education: current.education.map((entry, entryIndex) => entryIndex === index ? { ...entry, [key]: value } : entry),
    }));
  };

  const updateExperience = (index: number, key: keyof ExperienceEntry, value: string) => {
    setForm((current) => ({
      ...current,
      experience: current.experience.map((entry, entryIndex) => entryIndex === index ? { ...entry, [key]: value } : entry),
    }));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!form.name.trim()) {
      setError('Candidate name is required.');
      return;
    }
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    const education = form.education.filter((entry) => entry.degree.trim());
    const experience = form.experience.filter((entry) => entry.title.trim());
    setSaving(true);
    try {
      const body = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        location: form.location.trim(),
        title: form.title.trim(),
        yearsExperience: Number(form.yearsExperience) || 0,
        stage: form.stage,
        summary: form.summary.trim(),
        skills: form.skills,
        education,
        experience,
      };
      const saved = candidate ? await api.candidates.update(candidate.id, body) : await api.candidates.create(body);
      toast.success(candidate ? `${saved.name}'s profile was updated.` : `${saved.name} was added to your candidates.`);
      onSaved(saved);
      onClose();
    } catch (caught) {
      if (caught instanceof ApiError) {
        const detail = caught.details?.map((item) => item.message).filter(Boolean).join(' ');
        setError(detail || caught.message);
      } else {
        setError('Unable to save the candidate. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={candidate ? 'Edit candidate' : 'Add candidate'}
      description={candidate ? 'Update the details you want to keep on this profile.' : 'Add the basics now. A resume upload can fill in more details later.'}
      size="xl"
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button type="submit" form="candidate-form" loading={saving}>{candidate ? 'Save changes' : 'Add candidate'}</Button>
        </div>
      }
    >
      <form id="candidate-form" onSubmit={submit} className="space-y-6">
        {error && <div className="rounded-lg border border-rose-400/20 bg-rose-400/[0.06] px-3.5 py-3 text-sm leading-5 text-rose-200">{error}</div>}

        <section>
          <h3 className="mb-3 text-sm font-semibold text-white">Basic details</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name *"><input className={inputClass} value={form.name} onChange={(event) => setField('name', event.target.value)} placeholder="e.g. Ananya Sharma" autoFocus /></Field>
            <Field label="Email"><input type="email" className={inputClass} value={form.email} onChange={(event) => setField('email', event.target.value)} placeholder="name@example.com" /></Field>
            <Field label="Phone"><input className={inputClass} value={form.phone} onChange={(event) => setField('phone', event.target.value)} placeholder="+91 XXXXX XXXXX" /></Field>
            <Field label="Location"><input className={inputClass} value={form.location} onChange={(event) => setField('location', event.target.value)} placeholder="Bengaluru, Karnataka" /></Field>
          </div>
        </section>

        <section className="border-t border-white/[0.06] pt-5">
          <h3 className="mb-3 text-sm font-semibold text-white">Professional details</h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Current job title" className="sm:col-span-1"><input className={inputClass} value={form.title} onChange={(event) => setField('title', event.target.value)} placeholder="e.g. Frontend Developer" /></Field>
            <Field label="Total experience (years)"><input type="number" min="0" max="60" step="0.5" className={inputClass} value={form.yearsExperience} onChange={(event) => setField('yearsExperience', event.target.value)} placeholder="e.g. 4" /></Field>
            <Field label="Hiring status"><select className={inputClass} value={form.stage} onChange={(event) => setField('stage', event.target.value as CandidateStage)}>{STAGES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></Field>
          </div>
          <div className="mt-4">
            <SkillsInput label="Skills" value={form.skills} onChange={(skills) => setField('skills', skills)} placeholder="React, SQL, Recruitment…" hint="Use Enter or a comma after each skill." />
          </div>
          <div className="mt-4">
            <Field label="Short note"><textarea className={textareaClass} rows={3} value={form.summary} onChange={(event) => setField('summary', event.target.value)} placeholder="A short summary of their experience and strengths…" /></Field>
          </div>
        </section>

        <div className="border-t border-white/[0.06] pt-5">
          <button type="button" onClick={() => setShowHistory((value) => !value)} className="flex w-full items-center justify-between gap-3 text-left text-sm font-semibold text-white">
            <span>Education and work history <span className="font-normal text-slate-500">(optional)</span></span>
            <ChevronDown className={`h-4 w-4 text-slate-500 transition-transform ${showHistory ? 'rotate-180' : ''}`} />
          </button>
          {showHistory && <div className="mt-4 space-y-5">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="flex items-center gap-1.5 text-xs font-medium text-slate-300"><GraduationCap className="h-3.5 w-3.5" />Education</p>
                <button type="button" onClick={() => setField('education', [...form.education, { ...emptyEducation }])} className="inline-flex items-center gap-1 text-xs font-medium text-accent-soft hover:text-white"><Plus className="h-3 w-3" />Add education</button>
              </div>
              {form.education.length === 0 && <p className="rounded-lg border border-dashed border-white/[0.07] px-3 py-3 text-xs text-slate-500">No education added yet.</p>}
              {form.education.map((entry, index) => (
                <div key={index} className="mb-3 rounded-lg border border-white/[0.06] bg-white/[0.015] p-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input className={inputClass} value={entry.degree} onChange={(event) => updateEducation(index, 'degree', event.target.value)} placeholder="Degree, e.g. B.Tech" />
                    <input className={inputClass} value={entry.field ?? ''} onChange={(event) => updateEducation(index, 'field', event.target.value)} placeholder="Field, e.g. Computer Science" />
                    <input className={inputClass} value={entry.institution ?? ''} onChange={(event) => updateEducation(index, 'institution', event.target.value)} placeholder="College or university" />
                    <div className="flex gap-2">
                      <input className={inputClass} value={entry.year ?? ''} onChange={(event) => updateEducation(index, 'year', event.target.value)} placeholder="Year, e.g. 2022" />
                      <button type="button" onClick={() => setField('education', form.education.filter((_, itemIndex) => itemIndex !== index))} className="shrink-0 rounded-lg border border-white/[0.07] px-3 text-slate-500 transition hover:border-rose-400/20 hover:text-rose-300" aria-label="Remove education"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="flex items-center gap-1.5 text-xs font-medium text-slate-300"><BriefcaseBusiness className="h-3.5 w-3.5" />Work history</p>
                <button type="button" onClick={() => setField('experience', [...form.experience, { ...emptyExperience }])} className="inline-flex items-center gap-1 text-xs font-medium text-accent-soft hover:text-white"><Plus className="h-3 w-3" />Add work experience</button>
              </div>
              {form.experience.length === 0 && <p className="rounded-lg border border-dashed border-white/[0.07] px-3 py-3 text-xs text-slate-500">No work history added yet.</p>}
              {form.experience.map((entry, index) => (
                <div key={index} className="mb-3 rounded-lg border border-white/[0.06] bg-white/[0.015] p-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input className={inputClass} value={entry.title} onChange={(event) => updateExperience(index, 'title', event.target.value)} placeholder="Job title, e.g. Frontend Developer" />
                    <input className={inputClass} value={entry.company ?? ''} onChange={(event) => updateExperience(index, 'company', event.target.value)} placeholder="Company name" />
                    <div className="flex gap-2">
                      <input className={inputClass} value={entry.start ?? ''} onChange={(event) => updateExperience(index, 'start', event.target.value)} placeholder="Start, e.g. Jan 2021" />
                      <input className={inputClass} value={entry.end ?? ''} onChange={(event) => updateExperience(index, 'end', event.target.value)} placeholder="End, e.g. Present" />
                    </div>
                    <div className="flex gap-2">
                      <textarea className={textareaClass} rows={1} value={entry.description ?? ''} onChange={(event) => updateExperience(index, 'description', event.target.value)} placeholder="Main responsibilities" />
                      <button type="button" onClick={() => setField('experience', form.experience.filter((_, itemIndex) => itemIndex !== index))} className="shrink-0 rounded-lg border border-white/[0.07] px-3 text-slate-500 transition hover:border-rose-400/20 hover:text-rose-300" aria-label="Remove work experience"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>}
        </div>
      </form>
    </Modal>
  );
}
