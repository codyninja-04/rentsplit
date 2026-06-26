'use client';

import type { HouseholdMember, SplitMethod } from '@/lib/types';
import { MemberRentRow } from '@/components/household/MemberRentRow';
import { formatMoney } from '@/lib/format';

interface Props {
  monthlyRent: number;
  splitMethod: SplitMethod;
  currency: string;
  isAdmin: boolean;
  members: HouseholdMember[];
}

export function RentSplitConfig({ monthlyRent, splitMethod, currency, isAdmin, members }: Props) {
  // Work out each member's dollar share under the active split method.
  function shareFor(m: HouseholdMember): number {
    if (splitMethod === 'equal') return monthlyRent / Math.max(members.length, 1);
    if (m.rent_amount_fixed != null) return m.rent_amount_fixed;
    if (m.rent_share_percentage != null) return (m.rent_share_percentage / 100) * monthlyRent;
    return 0;
  }

  const allocated = members.reduce((sum, m) => sum + shareFor(m), 0);
  const remainder = monthlyRent - allocated;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-baseline justify-between">
          <span className="text-sm text-slate-500">Monthly rent</span>
          <span className="text-2xl font-bold tabular">{formatMoney(monthlyRent, currency)}</span>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
        {members.map((m) => (
          <MemberRentRow
            key={m.id}
            member={m}
            share={shareFor(m)}
            splitMethod={splitMethod}
            currency={currency}
            editable={isAdmin}
          />
        ))}
      </div>

      {splitMethod !== 'equal' && Math.abs(remainder) > 0.01 && (
        <p className={`text-sm ${remainder > 0 ? 'text-pending' : 'text-overdue'}`}>
          {remainder > 0
            ? `${formatMoney(remainder, currency)} of rent is still unallocated.`
            : `Allocations are over by ${formatMoney(Math.abs(remainder), currency)}.`}
        </p>
      )}

      {!isAdmin && (
        <p className="text-xs text-slate-400">Only the admin can change how rent is split.</p>
      )}
    </div>
  );
}
