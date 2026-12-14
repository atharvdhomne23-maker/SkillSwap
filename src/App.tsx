import { useCallback, useEffect, useMemo, useState } from 'react';
import { CreditWalletView } from './components/CreditWalletView.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { MarketplaceView } from './components/MarketplaceView.tsx';
import { MentorDeskView } from './components/MentorDeskView.tsx';
import { MySessionsView } from './components/MySessionsView.tsx';
import { SessionBookingView } from './components/SessionBookingView.tsx';
import { WorkspaceShell } from './components/WorkspaceShell.tsx';
import { skillSwapApi } from './services/api.ts';
import type {
  AppModule,
  BookingRecord,
  DemoMember,
  SkillOffer,
  WalletDetails,
  WalletTransaction,
} from './types/skillswap.ts';

const ACTIVE_MEMBER_STORAGE_KEY = 'skillswap_demo_member_id';

export default function App() {
  const [activeModule, setActiveModule] = useState<AppModule>('landing');
  const [members, setMembers] = useState<DemoMember[]>([]);
  const [activeMemberId, setActiveMemberId] = useState<string>(() => {
    try {
      return localStorage.getItem(ACTIVE_MEMBER_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });

  const [offers, setOffers] = useState<SkillOffer[]>([]);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [wallet, setWallet] = useState<WalletDetails | null>(null);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);

  const [loadingGlobal, setLoadingGlobal] = useState(true);
  const [loadingMemberData, setLoadingMemberData] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
  }, []);

  const loadCatalogAndMembers = useCallback(async () => {
    const [membersList, offersList] = await Promise.all([
      skillSwapApi.getMembers(),
      skillSwapApi.getOffers(),
    ]);
    setMembers(membersList);
    setOffers(offersList);

    setActiveMemberId((currentId) => {
      const valid = membersList.some((m) => m.id === currentId);
      const nextId = valid ? currentId : membersList[0]?.id ?? '';
      try {
        if (nextId) localStorage.setItem(ACTIVE_MEMBER_STORAGE_KEY, nextId);
      } catch {
        // Ignore storage restrictions
      }
      return nextId;
    });
  }, []);

  const loadMemberData = useCallback(async (memberId: string) => {
    if (!memberId) return;
    setLoadingMemberData(true);
    try {
      const [walletData, txData, bookingsData] = await Promise.all([
        skillSwapApi.getWallet(memberId),
        skillSwapApi.getTransactions(memberId),
        skillSwapApi.getBookings({ memberId, role: 'all' }),
      ]);
      setWallet(walletData);
      setTransactions(txData);
      setBookings(bookingsData);
    } finally {
      setLoadingMemberData(false);
    }
  }, []);

  const refreshAll = useCallback(async () => {
    try {
      setGlobalError(null);
      await loadCatalogAndMembers();
      if (activeMemberId) {
        await loadMemberData(activeMemberId);
      }
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Unable to connect to SkillSwap API');
    }
  }, [activeMemberId, loadCatalogAndMembers, loadMemberData]);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoadingGlobal(true);
      try {
        await loadCatalogAndMembers();
      } catch (err) {
        if (active) {
          setGlobalError(err instanceof Error ? err.message : 'Failed to load SkillSwap data');
        }
      } finally {
        if (active) setLoadingGlobal(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadCatalogAndMembers]);

  useEffect(() => {
    if (!activeMemberId) return;
    loadMemberData(activeMemberId).catch((err) => {
      showToast('error', err instanceof Error ? err.message : 'Failed to load member data');
    });
  }, [activeMemberId, loadMemberData, showToast]);

  const activeMember = useMemo(
    () => members.find((m) => m.id === activeMemberId) ?? members[0] ?? null,
    [members, activeMemberId],
  );

  function handleSelectMember(memberId: string) {
    setActiveMemberId(memberId);
    try {
      localStorage.setItem(ACTIVE_MEMBER_STORAGE_KEY, memberId);
    } catch {
      // Ignore storage errors
    }
    setToast(null);
  }

  function handleNavigate(module: AppModule, offerId?: string) {
    if (offerId) {
      setSelectedOfferId(offerId);
    }
    setActiveModule(module);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (loadingGlobal && members.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="rounded-xl border border-slate-200 bg-white px-8 py-6 text-center">
          <p className="font-display text-lg font-bold text-slate-950">SkillSwap</p>
          <p className="mt-1 text-sm text-slate-500">Loading student marketplace & ledger...</p>
        </div>
      </div>
    );
  }

  if (globalError && members.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md rounded-xl border border-red-200 bg-white p-6 text-center">
          <h1 className="font-display text-lg font-bold text-slate-950">
            Unable to Load SkillSwap
          </h1>
          <p className="mt-2 text-sm text-red-700">{globalError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  if (activeModule === 'landing' || !activeMember) {
    return (
      <LandingPage
        members={members}
        activeMember={activeMember}
        featuredOffers={offers}
        onSelectMember={handleSelectMember}
        onNavigate={handleNavigate}
      />
    );
  }

  return (
    <WorkspaceShell
      activeModule={activeModule}
      members={members}
      activeMember={activeMember}
      wallet={wallet}
      toast={toast}
      onDismissToast={() => setToast(null)}
      onSelectMember={handleSelectMember}
      onNavigate={(mod) => handleNavigate(mod)}
    >
      {activeModule === 'dashboard' && (
        <DashboardView
          activeMember={activeMember}
          wallet={wallet}
          bookings={bookings}
          offers={offers}
          transactions={transactions}
          onNavigate={handleNavigate}
        />
      )}

      {activeModule === 'marketplace' && (
        <MarketplaceView
          offers={offers}
          activeMember={activeMember}
          loading={loadingGlobal}
          onBookOffer={(offerId) => handleNavigate('booking', offerId)}
        />
      )}

      {activeModule === 'wallet' && (
        <CreditWalletView
          activeMember={activeMember}
          wallet={wallet}
          transactions={transactions}
          loading={loadingMemberData}
        />
      )}

      {activeModule === 'booking' && (
        <SessionBookingView
          offers={offers}
          activeMember={activeMember}
          wallet={wallet}
          bookings={bookings}
          selectedOfferId={selectedOfferId}
          onSelectOfferId={setSelectedOfferId}
          onBookingComplete={refreshAll}
          onNavigate={(mod) => handleNavigate(mod)}
        />
      )}

      {activeModule === 'sessions' && (
        <MySessionsView
          activeMember={activeMember}
          bookings={bookings}
          loading={loadingMemberData}
          onRefresh={refreshAll}
          onNotify={showToast}
        />
      )}

      {activeModule === 'mentor' && (
        <MentorDeskView
          activeMember={activeMember}
          offers={offers}
          bookings={bookings}
          onRefresh={refreshAll}
          onNotify={showToast}
        />
      )}
    </WorkspaceShell>
  );
}
