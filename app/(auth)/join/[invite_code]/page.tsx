import Link from 'next/link';
import { createServiceClient } from '@/lib/supabase/server';
import { getSessionContext } from '@/lib/session';
import { normaliseInviteCode } from '@/lib/invite';
import { JoinFlow } from '@/components/household/JoinFlow';

// Invite landing page. Anyone with the link can see which household it is for,
// then either sign in (if needed) or join straight away.
export default async function JoinPage({ params }: { params: { invite_code: string } }) {
  const code = normaliseInviteCode(params.invite_code);
  const admin = createServiceClient();
  const { data: household } = await admin
    .from('households')
    .select('id, name')
    .ilike('invite_code', code)
    .maybeSingle();

  const session = await getSessionContext();

  if (!household) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 text-center">
        <h1 className="text-xl font-semibold">That invite link does not work</h1>
        <p className="mt-2 text-sm text-slate-600">
          Double-check the link with whoever sent it, or ask them to re-share it from the
          Members page.
        </p>
        <Link href="/" className="mt-6 text-sm font-medium text-slate-900 underline">
          Back to home
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <Link href="/" className="mb-8 text-lg font-bold tracking-tight">
        RentSplit
      </Link>
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <p className="text-sm text-slate-500">You have been invited to join</p>
        <h1 className="mt-1 text-2xl font-semibold">{household.name}</h1>
        <JoinFlow
          inviteCode={code}
          alreadySignedIn={Boolean(session)}
          alreadyMember={session?.household.id === household.id}
        />
      </div>
    </main>
  );
}
