import { redirect } from 'next/navigation';
import { getSessionContext } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';
import { AddExpenseForm } from '@/components/expenses/AddExpenseForm';
import type { HouseholdMember } from '@/lib/types';

export default async function NewExpensePage() {
  const session = await getSessionContext();
  if (!session) redirect('/household/setup');

  const supabase = createClient();
  const { data: members } = await supabase
    .from('household_members')
    .select('*')
    .eq('household_id', session.household.id)
    .eq('is_active', true)
    .order('created_at', { ascending: true });

  return (
    <div>
      <h1 className="mb-1 text-xl font-semibold">Add an expense</h1>
      <p className="mb-6 text-sm text-slate-500">It splits the moment you save it.</p>
      <AddExpenseForm
        members={(members || []) as HouseholdMember[]}
        currentMemberId={session.member.id}
        currency={session.household.currency}
      />
    </div>
  );
}
