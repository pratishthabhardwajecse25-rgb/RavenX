import { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  BriefcaseBusiness,
  LayoutDashboard,
  Menu,
  ScanLine,
  Settings2,
  UsersRound,
  BarChart3,
  X,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { LoadingState } from './ui/states';

const navigation = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard },
  { label: 'Candidates', to: '/candidates', icon: UsersRound },
  { label: 'Jobs', to: '/jobs', icon: BriefcaseBusiness },
  { label: 'Resume Screening', to: '/screening', icon: ScanLine },
  { label: 'Reports', to: '/reports', icon: BarChart3 },
  { label: 'Settings', to: '/settings', icon: Settings2 },
];

const routeTitles: Record<string, string> = {
  '/': 'Dashboard',
  '/candidates': 'Candidates',
  '/jobs': 'Jobs',
  '/screening': 'Resume Screening',
  '/reports': 'Reports',
  '/settings': 'Settings',
};

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="TalentIQ home">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent font-display text-base font-bold text-white">T</span>
      <span className="min-w-0">
        <span className="block font-display text-[16px] font-semibold tracking-[-0.02em] text-white">TalentIQ</span>
        {!compact && <span className="block text-[11px] text-slate-500">Hiring workspace</span>}
      </span>
    </Link>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-7 pt-6">
        <Logo />
      </div>
      <nav className="flex-1 space-y-0.5 px-3" aria-label="Main navigation">
        {navigation.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            onClick={onNavigate}
            className={({ isActive }) => cn('nav-item', isActive && 'nav-item-active')}
          >
            <item.icon className="h-[17px] w-[17px]" strokeWidth={1.8} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="px-5 py-5">
        <p className="text-[11px] leading-5 text-slate-600">Hiring made simpler.<br />Your data stays on this computer.</p>
      </div>
    </div>
  );
}

function MobileSidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <button type="button" aria-label="Close navigation" className="absolute inset-0 bg-black/65" onClick={onClose} />
      <aside className="relative h-full w-[264px] border-r border-white/[0.07] bg-[#0c1118] shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-4 rounded-lg p-2 text-slate-500 hover:bg-white/5 hover:text-white"
          aria-label="Close menu"
        >
          <X className="h-4 w-4" />
        </button>
        <SidebarContent onNavigate={onClose} />
      </aside>
    </div>
  );
}

export function Layout() {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const title = routeTitles[location.pathname]
    ?? (location.pathname.startsWith('/candidates/') ? 'Candidate profile'
      : location.pathname.startsWith('/jobs/') ? 'Job details'
        : 'Not found');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [location.pathname]);

  useEffect(() => {
    document.title = `${title} · TalentIQ`;
  }, [title]);

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[236px] border-r border-white/[0.06] bg-[#0c1118] lg:block">
        <SidebarContent />
      </aside>

      <MobileSidebar open={mobileOpen} onClose={() => setMobileOpen(false)} />

      <div className="lg:pl-[236px]">
        <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#0a0e14]/95 backdrop-blur lg:hidden">
          <div className="flex h-14 items-center justify-between gap-3 px-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-white"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </button>
              <Logo compact />
            </div>
            <Link
              to="/screening"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.04] px-3 text-xs font-medium text-slate-200"
            >
              <ScanLine className="h-3.5 w-3.5" />
              Screen resumes
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 py-7 sm:px-6 sm:py-9 lg:px-10 lg:py-10">
          <Suspense fallback={<div className="py-16"><LoadingState label="Loading…" /></div>}>
            <Outlet />
          </Suspense>
          <footer className="mt-14 border-t border-white/[0.05] py-5 text-[11px] text-slate-600">
            TalentIQ · Simple hiring workspace
          </footer>
        </main>
      </div>
    </div>
  );
}
