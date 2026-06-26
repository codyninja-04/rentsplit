import { createClient } from '@/lib/supabase/server';
import type { HouseholdMember, SharedExpense, UtilityBill } from '@/lib/types';
import { firstOfMonth } from '@/lib/format';

/** Exclusive upper bound: first of the month after `month` (YYYY-MM-01). */
function nextMonth(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
}

export interface MonthData {
  members: HouseholdMember[];
  bills: UtilityBill[];
  expenses: SharedExpense[];
  month: string;
}

/** Load every input the settlement engine needs for one household and month. */
export async function loadMonthData(householdId: string, month = firstOfMonth()): Promise<MonthData> {
  const supabase = createClient();
  const monthEnd = nextMonth(month);

  const [{ data: members }, { data: bills }, { data: expenses }] = await Promise.all([
    supabase
      .from('household_members')
      .select('*')
      .eq('household_id', householdId)
      .eq('is_active', true)
      .order('created_at', { ascending: true }),
    supabase.from('utility_bills').select('*').eq('household_id', householdId).eq('billing_month', month),
    supabase
      .from('shared_expenses')
      .select('*')
      .eq('household_id', householdId)
      .gte('expense_date', month)
      .lt('expense_date', monthEnd)
      .order('expense_date', { ascending: false }),
  ]);

  return {
    members: (members || []) as HouseholdMember[],
    bills: (bills || []) as UtilityBill[],
    expenses: (expenses || []) as SharedExpense[],
    month,
  };
}
