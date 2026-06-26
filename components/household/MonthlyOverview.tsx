import Link from 'next/link';
import type { HouseholdMember } from '@/lib/types';
import type { MemberShare } from '@/lib/settlement/calculate';
import { formatAmount, formatMoney, monthLabel } from '@/lib/format';
import { RemindButton } from '@/components/household/RemindButton';

interface MemberTotal {
  member: HouseholdMember;
  total: number;
  net: number;
  paid: boolean;
}

interface Props {
  currency: string;
  month: string;
  myShare: MemberShare;
  hasSettlement: boolean;
  isAdmin: boolean;
  memberTotals: MemberTotal[];
  counts: { bills: number; expenses: number };
}

// The home screen. Non-admins see their own number, admins also get a
// collection-status view of everyone.
export function MonthlyOverview({
  currency,
  month,
  myShare,
  hasSettlement,
  isAdmin,
  memberTotals,
  counts,
}: Props) {
  const label = monthLabel(month);

  return (
    <div className="space-y-8">
      <section>
        <p className="text-sm font-medium text-slate-500">Your total for {label}</p>
        <p className="mt-1 text-5xl font-bold tabular tracking-tight">
          {formatAmount(myShare.total)}
        </p>
        <p className="mt-1 text-sm text-pending">Settle by the 1st of next month</p>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <BreakdownRow
          color="bg-rent"
          label="Rent"
          amount={myShare.rent}
          currency={currency}
          href="/household/rent"
          hint="Your share of the monthly rent"
        />
        <BreakdownRow
          color="bg-utilities"
          label="Utilities"
          amount={myShare.utilities}
          currency={currency}
          href="/household/utilities"
          hint={`${counts.bills} bill${counts.bills === 1 ? '' : 's'} this month`}
        />
        <BreakdownRow
          color="bg-expense"
          label="Shared expenses"
          amount={myShare.expenses}
          currency={currency}
          href="/household/expenses"
          hint={`${counts.expenses} item${counts.expenses === 1 ? '' : 's'} this month`}
          last
        />
      </section>

      <Link
        href="/household/settle"
        className="block rounded-full bg-slate-900 px-5 py-3.5 text-center text-sm font-medium text-white hover:bg-slate-700"
      >
        {hasSettlement ? 'See who to pay' : 'Go to settlement'}
      </Link>

      {isAdmin && (
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {label} collection status
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {memberTotals.filter((m) => m.paid).length}/{memberTotals.length} sorted
          </p>
          <ul className="mt-3 space-y-2">
            {memberTotals.map(({ member, total, net, paid }) => (
              <li
                key={member.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <StatusDot paid={paid} isAdmin={member.is_admin} />
                  <div>
                    <p className="text-[15px] font-medium">
                      {member.display_name}
                      {member.is_admin && (
                        <span className="ml-2 text-xs font-normal text-slate-400">Admin</span>
                      )}
                    </p>
                    <p className="text-xs text-slate-500">
                      {member.is_admin
                        ? net >= 0
                          ? `Owed ${formatMoney(net, currency)} back`
                          : 'Paid the landlord'
                        : paid
                          ? 'Settled'
                          : 'Pending'}
                    </p>
                  </div>
                </div>
                <span className="text-sm font-semibold tabular">{formatMoney(total, currency)}</span>
              </li>
            ))}
          </ul>

          <div className="mt-4">
            <RemindButton />
          </div>
        </section>
      )}
    </div>
  );
}

function BreakdownRow({
  color,
  label,
  amount,
  currency,
  href,
  hint,
  last,
}: {
  color: string;
  label: string;
  amount: number;
  currency: string;
  href: string;
  hint: string;
  last?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`flex items-center justify-between px-4 py-4 hover:bg-slate-50 ${
        last ? '' : 'border-b border-slate-100'
      }`}
    >
      <div className="flex items-center gap-3">
        <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
        <div>
          <p className="text-[15px] font-medium">{label}</p>
          <p className="text-xs text-slate-500">{hint}</p>
        </div>
      </div>
      <span className="text-sm font-semibold tabular">{formatMoney(amount, currency)}</span>
    </Link>
  );
}

function StatusDot({ paid, isAdmin }: { paid: boolean; isAdmin: boolean }) {
  if (isAdmin) return <span className="text-paid">✓</span>;
  return <span className={paid ? 'text-paid' : 'text-pending'}>{paid ? '✓' : '•'}</span>;
}
