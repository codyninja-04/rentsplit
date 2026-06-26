import type { DepositEntry as DepositEntryType } from '@/lib/types';
import { formatMoney, shortDate } from '@/lib/format';

const TYPE_LABELS: Record<DepositEntryType['entry_type'], string> = {
  paid_in: 'Paid in',
  deduction: 'Deduction',
  refund_partial: 'Partial refund',
  refund_full: 'Full refund',
};

// A deductions or refund counts against the pot, a paid_in adds to it. We show
// the sign so the running balance reads naturally.
export function DepositEntryRow({
  entry,
  memberName,
  currency,
}: {
  entry: DepositEntryType;
  memberName: string;
  currency: string;
}) {
  const isCredit = entry.entry_type === 'paid_in';
  return (
    <li className="flex items-center justify-between px-4 py-3.5">
      <div>
        <p className="text-[15px] font-medium">{memberName}</p>
        <p className="text-xs text-slate-500">
          {TYPE_LABELS[entry.entry_type]} · {shortDate(entry.entry_date)}
          {entry.description ? ` · ${entry.description}` : ''}
        </p>
      </div>
      <span className={`text-sm font-semibold tabular ${isCredit ? 'text-deposit' : 'text-overdue'}`}>
        {isCredit ? '+' : '-'}
        {formatMoney(entry.amount, currency)}
      </span>
    </li>
  );
}
