import { redirect } from 'next/navigation';
import { getSessionContext } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';
import { RentSplitConfig } from '@/components/household/RentSplitConfig';
import type { HouseholdMember } from '@/lib/types';

export default async function RentPage() {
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
      <header className="mb-6">
        <h1 className="text-xl font-semibold">Rent split</h1>
        <p className="text-sm text-slate-500">
          {session.household.split_method === 'equal'
            ? 'Split equally across everyone.'
            : session.household.split_method === 'by_room'
              ? 'Split by room size.'
              : 'Custom amount per person.'}
        </p>
      </header>

      <RentSplitConfig
        monthlyRent={session.household.monthly_rent}
        splitMethod={session.household.split_method}
        currency={session.household.currency}
        isAdmin={session.member.is_admin}
        members={(members || []) as HouseholdMember[]}
      />
    </div>
  );
}
