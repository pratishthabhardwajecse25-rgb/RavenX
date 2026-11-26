import { Link } from 'react-router-dom';
import { ArrowUpRight, Clock } from 'lucide-react';
import type { ActivityItem } from '../types';
import { activityMeta, relativeTime } from '../lib/utils';
import { Badge } from './ui/primitives';

export function ActivityFeed({ items, limit = 6, linked = false }: { items: ActivityItem[]; limit?: number; linked?: boolean }) {
  if (!items.length) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center">
        <Clock className="h-5 w-5 text-slate-600" />
        <p className="mt-3 text-xs text-slate-500">Activity will appear as your team works.</p>
      </div>
    );
  }
  return (
    <div className="space-y-1">
      {items.slice(0, limit).map((item) => {
        const meta = activityMeta[item.type] ?? { label: 'Activity', color: 'text-slate-300 bg-white/5 border-white/10' };
        const content = (
          <div className="group flex gap-3 rounded-xl px-2.5 py-2.5 transition hover:bg-white/[0.035]">
            <div className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-[9px] font-semibold ${meta.color}`}>
              {meta.label.slice(0, 1)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] leading-5 text-slate-300">{item.message}</p>
              <div className="mt-1 flex items-center gap-2">
                <span className="text-[9px] text-slate-600">{relativeTime(item.created_at)}</span>
                {Boolean(item.is_sample) && <Badge variant="sample" className="px-1.5 py-0 text-[8px]">Sample</Badge>}
              </div>
            </div>
            {linked && (item.candidate_id || item.job_id) && <ArrowUpRight className="mt-1 h-3 w-3 shrink-0 text-slate-700 transition group-hover:text-slate-400" />}
          </div>
        );
        if (linked && item.candidate_id) return <Link key={item.id} to={`/candidates/${item.candidate_id}`}>{content}</Link>;
        if (linked && item.job_id) return <Link key={item.id} to={`/jobs/${item.job_id}`}>{content}</Link>;
        return <div key={item.id}>{content}</div>;
      })}
    </div>
  );
}
