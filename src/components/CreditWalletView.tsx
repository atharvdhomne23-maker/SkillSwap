import { CheckCircle2, Coins, ShieldCheck, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { DemoMember, TransactionType, WalletDetails, WalletTransaction } from '../types/skillswap.ts';

interface CreditWalletViewProps {
  activeMember: DemoMember;
  wallet: WalletDetails | null;
  transactions: WalletTransaction[];
  loading: boolean;
}

const TX_FILTERS: Array<'ALL' | TransactionType> = ['ALL', 'BOOKING', 'EARNING', 'REFUND', 'INITIAL'];

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function CreditWalletView({
  activeMember,
  wallet,
  transactions,
  loading,
}: CreditWalletViewProps) {
  const [filter, setFilter] = useState<'ALL' | TransactionType>('ALL');

  const filteredTx = useMemo(() => {
    if (filter === 'ALL') return transactions;
    return transactions.filter((t) => t.txType === filter);
  }, [transactions, filter]);

  const reconciled = wallet?.reconciliation.isReconciled ?? true;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950">
            Credit Wallet & Ledger
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Audited time-credit accounting for {activeMember.displayName} ({activeMember.rollNumber}).
          </p>
        </div>

        {wallet && (
          <div
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium ${
              reconciled
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-amber-200 bg-amber-50 text-amber-800'
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              {reconciled
                ? `Ledger Reconciled (${wallet.reconciliation.txCount} entries)`
                : 'Reconciliation mismatch detected'}
            </span>
          </div>
        )}
      </div>

      {/* Wallet Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Available Balance</span>
            <Wallet className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-slate-950 tabular-nums">
            {wallet?.availableCredits ?? activeMember.availableCredits}
          </p>
          <p className="mt-1 text-xs text-slate-500">Spendable credits</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Pending / Escrow</span>
            <ShieldCheck className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-amber-700 tabular-nums">
            {wallet?.escrowCredits ?? activeMember.escrowCredits}
          </p>
          <p className="mt-1 text-xs text-slate-500">Reserved for booked sessions</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Earned</span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-emerald-700 tabular-nums">
            +{wallet?.totalEarned ?? activeMember.totalEarned}
          </p>
          <p className="mt-1 text-xs text-slate-500">From mentoring & retention</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Settled Spend</span>
            <TrendingDown className="h-4 w-4 text-slate-500" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums">
            {wallet?.totalSpent ?? activeMember.totalSpent}
          </p>
          <p className="mt-1 text-xs text-slate-500">Completed or late-cancelled</p>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <Coins className="h-4 w-4 text-indigo-600" />
            <h2 className="font-display text-base font-bold text-slate-950">
              Transaction Ledger
            </h2>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto">
            {TX_FILTERS.map((txType) => (
              <button
                key={txType}
                type="button"
                onClick={() => setFilter(txType)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  filter === txType
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {txType === 'ALL' ? 'All Entries' : txType}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading ledger entries...</div>
        ) : filteredTx.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No transactions match this filter yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="px-5 py-3">Date & Time</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Related Booking</th>
                  <th className="px-5 py-3">Details</th>
                  <th className="px-5 py-3 text-right">Credit Change</th>
                  <th className="px-5 py-3 text-right">Balance After</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredTx.map((tx) => {
                  const isPositive = tx.amount > 0;
                  return (
                    <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-3.5 text-xs text-slate-600 whitespace-nowrap tabular-nums">
                        {formatDateTime(tx.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span
                          className={`font-mono text-xs font-semibold ${
                            tx.txType === 'EARNING'
                              ? 'text-emerald-700'
                              : tx.txType === 'REFUND'
                                ? 'text-indigo-700'
                                : tx.txType === 'BOOKING'
                                  ? 'text-amber-700'
                                  : 'text-slate-600'
                          }`}
                        >
                          {tx.txType}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        {tx.bookingCode ? (
                          <div>
                            <span className="font-mono text-xs font-semibold text-slate-900">
                              {tx.bookingCode}
                            </span>
                            {tx.offerTitle && (
                              <p className="text-xs text-slate-500 truncate max-w-[200px]">
                                {tx.offerTitle}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-700 max-w-sm">
                        {tx.description}
                      </td>
                      <td
                        className={`px-5 py-3.5 text-right font-mono text-sm font-semibold tabular-nums whitespace-nowrap ${
                          isPositive ? 'text-emerald-700' : 'text-slate-900'
                        }`}
                      >
                        {isPositive ? `+${tx.amount}` : tx.amount} cr
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-sm text-slate-700 tabular-nums whitespace-nowrap">
                        {tx.balanceAfter} cr
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
