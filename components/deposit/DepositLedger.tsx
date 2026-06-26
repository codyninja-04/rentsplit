'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { DepositEntry, HouseholdMember } from '@/lib/types';
import { DepositEntryRow } from '@/components/deposit/DepositEntry';
import { formatMoney } from '@/lib/format';

interface Props {
  currency: string;
  isAdmin: boolean;
  members: HouseholdMember[];
  entries: DepositEntry[];
}

export function DepositLedger({ currency, isAdmin, members, entries }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [memberId, setMemberId] = useState(members[0]?.id ?? '');
  const [type, setType] = useState<DepositEntry['entry_type']>('paid_in');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nameOf = (id: string) => members.find((m) => m.id === id)?.display_name ?? 'Someone';

  // Running pot: paid_in adds, everything else subtracts.
  const balance = entries.reduce(
    (sum, e) => sum + (e.entry_type === 'paid_in' ? e.amount : -e.amount),
    0
  );

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!amount || !memberId) {
      setError('Pick a member and an amount');
      return;
    }
    setBusy(true);
    const res = await fetch('/api/deposit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        member_id: memberId,
        entry_type: type,
        amount: Number(amount),
        description: description.trim() || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Could not add the entry');
      setBusy(false);
      return;
    }
    setAmount('');
    setDescription('');
    setOpen(false);
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-baseline justify-between">
          <span className="text-sm text-slate-500">Deposit held</span>
          <span className="text-2xl font-bold tabular text-deposit">{formatMoney(balance, currency)}</span>
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center">
          <p className="text-sm text-slate-500">
            No deposit entries yet. Record what each person paid in when the lease started.
          </p>
        </div>
      ) : (
        <ul className="overflow-hidden rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
          {entries.map((entry) => (
            <DepositEntryRow key={entry.id} entry={entry} memberName={nameOf(entry.member_id)} currency={currency} />
          ))}
        </ul>
      )}

      {isAdmin && (
        <div>
          {open ? (
            <form onSubmit={add} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <select className={inputCls} value={memberId} onChange={(e) => setMemberId(e.target.value)}>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.display_name}
                    </option>
                  ))}
                </select>
                <select
                  className={inputCls}
                  value={type}
                  onChange={(e) => setType(e.target.value as DepositEntry['entry_type'])}
                >
                  <option value="paid_in">Paid in</option>
                  <option value="deduction">Deduction</option>
                  <option value="refund_partial">Partial refund</option>
                  <option value="refund_full">Full refund</option>
                </select>
              </div>
              <input
                className={inputCls}
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Amount"
              />
              <input
                className={inputCls}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Note (e.g. broken blinds)"
              />
              {error && <p className="text-sm text-rose-600">{error}</p>}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="flex-1 rounded-full border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="flex-1 rounded-full bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-60"
                >
                  {busy ? 'Saving...' : 'Add entry'}
                </button>
              </div>
            </form>
          ) : (
            <button
              onClick={() => setOpen(true)}
              className="w-full rounded-full border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:border-slate-900"
            >
              Add a deposit entry
            </button>
          )}
        </div>
      )}
    </div>
  );
}

const inputCls =
  'w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-900';
