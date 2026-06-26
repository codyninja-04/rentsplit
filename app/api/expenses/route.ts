import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getSessionContext } from '@/lib/session';

// POST /api/expenses — add a shared expense to the live feed. The Realtime
// subscription in useExpenseFeed picks the insert up and shows it instantly to
// everyone else in the household.
export async function POST(request: Request) {
  const session = await getSessionContext();
  if (!session) return NextResponse.json({ error: 'Not in a household' }, { status: 401 });

  const body = (await request.json()) as {
    description: string;
    total_amount: number;
    category?: string;
    expense_date?: string;
    paid_by?: string;
    split_between: string[];
    split_method?: 'equal' | 'custom';
    custom_split?: Record<string, number>;
    notes?: string;
  };

  if (!body.description?.trim() || !body.total_amount) {
    return NextResponse.json({ error: 'Description and amount are required' }, { status: 400 });
  }
  if (!body.split_between?.length) {
    return NextResponse.json({ error: 'Pick at least one person to split with' }, { status: 400 });
  }

  const supabase = createClient();
  const { data, error } = await supabase
    .from('shared_expenses')
    .insert({
      household_id: session.household.id,
      paid_by: body.paid_by || session.member.id,
      description: body.description.trim(),
      total_amount: body.total_amount,
      category: body.category || 'other',
      expense_date: body.expense_date || new Date().toISOString().slice(0, 10),
      split_between: body.split_between,
      split_method: body.split_method || 'equal',
      custom_split: body.custom_split ?? null,
      notes: body.notes || null,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ expense: data });
}
