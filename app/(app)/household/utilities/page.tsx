import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSessionContext } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';
import { UtilityBillCard } from '@/components/utilities/UtilityBillCard';
import type { HouseholdMember, UtilityBill } from '@/lib/types';

export default async function UtilitiesPage() {
  const session = await getSessionContext();
  if (!session) redirect('/household/setup');

  const supabase = createClient();
  const [{ data: members }, { data: bills }] = await Promise.all([
    supabase.from('household_members').select('*').eq('household_id', session.household.id).eq('is_active', true),
    supabase
      .from('utility_bills')
      .select('*')
      .eq('household_id', session.household.id)
      .order('billing_month', { ascending: false })
      .limit(24),
  ]);

  const memberList = (members || []) as HouseholdMember[];
  const nameOf = (id: string) => memberList.find((m) => m.id === id)?.display_name ?? 'Someone';
  const memberCount = memberList.length;

  return (
    <div>
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Utility bills</h1>
          <p className="text-sm text-slate-500">SP Services, internet and the rest.</p>
        </div>
        <Link
          href="/household/utilities/new"
          className="rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
        >
          Add bill
        </Link>
      </header>

      {(!bills || bills.length === 0) ? (
        <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center">
          <p className="text-sm text-slate-500">
            No bills logged yet. SP Services lands every two months, add it here when it arrives.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {(bills as UtilityBill[]).map((bill) => (
            <UtilityBillCard
              key={bill.id}
              bill={bill}
              currency={session.household.currency}
              memberCount={memberCount}
              addedByName={nameOf(bill.added_by)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
