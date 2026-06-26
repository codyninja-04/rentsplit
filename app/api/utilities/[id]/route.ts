import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getSessionContext } from '@/lib/session';

// DELETE /api/utilities/[id] — remove a logged bill. Any member of the
// household can tidy up a mistaken entry while the month is still open.
export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  const session = await getSessionContext();
  if (!session) return NextResponse.json({ error: 'Not in a household' }, { status: 401 });

  const supabase = createClient();
  const { error } = await supabase
    .from('utility_bills')
    .delete()
    .eq('id', params.id)
    .eq('household_id', session.household.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
