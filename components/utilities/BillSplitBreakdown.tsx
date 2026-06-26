import type { UtilityBill } from '@/lib/types';
import { formatMoney } from '@/lib/format';

// The itemised SP Services view: electricity, water and gas if the admin
// entered them, otherwise nothing. Kept presentational so both the card and the
// add-bill preview can share it.
export function BillSplitBreakdown({ bill, currency }: { bill: UtilityBill; currency: string }) {
  const items = [
    { label: 'Electricity', amount: bill.electricity_amount },
    { label: 'Water', amount: bill.water_amount },
    { label: 'Gas', amount: bill.gas_amount },
  ].filter((i) => i.amount != null && i.amount > 0) as { label: string; amount: number }[];

  if (items.length === 0) return null;

  return (
    <dl className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-sm">
      {items.map((i) => (
        <div key={i.label} className="flex justify-between text-slate-500 tabular">
          <dt>{i.label}</dt>
          <dd>{formatMoney(i.amount, currency)}</dd>
        </div>
      ))}
    </dl>
  );
}
