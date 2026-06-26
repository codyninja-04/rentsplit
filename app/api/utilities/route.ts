import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getSessionContext } from '@/lib/session';

// POST /api/utilities — log a utility bill against the household. Whoever logs
// it is recorded as having fronted the payment, which is what the settlement
// engine uses to work out who owes them back.
export async function POST(request: Request) {
  const session = await getSessionContext();
  if (!session) return NextResponse.json({ error: 'Not in a household' }, { status: 401 });

  const body = (await request.json()) as {
    bill_type: string;
    billing_month: string;
    total_amount: number;
    electricity_amount?: number;
    water_amount?: number;
    gas_amount?: number;
    notes?: string;
    split_equally?: boolean;
    custom_split?: Record<string, number>;
  };

  if (!body.total_amount || !body.billing_month) {
    return NextResponse.json({ error: 'Amount and billing month are required' }, { status: 400 });
  }

  const supabase = createClient();
  const { data, error } = await supabase
    .from('utility_bills')
    .insert({
      household_id: session.household.id,
      added_by: session.member.id,
      bill_type: (body.bill_type as 'sp_services' | 'internet' | 'gas_separate' | 'other') || 'sp_services',
      billing_month: body.billing_month,
      total_amount: body.total_amount,
      electricity_amount: body.electricity_amount ?? null,
      water_amount: body.water_amount ?? null,
      gas_amount: body.gas_amount ?? null,
      notes: body.notes || null,
      split_equally: body.split_equally ?? true,
      custom_split: body.custom_split ?? null,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ bill: data });
}
