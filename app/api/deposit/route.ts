import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getSessionContext } from '@/lib/session';

// POST /api/deposit — admin records a deposit movement (paid in, deduction, or
// refund). Read access is open to the household, writes are admin-only by RLS
// and re-checked here for a clearer error.
export async function POST(request: Request) {
  const session = await getSessionContext();
  if (!session) return NextResponse.json({ error: 'Not in a household' }, { status: 401 });
  if (!session.member.is_admin) {
    return NextResponse.json({ error: 'Only the admin can edit the deposit ledger' }, { status: 403 });
  }

  const body = (await request.json()) as {
    member_id: string;
    entry_type: 'paid_in' | 'deduction' | 'refund_partial' | 'refund_full';
    amount: number;
    entry_date?: string;
    description?: string;
  };

  if (!body.member_id || !body.amount || !body.entry_type) {
    return NextResponse.json({ error: 'Member, type and amount are required' }, { status: 400 });
  }

  const supabase = createClient();
  const { data, error } = await supabase
    .from('deposit_ledger')
    .insert({
      household_id: session.household.id,
      member_id: body.member_id,
      entry_type: body.entry_type,
      amount: body.amount,
      entry_date: body.entry_date || new Date().toISOString().slice(0, 10),
      description: body.description || null,
      authorized_by: session.member.id,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ entry: data });
}
