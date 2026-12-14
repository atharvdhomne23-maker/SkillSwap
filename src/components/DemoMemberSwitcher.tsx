import { ChevronDown, ShieldAlert, Check } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { DemoMember } from '../types/skillswap.ts';
import { MemberAvatar } from './MemberAvatar.tsx';

interface DemoMemberSwitcherProps {
  members: DemoMember[];
  activeMember: DemoMember | null;
  onSelectMember: (memberId: string) => void;
  compact?: boolean;
}

export function DemoMemberSwitcher({
  members,
  activeMember,
  onSelectMember,
  compact = false,
}: DemoMemberSwitcherProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  if (!activeMember) return null;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-left transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
          compact ? 'min-w-[200px]' : 'min-w-[240px]'
        }`}
        aria-expanded={open}
        aria-label="Switch Demo Member"
      >
        <MemberAvatar name={activeMember.displayName} avatarUrl={activeMember.avatarUrl} size="sm" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-sm font-semibold text-slate-900">
              {activeMember.displayName}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 tabular-nums">
            <span className="font-mono">{activeMember.rollNumber}</span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-indigo-600">{activeMember.availableCredits} cr</span>
          </div>
        </div>
        <ChevronDown
          className={`h-4 w-4 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
          <div className="px-2.5 py-2 border-b border-slate-100">
            <p className="text-xs font-semibold text-slate-900">Demo Member Switcher</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
              Public demo environment — switches between predefined student profiles without login.
            </p>
          </div>
          <div className="mt-1.5 space-y-1 max-h-80 overflow-y-auto">
            {members.map((member) => {
              const isSelected = member.id === activeMember.id;
              return (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => {
                    onSelectMember(member.id);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors ${
                    isSelected ? 'bg-indigo-50/90 text-indigo-950' : 'hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  <MemberAvatar name={member.displayName} avatarUrl={member.avatarUrl} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium">{member.displayName}</span>
                      <span className="font-mono text-xs font-semibold text-indigo-600 tabular-nums shrink-0">
                        {member.availableCredits} cr
                      </span>
                    </div>
                    <div className="truncate text-xs text-slate-500">
                      <span className="font-mono">{member.rollNumber}</span> · {member.major}
                    </div>
                  </div>
                  {isSelected && <Check className="h-4 w-4 text-indigo-600 shrink-0" />}
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex items-start gap-2 rounded-lg bg-slate-50 px-2.5 py-2 text-[11px] text-slate-600 border border-slate-200/70">
            <ShieldAlert className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
            <span>
              Demo switcher selects predefined accounts for showcase purposes; it does not verify real-world identity.
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
