import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getSessionContext } from '@/lib/session';
import { calculateMonthlySettlement } from '@/lib/settlement/calculate';
import { firstOfMonth } from '@/lib/format';
import type { HouseholdMember, SharedExpense, UtilityBill } from '@/lib/types';
import type { Json } from '@/lib/supabase/types';

// POST /api/settle/calculate  { month?: 'YYYY-MM-01' }
// Pulls everything for the month, runs the settlement engine, and upserts the
// result as a draft settlement so the page can render transfers and PayNow QRs.
// Only the admin can generate a settlement.
export async function POST(request: Request) {
  const session = await getSessionContext();
  if (!session) return NextResponse.json({ error: 'Not in a household' }, { status: 401 });
  if (!session.member.is_admin) {
    return NextResponse.json({ error: 'Only the admin can generate a settlement' }, { status: 403 });
  }

  const body = (await request.json().catch(() => ({}))) as { month?: string };
  const month = body.month || firstOfMonth();
  const monthEnd = nextMonth(month);

  const supabase = createClient();
  const householdId = session.household.id;

  const [{ data: members }, { data: bills }, { data: expenses }] = await Promise.all([
    supabase.from('household_members').select('*').eq('household_id', householdId).eq('is_active', true),
    supabase.from('utility_bills').select('*').eq('household_id', householdId).eq('billing_month', month),
    supabase
      .from('shared_expenses')
      .select('*')
      .eq('household_id', householdId)
      .gte('expense_date', month)
      .lt('expense_date', monthEnd),
  ]);

  const result = calculateMonthlySettlement({
    household: { monthly_rent: session.household.monthly_rent, split_method: session.household.split_method },
    members: (members || []) as HouseholdMember[],
    utilityBills: (bills || []) as UtilityBill[],
    sharedExpenses: (expenses || []) as SharedExpense[],
    month,
  });

  const { data: settlement, error } = await supabase
    .from('monthly_settlements')
    .upsert(
      {
        household_id: householdId,
        settlement_month: month,
        status: 'active',
        member_balances: result.member_balances as unknown as Json,
        transfer_list: result.transfer_list as unknown as Json,
        total_rent: result.total_rent,
        total_utilities: result.total_utilities,
        total_shared_expenses: result.total_shared_expenses,
        payments_confirmed: {},
        finalized_at: new Date().toISOString(),
      },
      { onConflict: 'household_id,settlement_month' }
    )
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ settlement });
}

// First of the month after `month` (YYYY-MM-01), as an exclusive upper bound.
function nextMonth(month: string): string {
  const [y, m] = month.split('-').map(Number);
  const date = new Date(Date.UTC(y, m, 1)); // m is 1-based, so this is the next month
  return date.toISOString().slice(0, 10);
}
