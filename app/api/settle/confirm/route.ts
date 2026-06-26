import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getSessionContext } from '@/lib/session';
import type { Transfer } from '@/lib/types';
import type { Json } from '@/lib/supabase/types';

// POST /api/settle/confirm  { settlement_id, from, to }
// Marks one transfer as paid. When every transfer in the list is confirmed the
// settlement flips to "settled" and the month is locked.
export async function POST(request: Request) {
  const session = await getSessionContext();
  if (!session) return NextResponse.json({ error: 'Not in a household' }, { status: 401 });

  const { settlement_id, from, to } = (await request.json()) as {
    settlement_id: string;
    from: string;
    to: string;
  };

  const supabase = createClient();
  const { data: settlement } = await supabase
    .from('monthly_settlements')
    .select('*')
    .eq('id', settlement_id)
    .eq('household_id', session.household.id)
    .single();

  if (!settlement) return NextResponse.json({ error: 'Settlement not found' }, { status: 404 });

  const confirmed = { ...((settlement.payments_confirmed as Record<string, boolean>) || {}) };
  confirmed[`${from}:${to}`] = true;

  const transfers = (settlement.transfer_list as unknown as Transfer[]) || [];
  const allDone = transfers.every((t) => confirmed[`${t.from}:${t.to}`]);

  const { data, error } = await supabase
    .from('monthly_settlements')
    .update({
      payments_confirmed: confirmed as unknown as Json,
      status: allDone ? 'settled' : 'active',
    })
    .eq('id', settlement_id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ settlement: data });
}
