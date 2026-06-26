import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getSessionContext } from '@/lib/session';

// POST /api/members  — admin adds a new (pending) housemate to the household.
export async function POST(request: Request) {
  const session = await getSessionContext();
  if (!session) return NextResponse.json({ error: 'Not in a household' }, { status: 401 });
  if (!session.member.is_admin) {
    return NextResponse.json({ error: 'Only the admin can add members' }, { status: 403 });
  }

  const body = (await request.json()) as {
    display_name: string;
    email?: string;
    room_label?: string;
    room_sqft?: number;
    rent_amount_fixed?: number;
  };

  if (!body.display_name?.trim()) {
    return NextResponse.json({ error: 'A name is required' }, { status: 400 });
  }

  const supabase = createClient();
  const { data, error } = await supabase
    .from('household_members')
    .insert({
      household_id: session.household.id,
      display_name: body.display_name.trim(),
      email: body.email || null,
      room_label: body.room_label || null,
      room_sqft: body.room_sqft ?? null,
      rent_amount_fixed: body.rent_amount_fixed ?? null,
      is_admin: false,
      is_active: true,
      invite_accepted: false,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ member: data });
}
