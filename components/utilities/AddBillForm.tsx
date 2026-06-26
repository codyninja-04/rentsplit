'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { BILL_TYPES } from '@/lib/categories';

interface Props {
  currency: string;
  defaultMonth: string; // YYYY-MM-01
}

export function AddBillForm({ defaultMonth }: Props) {
  const router = useRouter();
  const [billType, setBillType] = useState('sp_services');
  const [month, setMonth] = useState(defaultMonth.slice(0, 7)); // YYYY-MM for the month input
  const [total, setTotal] = useState('');
  const [electricity, setElectricity] = useState('');
  const [water, setWater] = useState('');
  const [gas, setGas] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSp = billType === 'sp_services';

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const amount = Number(total) || 0;
    if (!amount) {
      setError('Enter the total amount');
      return;
    }

    setBusy(true);
    const res = await fetch('/api/utilities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bill_type: billType,
        billing_month: `${month}-01`,
        total_amount: amount,
        electricity_amount: isSp && electricity ? Number(electricity) : undefined,
        water_amount: isSp && water ? Number(water) : undefined,
        gas_amount: isSp && gas ? Number(gas) : undefined,
        notes: notes.trim() || undefined,
        split_equally: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Could not save the bill');
      setBusy(false);
      return;
    }
    router.push('/household/utilities');
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-slate-700">Bill type</span>
          <select className={inputCls} value={billType} onChange={(e) => setBillType(e.target.value)}>
            {BILL_TYPES.map((b) => (
              <option key={b.value} value={b.value}>
                {b.label}
              </option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Billing month</span>
            <input type="month" className={inputCls} value={month} onChange={(e) => setMonth(e.target.value)} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Total amount</span>
            <input
              className={inputCls}
              inputMode="decimal"
              value={total}
              onChange={(e) => setTotal(e.target.value)}
              placeholder="0.00"
            />
          </label>
        </div>
      </div>

      {isSp && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="mb-3 text-sm font-medium text-slate-700">
            SP Services breakdown <span className="font-normal text-slate-400">(optional)</span>
          </p>
          <p className="-mt-2 mb-3 text-xs text-slate-500">
            SP combines electricity, water and gas on one invoice. Enter the sub-items if you want
            them itemised, the split still uses the total.
          </p>
          <div className="grid grid-cols-3 gap-3">
            <SubItem label="Electricity" value={electricity} onChange={setElectricity} />
            <SubItem label="Water" value={water} onChange={setWater} />
            <SubItem label="Gas" value={gas} onChange={setGas} />
          </div>
        </div>
      )}

      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-slate-700">Notes (optional)</span>
        <input
          className={inputCls}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Higher this cycle, aircon ran a lot"
        />
      </label>

      {error && <p className="text-sm text-rose-600">{error}</p>}

      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-full bg-slate-900 px-5 py-3 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-60"
      >
        {busy ? 'Saving...' : 'Save bill'}
      </button>
    </form>
  );
}

function SubItem({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-slate-500">{label}</span>
      <input
        className={inputCls}
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="0.00"
      />
    </label>
  );
}

const inputCls =
  'w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-900';
