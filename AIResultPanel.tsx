import { Sparkles, X } from 'lucide-react';
import type { AiSuggestion } from '../types';
import { AIBadge } from './ui/primitives';
import { formatDateTime } from '../lib/utils';

export function AIResultPanel({ result, onDismiss }: { result: AiSuggestion; onDismiss?: () => void }) {
  return (
    <div className="ai-panel relative rounded-2xl border p-5">
      {onDismiss && (
        <button type="button" onClick={onDismiss} className="absolute right-3 top-3 rounded-lg p-1.5 text-slate-500 transition hover:bg-white/5 hover:text-white" aria-label="Dismiss AI result">
          <X className="h-3.5 w-3.5" />
        </button>
      )}
      <div className="flex flex-wrap items-center gap-2.5 pr-8">
        <div className="rounded-lg border border-violet-400/20 bg-violet-400/10 p-1.5">
          <Sparkles className="h-3.5 w-3.5 text-violet-300" />
        </div>
        <AIBadge />
        <span className="text-[10px] text-slate-600">{result.model} · {formatDateTime(result.generatedAt)}</span>
      </div>
      <div className="mt-4 whitespace-pre-wrap text-[13px] leading-6 text-slate-300">{result.suggestion}</div>
      <div className="mt-4 rounded-xl border border-white/[0.06] bg-black/10 px-3.5 py-2.5 text-[10px] leading-4 text-slate-600">
        {result.disclaimer}
      </div>
    </div>
  );
}
