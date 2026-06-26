import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getSessionContext } from '@/lib/session';
import { BottomNav } from '@/components/layout/BottomNav';
import { Sidebar } from '@/components/layout/Sidebar';

// Shell for signed-in pages. Requires auth. A user who is signed in but not yet
// in a household (mid-setup) gets a bare, nav-free shell so the setup wizard can
// breathe. Once they have a household, the sidebar and bottom nav appear.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const session = await getSessionContext();

  if (!session) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-8 md:py-12">{children}</main>
    );
  }

  return (
    <div className="min-h-screen md:flex">
      <Sidebar householdName={session.household.name} isAdmin={session.member.is_admin} />
      <main className="flex-1 pb-24 md:pb-0">
        <div className="mx-auto max-w-2xl px-4 py-6 md:px-8 md:py-10">{children}</div>
      </main>
      <BottomNav isAdmin={session.member.is_admin} />
    </div>
  );
}
