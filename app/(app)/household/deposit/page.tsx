import { redirect } from 'next/navigation';
import { getSessionContext } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';
import { DepositLedger } from '@/components/deposit/DepositLedger';
import type { DepositEntry, HouseholdMember } from '@/lib/types';

export default async function DepositPage() {
  const session = await getSessionContext();
  if (!session) redirect('/household/setup');

  const supabase = createClient();
  const [{ data: members }, { data: entries }] = await Promise.all([
    supabase.from('household_members').select('*').eq('household_id', session.household.id),
    supabase
      .from('deposit_ledger')
      .select('*')
      .eq('household_id', session.household.id)
      .order('entry_date', { ascending: false }),
  ]);

  return (
    <div>
      <header className="mb-6">
        <h1 className="text-xl font-semibold">Deposit ledger</h1>
        <p className="text-sm text-slate-500">
          A running record of who put in what, any deductions, and refunds at move-out.
        </p>
      </header>

      <DepositLedger
        currency={session.household.currency}
        isAdmin={session.member.is_admin}
        members={(members || []) as HouseholdMember[]}
        entries={(entries || []) as DepositEntry[]}
      />
    </div>
  );
}
