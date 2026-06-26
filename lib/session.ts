import { createClient } from '@/lib/supabase/server';
import type { Household, HouseholdMember } from '@/lib/types';

export interface SessionContext {
  userId: string;
  email: string | null;
  member: HouseholdMember;
  household: Household;
}

/**
 * Resolve the signed-in user together with their household membership.
 *
 * One household per user for now (multi-household is a later phase), so we take
 * the earliest active membership. Returns null at each stage the caller needs
 * to branch on: not signed in, or signed in but not yet in any household.
 */
export async function getSessionContext(): Promise<SessionContext | null> {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: member } = await supabase
    .from('household_members')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!member) return null;

  const { data: household } = await supabase
    .from('households')
    .select('*')
    .eq('id', member.household_id)
    .single();

  if (!household) return null;

  return {
    userId: user.id,
    email: user.email ?? null,
    member: member as HouseholdMember,
    household: household as Household,
  };
}
