import { NextResponse } from 'next/server';
import { createClient, createServiceClient } from '@/lib/supabase/server';
import { normaliseInviteCode } from '@/lib/invite';

// POST /api/households/join  { invite_code }
// Attaches the current user to a household. If a pending member with a matching
// email already exists (because the admin pre-added them), we claim that row so
// their room and rent share carry over. Otherwise we create a fresh member.
export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });

  const { invite_code, display_name } = (await request.json()) as {
    invite_code: string;
    display_name?: string;
  };

  const code = normaliseInviteCode(invite_code || '');
  if (!code) return NextResponse.json({ error: 'Invite code is required' }, { status: 400 });

  const admin = createServiceClient();

  // Invite codes are stored lowercased hex, so compare case-insensitively.
  const { data: household } = await admin
    .from('households')
    .select('*')
    .ilike('invite_code', code)
    .maybeSingle();

  if (!household) {
    return NextResponse.json({ error: 'No household matches that code' }, { status: 404 });
  }

  // Already a member of this household?
  const { data: existingForUser } = await admin
    .from('household_members')
    .select('id')
    .eq('household_id', household.id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (existingForUser) {
    return NextResponse.json({ household });
  }

  // Try to claim a pending row pre-added by the admin with this email.
  const { data: pending } = await admin
    .from('household_members')
    .select('id')
    .eq('household_id', household.id)
    .is('user_id', null)
    .eq('email', user.email ?? '')
    .maybeSingle();

  if (pending) {
    await admin
      .from('household_members')
      .update({
        user_id: user.id,
        invite_accepted: true,
        is_active: true,
        joined_at: new Date().toISOString(),
      })
      .eq('id', pending.id);
    return NextResponse.json({ household });
  }

  // Otherwise create a brand new member.
  const { error } = await admin.from('household_members').insert({
    household_id: household.id,
    user_id: user.id,
    display_name: display_name?.trim() || user.email?.split('@')[0] || 'Housemate',
    email: user.email ?? null,
    is_admin: false,
    is_active: true,
    invite_accepted: true,
    joined_at: new Date().toISOString(),
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ household });
}
