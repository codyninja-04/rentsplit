'use client';

import { useExpenseFeed } from '@/hooks/useExpenseFeed';
import { ExpenseCard } from '@/components/expenses/ExpenseCard';
import type { HouseholdMember, SharedExpense } from '@/lib/types';

interface Props {
  householdId: string;
  currency: string;
  currentMemberId: string;
  members: HouseholdMember[];
  initial: SharedExpense[];
}

// Live feed wrapper. Hands each expense to a card and keeps a name lookup so
// cards can show "paid by" and the split list without re-querying.
export function ExpenseFeed({ householdId, currency, currentMemberId, members, initial }: Props) {
  const { expenses, loading } = useExpenseFeed(householdId, initial);
  const nameOf = (id: string) => members.find((m) => m.id === id)?.display_name ?? 'Someone';

  if (loading) {
    return <p className="text-sm text-slate-500">Loading the feed...</p>;
  }

  if (expenses.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center">
        <p className="text-sm text-slate-500">
          Nothing logged yet. The next time someone covers a grocery run, add it here and it splits
          itself.
        </p>
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {expenses.map((expense) => (
        <ExpenseCard
          key={expense.id}
          expense={expense}
          currency={currency}
          currentMemberId={currentMemberId}
          payerName={nameOf(expense.paid_by)}
          splitNames={expense.split_between.map(nameOf)}
        />
      ))}
    </ul>
  );
}
