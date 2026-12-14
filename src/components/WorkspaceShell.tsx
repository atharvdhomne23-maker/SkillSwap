import {
  Calendar,
  CalendarCheck,
  Compass,
  GraduationCap,
  Home,
  LayoutDashboard,
  Menu,
  Wallet,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { AppModule, DemoMember, WalletDetails } from '../types/skillswap.ts';
import { DemoMemberSwitcher } from './DemoMemberSwitcher.tsx';
import { MemberAvatar } from './MemberAvatar.tsx';

interface WorkspaceShellProps {
  activeModule: AppModule;
  members: DemoMember[];
  activeMember: DemoMember;
  wallet: WalletDetails | null;
  toast: { type: 'success' | 'error'; text: string } | null;
  onDismissToast: () => void;
  onSelectMember: (memberId: string) => void;
  onNavigate: (module: AppModule) => void;
  children: ReactNode;
}

const NAV_ITEMS: Array<{ id: AppModule; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'marketplace', label: 'Marketplace', icon: Compass },
  { id: 'wallet', label: 'Credit Wallet', icon: Wallet },
  { id: 'booking', label: 'Session Booking', icon: Calendar },
  { id: 'sessions', label: 'My Sessions', icon: CalendarCheck },
  { id: 'mentor', label: 'Mentor Desk', icon: GraduationCap },
];

export function WorkspaceShell({
  activeModule,
  members,
  activeMember,
  wallet,
  toast,
  onDismissToast,
  onSelectMember,
  onNavigate,
  children,
}: WorkspaceShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentLabel = NAV_ITEMS.find((i) => i.id === activeModule)?.label ?? 'Dashboard';

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="flex items-center justify-between px-2 py-2">
          <button
            type="button"
            onClick={() => {
              onNavigate('landing');
              setMobileMenuOpen(false);
            }}
            className="font-display text-xl font-bold tracking-tight text-slate-950 hover:text-indigo-700 transition-colors whitespace-nowrap"
          >
            SkillSwap
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="mt-6 space-y-1" aria-label="Workspace modules">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-indigo-300' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}

          <div className="pt-3 mt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => {
                onNavigate('landing');
                setMobileMenuOpen(false);
              }}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-950 transition-colors whitespace-nowrap"
            >
              <Home className="h-4 w-4 text-slate-400 shrink-0" />
              <span>Landing Overview</span>
            </button>
          </div>
        </nav>
      </div>

      {/* CampusHub-style Bottom Member Summary Card */}
      <div className="rounded-xl bg-slate-900 p-4 text-white">
        <div className="flex items-center gap-2.5">
          <MemberAvatar name={activeMember.displayName} avatarUrl={activeMember.avatarUrl} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{activeMember.displayName}</p>
            <p className="truncate font-mono text-[11px] text-slate-400">
              {activeMember.rollNumber}
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-800 pt-3 tabular-nums">
          <div>
            <p className="text-[11px] text-slate-400">Available</p>
            <p className="font-display text-base font-bold text-white">
              {wallet?.availableCredits ?? activeMember.availableCredits} cr
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-400">In Escrow</p>
            <p className="font-display text-base font-bold text-amber-300">
              {wallet?.escrowCredits ?? activeMember.escrowCredits} cr
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            onNavigate('wallet');
            setMobileMenuOpen(false);
          }}
          className="mt-3 w-full rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20"
        >
          View Credit Ledger
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200 bg-white sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white h-full border-r border-slate-200">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
                aria-label="Open navigation"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <p className="text-xs text-slate-500 truncate">
                  SkillSwap <span aria-hidden="true">/</span>{' '}
                  <span className="font-semibold text-slate-900">{currentLabel}</span>
                </p>
              </div>
            </div>

            <DemoMemberSwitcher
              members={members}
              activeMember={activeMember}
              onSelectMember={onSelectMember}
              compact
            />
          </div>
        </header>

        {toast && (
          <div className="mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6">
            <div
              role="status"
              className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm font-medium ${
                toast.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-red-200 bg-red-50 text-red-900'
              }`}
            >
              <span>{toast.text}</span>
              <button
                type="button"
                onClick={onDismissToast}
                className="text-xs font-semibold opacity-75 hover:opacity-100"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
