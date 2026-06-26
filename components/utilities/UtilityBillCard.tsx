'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { UtilityBill } from '@/lib/types';
import { billTypeLabel } from '@/lib/categories';
import { formatMoney, monthLabel } from '@/lib/format';
import { BillSplitBreakdown } from '@/components/utilities/BillSplitBreakdown';

interface Props {
  bill: UtilityBill;
  currency: string;
  memberCount: number;
  addedByName: string;
}

export function UtilityBillCard({ bill, currency, memberCount, addedByName }: Props) {
  const router = useRouter();
  const [removing, setRemoving] = useState(false);
  const perPerson = bill.split_equally && memberCount > 0 ? bill.total_amount / memberCount : null;

  async function remove() {
    setRemoving(true);
    const res = await fetch(`/api/utilities/${bill.id}`, { method: 'DELETE' });
    if (res.ok) router.refresh();
    else setRemoving(false);
  }

  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-utilities" />
          <div>
            <p className="text-[15px] font-medium">{billTypeLabel(bill.bill_type)}</p>
            <p className="text-xs text-slate-500">
              {monthLabel(bill.billing_month)} · added by {addedByName}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-sm font-semibold tabular">{formatMoney(bill.total_amount, currency)}</p>
          {perPerson != null && (
            <p className="text-xs text-slate-500 tabular">{formatMoney(perPerson, currency)} each</p>
          )}
        </div>
      </div>

      <BillSplitBreakdown bill={bill} currency={currency} />

      {bill.notes && <p className="mt-2 text-xs text-slate-400">{bill.notes}</p>}

      <button
        onClick={remove}
        disabled={removing}
        className="mt-2 text-xs text-rose-600 hover:text-rose-700 disabled:opacity-50"
      >
        {removing ? 'Removing...' : 'Remove'}
      </button>
    </li>
  );
}
