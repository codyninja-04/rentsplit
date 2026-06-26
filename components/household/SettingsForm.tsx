'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { HouseholdMember, PayNowType } from '@/lib/types';

interface Props {
  member: HouseholdMember;
  email: string | null;
  householdName: string;
}

export function SettingsForm({ member, email, householdName }: Props) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(member.display_name);
  const [phone, setPhone] = useState(member.phone ?? '');
  const [paynowType, setPaynowType] = useState<PayNowType>(member.paynow_type ?? 'phone');
  const [paynowValue, setPaynowValue] = useState(member.paynow_value ?? '');
  const [telegram, setTelegram] = useState(member.telegram_chat_id ?? '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);
    const res = await fetch(`/api/members/${member.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        display_name: displayName.trim(),
        phone: phone.trim() || null,
        paynow_type: paynowType,
        paynow_value: paynowValue.trim() || null,
        telegram_chat_id: telegram.trim() || null,
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(data.error || 'Could not save');
      return;
    }
    setSaved(true);
    router.refresh();
  }

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/');
    router.refresh();
  }

  const placeholder =
    paynowType === 'phone' ? '+6591234567' : paynowType === 'nric' ? 'S1234567A' : '201234567W';

  return (
    <div className="space-y-5">
      <form onSubmit={save} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-slate-700">Display name</span>
          <input className={inputCls} value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-slate-700">Phone (optional)</span>
          <input
            className={inputCls}
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+65..."
          />
        </label>

        <div className="border-t border-slate-100 pt-3">
          <p className="mb-2 text-sm font-medium text-slate-700">PayNow</p>
          <div className="grid grid-cols-3 gap-2">
            {(['phone', 'nric', 'uen'] as PayNowType[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setPaynowType(t)}
                className={`rounded-xl border px-3 py-2 text-sm capitalize ${
                  paynowType === t ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 text-slate-600'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <input
            className={`${inputCls} mt-2`}
            value={paynowValue}
            onChange={(e) => setPaynowValue(e.target.value)}
            placeholder={placeholder}
          />
        </div>

        <label className="block border-t border-slate-100 pt-3">
          <span className="mb-1.5 block text-sm font-medium text-slate-700">
            Telegram chat ID (optional)
          </span>
          <input
            className={inputCls}
            value={telegram}
            onChange={(e) => setTelegram(e.target.value)}
            placeholder="For payment reminders"
          />
        </label>

        {error && <p className="text-sm text-rose-600">{error}</p>}
        {saved && <p className="text-sm text-paid">Saved.</p>}

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-full bg-slate-900 px-5 py-3 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save details'}
        </button>
      </form>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <p className="text-sm text-slate-500">
          Signed in{email ? ` as ${email}` : ''} · {householdName}
        </p>
        <button
          onClick={signOut}
          className="mt-3 text-sm font-medium text-rose-600 hover:text-rose-700"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}

const inputCls =
  'w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-900';
