import { redirect } from 'next/navigation';
import { getSessionContext } from '@/lib/session';
import { SettingsForm } from '@/components/household/SettingsForm';

export default async function SettingsPage() {
  const session = await getSessionContext();
  if (!session) redirect('/household/setup');

  return (
    <div>
      <header className="mb-6">
        <h1 className="text-xl font-semibold">Settings</h1>
        <p className="text-sm text-slate-500">
          Your PayNow details power the QR codes other housemates scan to pay you.
        </p>
      </header>
      <SettingsForm member={session.member} email={session.email} householdName={session.household.name} />
    </div>
  );
}
