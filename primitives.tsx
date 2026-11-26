import { type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Loader2, Sparkles } from 'lucide-react';
import { cn, initials, scoreColor, scoreTone } from '../../lib/utils';

export function Card({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('card-surface', className)} {...props}>
      {children}
    </div>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export function buttonStyles(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', className?: string): string {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-soft/60 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-950 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap';
  const variants: Record<ButtonVariant, string> = {
    primary: 'bg-accent text-white hover:bg-[#8a7cff] active:bg-[#6b5df0]',
    secondary: 'border border-white/[0.08] bg-white/[0.035] text-slate-200 hover:border-white/[0.14] hover:bg-white/[0.07] hover:text-white',
    ghost: 'text-slate-400 hover:bg-white/[0.06] hover:text-white',
    danger: 'border border-rose-400/20 bg-rose-400/10 text-rose-300 hover:bg-rose-400/15 hover:text-rose-200',
    outline: 'border border-accent/30 bg-accent/[0.06] text-accent-soft hover:border-accent/50 hover:bg-accent/[0.12] hover:text-white',
  };
  const sizes: Record<ButtonSize, string> = {
    sm: 'h-8 px-3 text-xs',
    md: 'h-9 px-3.5 text-sm',
    lg: 'h-10 px-4 text-sm',
    icon: 'h-9 w-9 p-0',
  };
  return cn(base, variants[variant], sizes[size], className);
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: LucideIcon;
}

export function Button({ variant = 'primary', size = 'md', loading, icon: Icon, children, className, disabled, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={buttonStyles(variant, size, className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : Icon ? <Icon className="h-4 w-4" /> : null}
      {children}
    </button>
  );
}

export function Badge({
  children,
  variant = 'default',
  className,
  dot,
}: {
  children: ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'sample' | 'outline' | 'violet';
  className?: string;
  dot?: boolean;
}) {
  const variants = {
    default: 'border-white/[0.08] bg-white/[0.05] text-slate-300',
    success: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300',
    warning: 'border-amber-400/20 bg-amber-400/10 text-amber-300',
    danger: 'border-rose-400/20 bg-rose-400/10 text-rose-300',
    info: 'border-sky-400/20 bg-sky-400/10 text-sky-300',
    sample: 'border-dashed border-amber-400/35 bg-amber-400/[0.07] text-amber-300',
    outline: 'border-white/[0.12] bg-transparent text-slate-400',
    violet: 'border-violet-400/20 bg-violet-400/10 text-violet-300',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium',
        variants[variant],
        className,
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export function SampleTag({ className }: { className?: string }) {
  return <Badge variant="sample" className={className}>Sample data</Badge>;
}

const AVATAR_GRADIENTS = [
  'from-violet-500/80 to-indigo-500/50',
  'from-cyan-500/80 to-blue-500/50',
  'from-emerald-500/80 to-teal-500/50',
  'from-amber-500/80 to-orange-500/50',
  'from-rose-500/80 to-pink-500/50',
  'from-sky-500/80 to-indigo-500/50',
];

export function Avatar({ name, size = 'md', className }: { name: string; size?: 'sm' | 'md' | 'lg' | 'xl'; className?: string }) {
  const value = [...name].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const gradient = AVATAR_GRADIENTS[value % AVATAR_GRADIENTS.length];
  const sizes = { sm: 'h-8 w-8 text-[10px]', md: 'h-10 w-10 text-xs', lg: 'h-12 w-12 text-sm', xl: 'h-16 w-16 text-lg' };
  return (
    <div
      className={cn(
        'relative flex shrink-0 items-center justify-center rounded-full border border-white/10 bg-gradient-to-br font-display font-semibold tracking-wide text-white',
        gradient,
        sizes[size],
        className,
      )}
      aria-hidden="true"
    >
      {initials(name)}
    </div>
  );
}

export function ScoreRing({ score, size = 64, stroke = 5, className }: { score: number | null | undefined; size?: number; stroke?: number; className?: string }) {
  const value = score ?? 0;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.max(0, Math.min(100, value)) / 100) * circumference;
  return (
    <div className={cn('relative inline-flex shrink-0 items-center justify-center', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={scoreColor(score)}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={cn('font-display font-semibold text-white', size > 70 ? 'text-lg' : 'text-sm')}>
          {score === null || score === undefined ? '—' : Math.round(score)}
        </span>
      </div>
    </div>
  );
}

export function ScoreBadge({ score, className }: { score: number | null | undefined; className?: string }) {
  const tone = scoreTone(score);
  const tones = {
    strong: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300',
    good: 'border-violet-400/20 bg-violet-400/10 text-violet-300',
    review: 'border-amber-400/20 bg-amber-400/10 text-amber-300',
    low: 'border-rose-400/20 bg-rose-400/10 text-rose-300',
    none: 'border-white/10 bg-white/5 text-slate-400',
  };
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-xs font-semibold tabular-nums', tones[tone], className)}>
      {score === null || score === undefined ? '—' : `${Math.round(score)}%`}
    </span>
  );
}

export function ProgressBar({
  value,
  color,
  className,
  height = 'h-1.5',
}: {
  value: number;
  color?: string;
  className?: string;
  height?: string;
}) {
  return (
    <div className={cn('w-full overflow-hidden rounded-full bg-white/[0.06]', height, className)}>
      <div
        className={cn('h-full rounded-full transition-all duration-700 ease-out', !color && 'bg-accent')}
        style={{ width: `${Math.max(0, Math.min(100, value))}%`, ...(color ? { backgroundColor: color } : {}) }}
      />
    </div>
  );
}

export function SkillPill({ children, muted, className }: { children: ReactNode; muted?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-2 py-1 text-[11px] font-medium',
        muted
          ? 'border-white/[0.06] bg-white/[0.03] text-slate-500'
          : 'border-accent/15 bg-accent/[0.07] text-slate-300',
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatCard({
  label,
  value,
  detail,
  icon: Icon,
  accent = 'violet',
  loading,
}: {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
  icon: LucideIcon;
  accent?: 'violet' | 'cyan' | 'emerald' | 'amber';
  loading?: boolean;
}) {
  const accents = {
    violet: { bg: 'from-violet-500/20 to-violet-500/[0.03]', text: 'text-violet-300', ring: 'border-violet-400/15' },
    cyan: { bg: 'from-cyan-500/20 to-cyan-500/[0.03]', text: 'text-cyan-300', ring: 'border-cyan-400/15' },
    emerald: { bg: 'from-emerald-500/20 to-emerald-500/[0.03]', text: 'text-emerald-300', ring: 'border-emerald-400/15' },
    amber: { bg: 'from-amber-500/20 to-amber-500/[0.03]', text: 'text-amber-300', ring: 'border-amber-400/15' },
  };
  const style = accents[accent];
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-400">{label}</p>
          {loading ? (
            <div className="mt-3 h-8 w-20 animate-pulse rounded-lg bg-white/[0.07]" />
          ) : (
            <p className="mt-2 font-display text-[28px] font-semibold leading-none tracking-tight text-white">{value}</p>
          )}
          {detail && <div className="mt-3 text-xs leading-5 text-slate-500">{detail}</div>}
        </div>
        <div className={cn('rounded-xl border bg-gradient-to-br p-2.5', style.bg, style.ring)}>
          <Icon className={cn('h-5 w-5', style.text)} />
        </div>
      </div>
    </Card>
  );
}

export function SectionTitle({
  title,
  description,
  action,
  icon: Icon,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: LucideIcon;
  className?: string;
}) {
  return (
    <div className={cn('flex items-start justify-between gap-4', className)}>
      <div className="flex min-w-0 items-start gap-3">
        {Icon && (
          <div className="mt-0.5 rounded-lg border border-white/[0.07] bg-white/[0.04] p-2">
            <Icon className="h-4 w-4 text-slate-400" />
          </div>
        )}
        <div>
          <h2 className="font-display text-base font-semibold tracking-tight text-white">{title}</h2>
          {description && <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function Divider({ className }: { className?: string }) {
  return <div className={cn('h-px w-full bg-white/[0.06]', className)} />;
}

export function Toggle({ checked, onChange, disabled, label }: { checked: boolean; onChange: (value: boolean) => void; disabled?: boolean; label?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-soft/70 disabled:opacity-50',
        checked ? 'border-accent/50 bg-accent' : 'border-white/10 bg-white/[0.08]',
      )}
    >
      <span
        className={cn(
          'inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200',
          checked ? 'translate-x-[22px]' : 'translate-x-[3px]',
        )}
      />
    </button>
  );
}

export function AIBadge({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border border-violet-400/25 bg-violet-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-violet-300', className)}>
      <Sparkles className="h-3 w-3" />
      Optional AI suggestion
    </span>
  );
}

export function DeterministicBadge({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border border-cyan-400/20 bg-cyan-400/[0.07] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-cyan-300', className)}>
      <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
      Job match
    </span>
  );
}

export const inputClass =
  'h-10 w-full rounded-lg border border-white/[0.08] bg-[#0d121a] px-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-accent/55 focus:ring-2 focus:ring-accent/10 disabled:cursor-not-allowed disabled:opacity-60';

export const textareaClass =
  'w-full rounded-lg border border-white/[0.08] bg-[#0d121a] px-3 py-2.5 text-sm leading-6 text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-accent/55 focus:ring-2 focus:ring-accent/10 disabled:cursor-not-allowed disabled:opacity-60';

export const labelClass = 'mb-1.5 block text-xs font-medium text-slate-300';

export function Field({ label, hint, error, children, htmlFor, className }: { label: string; hint?: string; error?: string; children: ReactNode; htmlFor?: string; className?: string }) {
  return (
    <div className={className}>
      <label className={labelClass} htmlFor={htmlFor}>{label}</label>
      {children}
      {error ? <p className="mt-1.5 text-xs text-rose-300">{error}</p> : hint ? <p className="mt-1.5 text-[11px] leading-4 text-slate-500">{hint}</p> : null}
    </div>
  );
}
