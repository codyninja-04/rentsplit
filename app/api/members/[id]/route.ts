import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getSessionContext } from '@/lib/session';
import type { Database } from '@/lib/supabase/types';

// PATCH /api/members/[id]
// A member can edit their own PayNow and contact details. The admin can edit
// anyone's room, rent share and active status.
export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const session = await getSessionContext();
  if (!session) return NextResponse.json({ error: 'Not in a household' }, { status: 401 });

  const supabase = createClient();
  const { data: target } = await supabase
    .from('household_members')
    .select('*')
    .eq('id', params.id)
    .single();

  if (!target || target.household_id !== session.household.id) {
    return NextResponse.json({ error: 'Member not found' }, { status: 404 });
  }

  const isSelf = target.id === session.member.id;
  const isAdmin = session.member.is_admin;
  if (!isSelf && !isAdmin) {
    return NextResponse.json({ error: 'Not allowed' }, { status: 403 });
  }

  const body = (await request.json()) as Record<string, unknown>;

  // Fields anyone may set on their own row.
  const selfFields = ['display_name', 'phone', 'paynow_type', 'paynow_value', 'telegram_chat_id'];
  // Extra fields only the admin may touch.
  const adminFields = ['room_label', 'room_sqft', 'rent_amount_fixed', 'rent_share_percentage', 'is_active'];

  const allowed = isAdmin ? [...selfFields, ...adminFields] : selfFields;
  const update: Record<string, unknown> = {};
  for (const key of allowed) {
    if (key in body) update[key] = body[key];
  }

  const { data, error } = await supabase
    .from('household_members')
    .update(update as Database['public']['Tables']['household_members']['Update'])
    .eq('id', params.id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ member: data });
}
