import { NextResponse } from 'next/server';
import { createClient, createServiceClient } from '@/lib/supabase/server';

interface RoomInput {
  display_name: string;
  email?: string;
  room_label?: string;
  room_sqft?: number;
  rent_amount_fixed?: number;
  rent_share_percentage?: number;
}

interface CreateBody {
  name: string;
  address?: string;
  monthly_rent: number;
  lease_start?: string;
  lease_end?: string;
  split_method: 'equal' | 'by_room' | 'custom';
  admin_display_name: string;
  members: RoomInput[]; // housemates other than the admin
}

// POST /api/households
// Creates the household, makes the current user its admin member, and seeds the
// rest of the housemates as pending members (claimed when they accept the invite).
export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });

  const body = (await request.json()) as CreateBody;
  if (!body.name?.trim() || !body.monthly_rent) {
    return NextResponse.json({ error: 'Name and monthly rent are required' }, { status: 400 });
  }

  // Service client so we can create the household and its members in one go
  // before any RLS-readable membership row exists for this user.
  const admin = createServiceClient();

  const { data: household, error: hErr } = await admin
    .from('households')
    .insert({
      name: body.name.trim(),
      address: body.address || null,
      monthly_rent: body.monthly_rent,
      lease_start: body.lease_start || null,
      lease_end: body.lease_end || null,
      split_method: body.split_method,
      admin_id: user.id,
    })
    .select()
    .single();

  if (hErr || !household) {
    return NextResponse.json({ error: hErr?.message || 'Could not create household' }, { status: 500 });
  }

  // The admin is a real, accepted member tied to this user.
  const adminMember = {
    household_id: household.id,
    user_id: user.id,
    display_name: body.admin_display_name?.trim() || 'Admin',
    email: user.email ?? null,
    is_admin: true,
    is_active: true,
    invite_accepted: true,
    joined_at: new Date().toISOString(),
  };

  const housemates = (body.members || [])
    .filter((m) => m.display_name?.trim())
    .map((m) => ({
      household_id: household.id,
      display_name: m.display_name.trim(),
      email: m.email || null,
      room_label: m.room_label || null,
      room_sqft: m.room_sqft ?? null,
      rent_amount_fixed: m.rent_amount_fixed ?? null,
      rent_share_percentage: m.rent_share_percentage ?? null,
      is_admin: false,
      is_active: true,
      invite_accepted: false,
    }));

  const { error: mErr } = await admin.from('household_members').insert([adminMember, ...housemates]);
  if (mErr) {
    return NextResponse.json({ error: mErr.message }, { status: 500 });
  }

  return NextResponse.json({ household });
}
