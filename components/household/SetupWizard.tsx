'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { formatMoney } from '@/lib/format';
import type { SplitMethod } from '@/lib/types';

interface Housemate {
  display_name: string;
  email: string;
  room_label: string;
  room_sqft: string;
  rent_amount_fixed: string;
}

const blankMate = (): Housemate => ({
  display_name: '',
  email: '',
  room_label: '',
  room_sqft: '',
  rent_amount_fixed: '',
});

// Four-step household setup. Target is under five minutes, so every field that
// can wait (lease dates, room sizes) is optional and nothing blocks step one.
export function SetupWizard() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [monthlyRent, setMonthlyRent] = useState('');
  const [leaseStart, setLeaseStart] = useState('');
  const [leaseEnd, setLeaseEnd] = useState('');
  const [splitMethod, setSplitMethod] = useState<SplitMethod>('equal');
  const [adminName, setAdminName] = useState('');
  const [mates, setMates] = useState<Housemate[]>([blankMate()]);

  const rent = Number(monthlyRent) || 0;
  const totalPeople = mates.filter((m) => m.display_name.trim()).length + 1; // + admin

  // Live preview for the room-size split so the admin sees percentages form.
  const roomPreview = useMemo(() => {
    if (splitMethod !== 'by_room') return [];
    const named = mates.filter((m) => m.display_name.trim());
    const sqfts = named.map((m) => Number(m.room_sqft) || 0);
    const totalSqft = sqfts.reduce((a, b) => a + b, 0);
    if (totalSqft === 0) return [];
    return named.map((m, i) => ({
      name: m.display_name,
      pct: (sqfts[i] / totalSqft) * 100,
      amount: (sqfts[i] / totalSqft) * rent,
    }));
  }, [splitMethod, mates, rent]);

  function updateMate(i: number, patch: Partial<Housemate>) {
    setMates((prev) => prev.map((m, idx) => (idx === i ? { ...m, ...patch } : m)));
  }

  async function submit() {
    setSubmitting(true);
    setError(null);

    // Convert sqft into rent_share_percentage for by_room.
    const namedMates = mates.filter((m) => m.display_name.trim());
    const totalSqft = namedMates.reduce((a, m) => a + (Number(m.room_sqft) || 0), 0);

    const members = namedMates.map((m) => {
      const sqft = Number(m.room_sqft) || 0;
      return {
        display_name: m.display_name.trim(),
        email: m.email.trim() || undefined,
        room_label: m.room_label.trim() || undefined,
        room_sqft: sqft || undefined,
        rent_amount_fixed:
          splitMethod === 'custom' && m.rent_amount_fixed
            ? Number(m.rent_amount_fixed)
            : undefined,
        rent_share_percentage:
          splitMethod === 'by_room' && totalSqft > 0 ? (sqft / totalSqft) * 100 : undefined,
      };
    });

    const res = await fetch('/api/households', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        address: address || undefined,
        monthly_rent: rent,
        lease_start: leaseStart || undefined,
        lease_end: leaseEnd || undefined,
        split_method: splitMethod,
        admin_display_name: adminName || 'Me',
        members,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Could not create the household');
      setSubmitting(false);
      return;
    }
    router.push('/household');
    router.refresh();
  }

  return (
    <div>
      <header className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Step {step} of 4
        </p>
        <div className="mt-2 flex gap-1.5">
          {[1, 2, 3, 4].map((n) => (
            <span
              key={n}
              className={`h-1.5 flex-1 rounded-full ${n <= step ? 'bg-slate-900' : 'bg-slate-200'}`}
            />
          ))}
        </div>
      </header>

      {step === 1 && (
        <Card title="Household basics">
          <Field label="Flat name">
            <input
              className={inputCls}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Tiong Bahru Flat"
            />
          </Field>
          <Field label="Monthly rent (SGD)">
            <input
              className={inputCls}
              inputMode="decimal"
              value={monthlyRent}
              onChange={(e) => setMonthlyRent(e.target.value)}
              placeholder="2800"
            />
          </Field>
          <Field label="Address (optional)">
            <input
              className={inputCls}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Blk 55 Tiong Bahru Rd"
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Lease start (optional)">
              <input
                type="date"
                className={inputCls}
                value={leaseStart}
                onChange={(e) => setLeaseStart(e.target.value)}
              />
            </Field>
            <Field label="Lease end (optional)">
              <input
                type="date"
                className={inputCls}
                value={leaseEnd}
                onChange={(e) => setLeaseEnd(e.target.value)}
              />
            </Field>
          </div>
        </Card>
      )}

      {step === 2 && (
        <Card title="How to split rent">
          <div className="space-y-2">
            <Choice
              active={splitMethod === 'equal'}
              onClick={() => setSplitMethod('equal')}
              title="Equal"
              desc={
                rent && totalPeople
                  ? `${formatMoney(rent / totalPeople)} each across ${totalPeople} people`
                  : 'Everyone pays the same'
              }
            />
            <Choice
              active={splitMethod === 'by_room'}
              onClick={() => setSplitMethod('by_room')}
              title="By room size"
              desc="Bigger room, bigger share. Enter square footage on the next step."
            />
            <Choice
              active={splitMethod === 'custom'}
              onClick={() => setSplitMethod('custom')}
              title="Custom amounts"
              desc="Set a fixed dollar amount per person."
            />
          </div>

          <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2.5 text-xs text-amber-800">
            If any housemate is an expat, check whether your tenancy agreement has a diplomatic
            clause. It allows early termination if they have to leave Singapore, which affects how
            the deposit is handled later.
          </p>
        </Card>
      )}

      {step === 3 && (
        <Card title="Add housemates">
          <p className="-mt-2 mb-4 text-sm text-slate-500">
            Add everyone except yourself. You can share the invite link after.
          </p>
          <Field label="Your name">
            <input
              className={inputCls}
              value={adminName}
              onChange={(e) => setAdminName(e.target.value)}
              placeholder="Wei Jun"
            />
          </Field>

          <div className="mt-2 space-y-4">
            {mates.map((mate, i) => (
              <div key={i} className="rounded-xl border border-slate-200 p-3">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    className={inputCls}
                    value={mate.display_name}
                    onChange={(e) => updateMate(i, { display_name: e.target.value })}
                    placeholder="Name"
                  />
                  <input
                    className={inputCls}
                    inputMode="email"
                    value={mate.email}
                    onChange={(e) => updateMate(i, { email: e.target.value })}
                    placeholder="email (optional)"
                  />
                </div>
                {splitMethod === 'by_room' && (
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <input
                      className={inputCls}
                      value={mate.room_label}
                      onChange={(e) => updateMate(i, { room_label: e.target.value })}
                      placeholder="Room (e.g. Master)"
                    />
                    <input
                      className={inputCls}
                      inputMode="numeric"
                      value={mate.room_sqft}
                      onChange={(e) => updateMate(i, { room_sqft: e.target.value })}
                      placeholder="sqft"
                    />
                  </div>
                )}
                {splitMethod === 'custom' && (
                  <input
                    className={`${inputCls} mt-2`}
                    inputMode="decimal"
                    value={mate.rent_amount_fixed}
                    onChange={(e) => updateMate(i, { rent_amount_fixed: e.target.value })}
                    placeholder="Their rent amount"
                  />
                )}
                {mates.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setMates((prev) => prev.filter((_, idx) => idx !== i))}
                    className="mt-2 text-xs text-rose-600"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setMates((prev) => [...prev, blankMate()])}
            className="mt-3 text-sm font-medium text-slate-700 hover:text-slate-900"
          >
            + Add another housemate
          </button>

          {roomPreview.length > 0 && (
            <div className="mt-4 rounded-xl bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Preview
              </p>
              <ul className="mt-2 space-y-1 text-sm">
                {roomPreview.map((r) => (
                  <li key={r.name} className="flex justify-between tabular">
                    <span>{r.name}</span>
                    <span className="text-slate-500">
                      {r.pct.toFixed(0)}% · {formatMoney(r.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      )}

      {step === 4 && (
        <Card title="Ready to go">
          <p className="-mt-2 text-sm text-slate-600">
            We will create <strong>{name || 'your household'}</strong> with {totalPeople} people and
            rent of {formatMoney(rent)} a month, split {splitMethod.replace('_', ' ')}. You can share
            the invite link from the Members page right after.
          </p>
          {error && <p className="mt-4 text-sm text-rose-600">{error}</p>}
        </Card>
      )}

      <div className="mt-6 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setStep((s) => Math.max(1, s - 1))}
          disabled={step === 1}
          className="text-sm font-medium text-slate-500 disabled:opacity-0"
        >
          Back
        </button>
        {step < 4 ? (
          <button
            type="button"
            onClick={() => setStep((s) => s + 1)}
            disabled={step === 1 && (!name.trim() || !rent)}
            className="rounded-full bg-slate-900 px-6 py-2.5 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
          >
            Continue
          </button>
        ) : (
          <button
            type="button"
            onClick={submit}
            disabled={submitting}
            className="rounded-full bg-slate-900 px-6 py-2.5 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-60"
          >
            {submitting ? 'Creating...' : 'Create household'}
          </button>
        )}
      </div>
    </div>
  );
}

const inputCls =
  'w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-900';

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <h1 className="mb-4 text-lg font-semibold">{title}</h1>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>
      {children}
    </label>
  );
}

function Choice({
  active,
  onClick,
  title,
  desc,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  desc: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full rounded-xl border px-4 py-3 text-left ${
        active ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      <span className="block text-sm font-medium">{title}</span>
      <span className={`block text-xs ${active ? 'text-slate-300' : 'text-slate-500'}`}>{desc}</span>
    </button>
  );
}
