import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSessionContext } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';
import { ExpenseFeed } from '@/components/expenses/ExpenseFeed';
import type { HouseholdMember, SharedExpense } from '@/lib/types';

export default async function ExpensesPage() {
  const session = await getSessionContext();
  if (!session) redirect('/household/setup');

  const supabase = createClient();
  const [{ data: members }, { data: expenses }] = await Promise.all([
    supabase.from('household_members').select('*').eq('household_id', session.household.id).eq('is_active', true),
    supabase
      .from('shared_expenses')
      .select('*')
      .eq('household_id', session.household.id)
      .order('expense_date', { ascending: false })
      .limit(50),
  ]);

  return (
    <div>
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Shared expenses</h1>
          <p className="text-sm text-slate-500">Grocery runs, supplies, the small stuff.</p>
        </div>
        <Link
          href="/household/expenses/new"
          className="rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
        >
          Add
        </Link>
      </header>

      <ExpenseFeed
        householdId={session.household.id}
        currency={session.household.currency}
        currentMemberId={session.member.id}
        members={(members || []) as HouseholdMember[]}
        initial={(expenses || []) as SharedExpense[]}
      />
    </div>
  );
}
