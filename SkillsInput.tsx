import { useState, type KeyboardEvent } from 'react';
import { Plus, X } from 'lucide-react';
import { inputClass, labelClass } from '../ui/primitives';

export function SkillsInput({
  label = 'Skills',
  hint,
  value,
  onChange,
  placeholder = 'Type a skill and press Enter',
  required,
}: {
  label?: string;
  hint?: string;
  value: string[];
  onChange: (skills: string[]) => void;
  placeholder?: string;
  required?: boolean;
}) {
  const [draft, setDraft] = useState('');

  const addSkill = (raw: string) => {
    const candidates = raw.split(',').map((item) => item.trim()).filter(Boolean);
    if (!candidates.length) return;
    const next = [...value];
    for (const candidate of candidates) {
      if (candidate.length > 60) continue;
      if (!next.some((skill) => skill.toLowerCase() === candidate.toLowerCase())) next.push(candidate);
    }
    onChange(next);
    setDraft('');
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      addSkill(draft);
    }
    if (event.key === 'Backspace' && !draft && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  };

  return (
    <div>
      <label className={labelClass} htmlFor={`skills-${label.replace(/\s/g, '-')}`}>{label}{required && <span className="ml-1 text-rose-300">*</span>}</label>
      <div className="flex min-h-[44px] flex-wrap items-center gap-1.5 rounded-xl border border-white/[0.09] bg-white/[0.035] px-2.5 py-2 transition focus-within:border-accent/50 focus-within:bg-white/[0.05] focus-within:ring-2 focus-within:ring-accent/10">
        {value.map((skill) => (
          <span key={skill} className="inline-flex items-center gap-1 rounded-lg border border-accent/20 bg-accent/[0.1] px-2 py-1 text-[11px] font-medium text-slate-200">
            {skill}
            <button
              type="button"
              onClick={() => onChange(value.filter((item) => item !== skill))}
              className="text-slate-500 transition hover:text-white"
              aria-label={`Remove ${skill}`}
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        <input
          id={`skills-${label.replace(/\s/g, '-')}`}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={() => addSkill(draft)}
          placeholder={value.length ? 'Add another…' : placeholder}
          className="min-w-[140px] flex-1 bg-transparent px-1 py-0.5 text-sm text-slate-100 outline-none placeholder:text-slate-600"
        />
        <button
          type="button"
          onClick={() => addSkill(draft)}
          className="rounded-md p-1 text-slate-500 transition hover:bg-white/5 hover:text-white"
          aria-label="Add skill"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
      <p className="mt-1.5 text-[11px] leading-4 text-slate-600">{hint ?? 'Use Enter or commas to add multiple skills.'}</p>
    </div>
  );
}
