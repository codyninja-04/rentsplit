'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { SharedExpense } from '@/lib/types';
import { categoryMeta } from '@/lib/categories';
import { formatMoney, shortDate } from '@/lib/format';

interface Props {
  expense: SharedExpense;
  currency: string;
  currentMemberId: string;
  payerName: string;
  splitNames: string[];
}

export function ExpenseCard({ expense, currency, currentMemberId, payerName, splitNames }: Props) {
  const router = useRouter();
  const [removing, setRemoving] = useState(false);
  const meta = categoryMeta(expense.category);

  const perPerson =
    expense.split_method === 'equal'
      ? expense.total_amount / Math.max(expense.split_between.length, 1)
      : (expense.custom_split?.[currentMemberId] ?? 0);

  const youAreIn = expense.split_between.includes(currentMemberId);
  const canDelete = expense.paid_by === currentMemberId;

  async function remove() {
    setRemoving(true);
    const res = await fetch(`/api/expenses/${expense.id}`, { method: 'DELETE' });
    if (res.ok) router.refresh();
    else setRemoving(false);
  }

  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: meta.color }} />
          <div>
            <p className="text-[15px] font-medium">{expense.description}</p>
            <p className="text-xs text-slate-500">
              {payerName} paid · {shortDate(expense.expense_date)} · {meta.label}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-sm font-semibold tabular">{formatMoney(expense.total_amount, currency)}</p>
          {youAreIn && (
            <p className="text-xs text-slate-500 tabular">
              you: {formatMoney(perPerson, currency)}
            </p>
          )}
        </div>
      </div>

      <p className="mt-2 text-xs text-slate-400">Split with {splitNames.join(', ')}</p>

      {canDelete && (
        <button
          onClick={remove}
          disabled={removing}
          className="mt-2 text-xs text-rose-600 hover:text-rose-700 disabled:opacity-50"
        >
          {removing ? 'Removing...' : 'Remove'}
        </button>
      )}
    </li>
  );
}
