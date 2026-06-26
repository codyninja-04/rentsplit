import { redirect } from 'next/navigation';
import { getSessionContext } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';
import { loadMonthData } from '@/lib/data';
import { calculateMonthlySettlement, memberMonthlyShare } from '@/lib/settlement/calculate';
import { MonthlyOverview } from '@/components/household/MonthlyOverview';
import type { MonthlySettlement } from '@/lib/types';

// Home screen. The single most-opened page, so it answers one question fast:
// what is my number this month? Admins also see collection status.
export default async function HouseholdPage() {
  const session = await getSessionContext();
  if (!session) redirect('/household/setup');

  const { members, bills, expenses, month } = await loadMonthData(session.household.id);

  const input = {
    household: {
      monthly_rent: session.household.monthly_rent,
      split_method: session.household.split_method,
    },
    members,
    utilityBills: bills,
    sharedExpenses: expenses,
    month,
  };

  const settlement = calculateMonthlySettlement(input);
  const myShare = memberMonthlyShare(input, session.member.id);

  // Per-member totals and paid status, used by the admin collection view.
  const supabase = createClient();
  const { data: saved } = await supabase
    .from('monthly_settlements')
    .select('*')
    .eq('household_id', session.household.id)
    .eq('settlement_month', month)
    .maybeSingle();

  const savedSettlement = (saved as MonthlySettlement | null) ?? null;
  const memberTotals = members.map((m) => {
    const share = memberMonthlyShare(input, m.id);
    const net = settlement.member_balances[m.id]?.net ?? 0;
    // A member is "settled" if every transfer they owe is confirmed.
    const owedTransfers = (savedSettlement?.transfer_list ?? []).filter((t) => t.from === m.id);
    const paid =
      net >= -0.01 ||
      (owedTransfers.length > 0 &&
        owedTransfers.every((t) => savedSettlement?.payments_confirmed?.[`${t.from}:${t.to}`]));
    return { member: m, total: share.total, net, paid };
  });

  return (
    <MonthlyOverview
      currency={session.household.currency}
      month={month}
      myShare={myShare}
      hasSettlement={Boolean(savedSettlement && savedSettlement.status !== 'draft')}
      isAdmin={session.member.is_admin}
      memberTotals={memberTotals}
      counts={{ bills: bills.length, expenses: expenses.length }}
    />
  );
}
