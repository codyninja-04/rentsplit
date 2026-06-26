import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSessionContext } from '@/lib/session';

// Public landing page. If you are already signed in and in a household, skip
// straight to your monthly overview.
export default async function HomePage() {
  const session = await getSessionContext();
  if (session) redirect('/household');

  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <header className="flex items-center justify-between">
        <span className="text-lg font-bold tracking-tight">RentSplit</span>
        <Link
          href="/login"
          className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium hover:border-slate-900"
        >
          Sign in
        </Link>
      </header>

      <section className="mt-20">
        <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
          The flat&apos;s money,
          <br />
          settled in one tap.
        </h1>
        <p className="mt-5 max-w-xl text-lg text-slate-600">
          Rent by room, SP Services bills, grocery runs and the deposit ledger, all in one
          place. RentSplit works out who owes who, then hands everyone a PayNow QR so nobody
          has to chase a blurry screenshot in the group chat again.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/login"
            className="rounded-full bg-slate-900 px-6 py-3 text-sm font-medium text-white hover:bg-slate-700"
          >
            Start a household
          </Link>
          <Link
            href="/login"
            className="rounded-full border border-slate-200 px-6 py-3 text-sm font-medium hover:border-slate-900"
          >
            Join with an invite code
          </Link>
        </div>
      </section>

      <section className="mt-20 grid gap-6 sm:grid-cols-3">
        {[
          {
            title: 'One breakdown a month',
            body: 'Rent, utilities and shared spend collapse into a single number per person.',
          },
          {
            title: 'PayNow, not promises',
            body: 'Every transfer comes with a scannable QR for DBS, OCBC, POSB or UOB.',
          },
          {
            title: 'Built for SG flats',
            body: 'HDB tenant-pays-landlord setups, SP Services bills and deposit tracking.',
          },
        ].map((f) => (
          <div key={f.title} className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-semibold">{f.title}</h3>
            <p className="mt-2 text-sm text-slate-600">{f.body}</p>
          </div>
        ))}
      </section>

      <footer className="mt-24 text-sm text-slate-400">
        RentSplit does not move money. It builds the PayNow QR codes, your banking app does
        the rest.
      </footer>
    </main>
  );
}
