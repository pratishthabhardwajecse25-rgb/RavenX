import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { EmptyState } from '../components/ui/states';

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center animate-fade-up">
      <EmptyState
        icon={Compass}
        title="This page does not exist"
        description="The link may be out of date. Return to your workspace to continue reviewing candidates and roles."
        action={<Link to="/" className="inline-flex h-9 items-center gap-2 rounded-xl bg-gradient-to-r from-accent to-[#5d8cff] px-4 text-xs font-medium text-white"><ArrowLeft className="h-3.5 w-3.5" />Back to dashboard</Link>}
        className="max-w-lg border-white/[0.07] bg-white/[0.02] py-16"
      />
    </div>
  );
}
