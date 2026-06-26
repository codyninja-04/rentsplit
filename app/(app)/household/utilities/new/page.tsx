import { redirect } from 'next/navigation';
import { getSessionContext } from '@/lib/session';
import { AddBillForm } from '@/components/utilities/AddBillForm';
import { firstOfMonth } from '@/lib/format';

export default async function NewBillPage() {
  const session = await getSessionContext();
  if (!session) redirect('/household/setup');

  return (
    <div>
      <h1 className="mb-1 text-xl font-semibold">Add a utility bill</h1>
      <p className="mb-6 text-sm text-slate-500">
        Whoever logs the bill is recorded as having paid it, so everyone else owes their share back.
      </p>
      <AddBillForm currency={session.household.currency} defaultMonth={firstOfMonth()} />
    </div>
  );
}
