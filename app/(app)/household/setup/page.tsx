import { redirect } from 'next/navigation';
import { getSessionContext } from '@/lib/session';
import { SetupWizard } from '@/components/household/SetupWizard';

// Create-household wizard. If the user already has a household, there is nothing
// to set up, so send them to their overview.
export default async function SetupPage() {
  const session = await getSessionContext();
  if (session) redirect('/household');
  return <SetupWizard />;
}
