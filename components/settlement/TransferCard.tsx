'use client';

import { useState } from 'react';
import type { HouseholdMember, Transfer } from '@/lib/types';
import { formatMoney } from '@/lib/format';
import { PayNowQR } from '@/components/settlement/PayNowQR';

interface Props {
  transfer: Transfer;
  fromMember: HouseholdMember;
  toMember: HouseholdMember;
  currency: string;
  month: string;
  confirmed: boolean;
  onConfirm: () => void;
}

// One "Person A pays Person B $X" card. The QR slides open in place rather than
// a separate modal so a housemate can scan and confirm without losing the list.
export function TransferCard({
  transfer,
  fromMember,
  toMember,
  currency,
  month,
  confirmed,
  onConfirm,
}: Props) {
  const [showQR, setShowQR] = useState(false);

  return (
    <li
      className={`rounded-2xl border p-4 ${
        confirmed ? 'border-paid/30 bg-paid/5' : 'border-slate-200 bg-white'
      }`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-500">
            {fromMember.display_name} pays {toMember.display_name}
          </p>
          <p className="mt-0.5 text-2xl font-bold tabular">{formatMoney(transfer.amount, currency)}</p>
        </div>
        {confirmed && (
          <span className="rounded-full bg-paid/10 px-2.5 py-1 text-xs font-medium text-paid">
            Paid
          </span>
        )}
      </div>

      {!confirmed && (
        <div className="mt-3 flex gap-2">
          <button
            onClick={() => setShowQR((s) => !s)}
            className="flex-1 rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:border-slate-900"
          >
            {showQR ? 'Hide QR' : 'Show PayNow QR'}
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
          >
            Mark as paid
          </button>
        </div>
      )}

      {showQR && !confirmed && (
        <div className="mt-4 rounded-xl bg-slate-50 p-4">
          <PayNowQR transfer={transfer} recipientMember={toMember} month={month} currency={currency} />
        </div>
      )}
    </li>
  );
}
