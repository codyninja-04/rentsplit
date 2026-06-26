import { redirect } from 'next/navigation';
import { getSessionContext } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';
import { loadMonthData } from '@/lib/data';
import { SettlementSummary } from '@/components/settlement/SettlementSummary';
import { firstOfMonth, monthLabel } from '@/lib/format';
import type { HouseholdMember, MonthlySettlement } from '@/lib/types';

export default async function SettlePage() {
  const session = await getSessionContext();
  if (!session) redirect('/household/setup');

  const month = firstOfMonth();
  const supabase = createClient();
  const { members } = await loadMonthData(session.household.id, month);

  const { data: saved } = await supabase
    .from('monthly_settlements')
    .select('*')
    .eq('household_id', session.household.id)
    .eq('settlement_month', month)
    .maybeSingle();

  return (
    <div>
      <header className="mb-6">
        <h1 className="text-xl font-semibold">{monthLabel(month)} settlement</h1>
        <p className="text-sm text-slate-500">Clear, actionable, no ambiguity.</p>
      </header>

      <SettlementSummary
        currency={session.household.currency}
        month={month}
        isAdmin={session.member.is_admin}
        members={members as HouseholdMember[]}
        initial={(saved as MonthlySettlement | null) ?? null}
      />
    </div>
  );
}
