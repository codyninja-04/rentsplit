'use client';

import { useSettlement } from '@/hooks/useSettlement';
import { TransferCard } from '@/components/settlement/TransferCard';
import type { HouseholdMember, MonthlySettlement } from '@/lib/types';
import { formatMoney, monthLabel } from '@/lib/format';
import { useState } from 'react';

interface Props {
  currency: string;
  month: string;
  isAdmin: boolean;
  members: HouseholdMember[];
  initial: MonthlySettlement | null;
}

export function SettlementSummary({ currency, month, isAdmin, members, initial }: Props) {
  const { settlement, calculating, error, generate, confirmTransfer } = useSettlement(initial);
  const [showMath, setShowMath] = useState(false);
  const memberById = (id: string) => members.find((m) => m.id === id);

  // No settlement yet: admins can generate, everyone else waits.
  if (!settlement) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center">
        <p className="text-sm text-slate-600">
          No settlement has been generated for {monthLabel(month)} yet.
        </p>
        {isAdmin ? (
          <button
            onClick={() => generate(month)}
            disabled={calculating}
            className="mt-4 rounded-full bg-slate-900 px-6 py-3 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-60"
          >
            {calculating ? 'Working it out...' : 'Generate settlement'}
          </button>
        ) : (
          <p className="mt-2 text-xs text-slate-400">Your admin needs to generate it.</p>
        )}
        {error && <p className="mt-3 text-sm text-rose-600">{error}</p>}
      </div>
    );
  }

  const transfers = settlement.transfer_list;
  const allSettled = settlement.status === 'settled';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">
          {transfers.length === 0
            ? 'Everyone is square, nothing to transfer.'
            : `${transfers.length} transfer${transfers.length === 1 ? '' : 's'} to settle everything`}
        </p>
        {allSettled && (
          <span className="rounded-full bg-paid/10 px-3 py-1 text-xs font-medium text-paid">
            Settled
          </span>
        )}
      </div>

      <ul className="space-y-3">
        {transfers.map((t) => {
          const from = memberById(t.from);
          const to = memberById(t.to);
          if (!from || !to) return null;
          return (
            <TransferCard
              key={`${t.from}:${t.to}`}
              transfer={t}
              fromMember={from}
              toMember={to}
              currency={currency}
              month={month}
              confirmed={Boolean(settlement.payments_confirmed[`${t.from}:${t.to}`])}
              onConfirm={() => confirmTransfer(t.from, t.to)}
            />
          );
        })}
      </ul>

      {isAdmin && !allSettled && (
        <button
          onClick={() => generate(month)}
          disabled={calculating}
          className="w-full rounded-full border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:border-slate-900 disabled:opacity-60"
        >
          {calculating ? 'Recalculating...' : 'Recalculate from latest expenses'}
        </button>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white">
        <button
          onClick={() => setShowMath((s) => !s)}
          className="flex w-full items-center justify-between px-4 py-3 text-sm font-medium"
        >
          How was this calculated?
          <span className="text-slate-400">{showMath ? '−' : '+'}</span>
        </button>
        {showMath && (
          <div className="space-y-2 border-t border-slate-100 px-4 py-3 text-sm">
            <Row label="Total rent" value={formatMoney(settlement.total_rent, currency)} />
            <Row label="Total utilities" value={formatMoney(settlement.total_utilities, currency)} />
            <Row label="Total shared expenses" value={formatMoney(settlement.total_shared_expenses, currency)} />
            <div className="border-t border-slate-100 pt-2">
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
                Net per person
              </p>
              {members.map((m) => {
                const net = settlement.member_balances[m.id]?.net ?? 0;
                return (
                  <div key={m.id} className="flex justify-between tabular">
                    <span>{m.display_name}</span>
                    <span className={net < 0 ? 'text-overdue' : 'text-paid'}>
                      {net < 0 ? '-' : '+'}
                      {formatMoney(Math.abs(net), currency)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-slate-600 tabular">
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
