'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ExpenseCategory, HouseholdMember } from '@/lib/types';
import { EXPENSE_CATEGORIES } from '@/lib/categories';
import { SplitSelector } from '@/components/expenses/SplitSelector';
import { formatMoney } from '@/lib/format';

interface Props {
  members: HouseholdMember[];
  currentMemberId: string;
  currency: string;
}

export function AddExpenseForm({ members, currentMemberId, currency }: Props) {
  const router = useRouter();
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('groceries');
  const [paidBy, setPaidBy] = useState(currentMemberId);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [split, setSplit] = useState<string[]>(members.map((m) => m.id));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const total = Number(amount) || 0;
  const perPerson = split.length ? total / split.length : 0;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!description.trim() || !total) {
      setError('Add a description and an amount');
      return;
    }
    if (split.length === 0) {
      setError('Pick at least one person to split with');
      return;
    }

    setBusy(true);
    const res = await fetch('/api/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        description: description.trim(),
        total_amount: total,
        category,
        paid_by: paidBy,
        expense_date: date,
        split_between: split,
        split_method: 'equal',
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Could not save the expense');
      setBusy(false);
      return;
    }

    const names = split.map((id) => members.find((m) => m.id === id)?.display_name).filter(Boolean);
    setToast(`Split with ${names.join(', ')}`);
    setTimeout(() => router.push('/household/expenses'), 700);
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-slate-700">What was it</span>
          <input
            className={inputCls}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="NTUC grocery run"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Amount</span>
            <input
              className={inputCls}
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Date</span>
            <input
              type="date"
              className={inputCls}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
        </div>

        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-slate-700">Category</span>
          <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)}>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-slate-700">Paid by</span>
          <select className={inputCls} value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.display_name}
                {m.id === currentMemberId ? ' (you)' : ''}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <SplitSelector members={members} selected={split} onChange={setSplit} />
        {split.length > 0 && total > 0 && (
          <p className="mt-3 text-sm text-slate-500 tabular">
            {formatMoney(perPerson, currency)} each across {split.length}{' '}
            {split.length === 1 ? 'person' : 'people'}
          </p>
        )}
      </div>

      {error && <p className="text-sm text-rose-600">{error}</p>}
      {toast && <p className="text-sm text-paid">{toast}</p>}

      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-full bg-slate-900 px-5 py-3 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-60"
      >
        {busy ? 'Saving...' : 'Save expense'}
      </button>
    </form>
  );
}

const inputCls =
  'w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-900';
