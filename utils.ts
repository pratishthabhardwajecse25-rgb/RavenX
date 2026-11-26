export function cn(...values: (string | false | null | undefined)[]): string {
  return values.filter(Boolean).join(' ');
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function formatShortDate(value: string | null | undefined): string {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit' });
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function relativeTime(value: string | null | undefined): string {
  if (!value) return '—';
  const diff = Date.now() - new Date(value).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatShortDate(value);
}

export function experienceRange(min: number, max: number, short = false): string {
  const unit = short ? 'yrs' : 'years';
  if (!min && !max) return 'Any experience';
  if (!min && max > 0) return `Up to ${max} ${unit}`;
  if (max > 0 && max > min) return `${min}–${max} ${unit}`;
  if (max > 0 && max === min) return `${min} ${unit}`;
  return `${min}+ ${unit}`;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function scoreColor(score: number | null | undefined): string {
  if (score === null || score === undefined) return '#64748b';
  if (score >= 85) return '#34d399';
  if (score >= 70) return '#8b7dff';
  if (score >= 55) return '#fbbf24';
  return '#f87171';
}

export function matchRecommendation(score: number | null | undefined): string {
  if (score === null || score === undefined) return 'No job match recorded yet.';
  if (score >= 85) return 'Strong match — worth moving forward.';
  if (score >= 70) return 'Good match — review the missing skills.';
  if (score >= 55) return 'Partial match — review before proceeding.';
  return 'Low overlap — consider a different role.';
}

export function scoreTone(score: number | null | undefined): 'strong' | 'good' | 'review' | 'low' | 'none' {
  if (score === null || score === undefined) return 'none';
  if (score >= 85) return 'strong';
  if (score >= 70) return 'good';
  if (score >= 55) return 'review';
  return 'low';
}

export const stageMeta: Record<string, { label: string; className: string; dot: string }> = {
  new: { label: 'New', className: 'border-sky-400/20 bg-sky-400/10 text-sky-300', dot: 'bg-sky-400' },
  screening: { label: 'Screening', className: 'border-violet-400/20 bg-violet-400/10 text-violet-300', dot: 'bg-violet-400' },
  interview: { label: 'Interview', className: 'border-cyan-400/20 bg-cyan-400/10 text-cyan-300', dot: 'bg-cyan-400' },
  offer: { label: 'Offer', className: 'border-amber-400/20 bg-amber-400/10 text-amber-300', dot: 'bg-amber-400' },
  hired: { label: 'Hired', className: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300', dot: 'bg-emerald-400' },
  rejected: { label: 'Rejected', className: 'border-rose-400/20 bg-rose-400/10 text-rose-300', dot: 'bg-rose-400' },
};

export const jobStatusMeta: Record<string, { label: string; className: string; dot: string }> = {
  active: { label: 'Active', className: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300', dot: 'bg-emerald-400' },
  draft: { label: 'Draft', className: 'border-slate-400/20 bg-slate-400/10 text-slate-300', dot: 'bg-slate-400' },
  closed: { label: 'Closed', className: 'border-rose-400/20 bg-rose-400/10 text-rose-300', dot: 'bg-rose-400' },
};

export const activityMeta: Record<string, { label: string; color: string }> = {
  resume_processed: { label: 'Resume screened', color: 'text-cyan-300 bg-cyan-400/10 border-cyan-400/20' },
  resume_failed: { label: 'Screening failed', color: 'text-rose-300 bg-rose-400/10 border-rose-400/20' },
  candidate_created: { label: 'Candidate added', color: 'text-violet-300 bg-violet-400/10 border-violet-400/20' },
  candidate_updated: { label: 'Profile updated', color: 'text-sky-300 bg-sky-400/10 border-sky-400/20' },
  candidate_deleted: { label: 'Candidate removed', color: 'text-slate-300 bg-slate-400/10 border-slate-400/20' },
  stage_changed: { label: 'Hiring status updated', color: 'text-emerald-300 bg-emerald-400/10 border-emerald-400/20' },
  job_created: { label: 'Job added', color: 'text-indigo-300 bg-indigo-400/10 border-indigo-400/20' },
  job_updated: { label: 'Job updated', color: 'text-indigo-300 bg-indigo-400/10 border-indigo-400/20' },
  job_deleted: { label: 'Job removed', color: 'text-slate-300 bg-slate-400/10 border-slate-400/20' },
  match_run: { label: 'Job match run', color: 'text-fuchsia-300 bg-fuchsia-400/10 border-fuchsia-400/20' },
  settings_updated: { label: 'Settings updated', color: 'text-slate-300 bg-slate-400/10 border-slate-400/20' },
  ai_suggestion: { label: 'AI suggestion', color: 'text-purple-300 bg-purple-400/10 border-purple-400/20' },
  resume_deleted: { label: 'Resume removed', color: 'text-slate-300 bg-slate-400/10 border-slate-400/20' },
  demo_removed: { label: 'Sample data removed', color: 'text-slate-300 bg-slate-400/10 border-slate-400/20' },
};

export function downloadTextFile(filename: string, content: string, type = 'text/csv;charset=utf-8'): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function toCsv(rows: (string | number | null | undefined)[][]): string {
  const escape = (value: string | number | null | undefined): string => {
    const text = value === null || value === undefined ? '' : String(value);
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return rows.map((row) => row.map(escape).join(',')).join('\r\n');
}

export function downloadCsv(filename: string, rows: (string | number | null | undefined)[][]): void {
  downloadTextFile(filename, `\uFEFF${toCsv(rows)}`);
}

