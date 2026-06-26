import { redirect } from 'next/navigation';
import { getSessionContext } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';
import { MembersManager } from '@/components/household/MembersManager';
import { inviteUrl } from '@/lib/invite';
import type { HouseholdMember } from '@/lib/types';

export default async function MembersPage() {
  const session = await getSessionContext();
  if (!session) redirect('/household/setup');

  const supabase = createClient();
  const { data: members } = await supabase
    .from('household_members')
    .select('*')
    .eq('household_id', session.household.id)
    .order('created_at', { ascending: true });

  const base = process.env.NEXT_PUBLIC_APP_URL || '';
  const link = inviteUrl(session.household.invite_code, base);

  return (
    <div>
      <header className="mb-6">
        <h1 className="text-xl font-semibold">Members</h1>
        <p className="text-sm text-slate-500">Everyone sharing the flat, and who has joined.</p>
      </header>

      <MembersManager
        members={(members || []) as HouseholdMember[]}
        isAdmin={session.member.is_admin}
        currentMemberId={session.member.id}
        inviteLink={link}
        inviteCode={session.household.invite_code}
      />
    </div>
  );
}
