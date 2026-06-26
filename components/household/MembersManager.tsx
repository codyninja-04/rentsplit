'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { HouseholdMember } from '@/lib/types';

interface Props {
  members: HouseholdMember[];
  isAdmin: boolean;
  currentMemberId: string;
  inviteLink: string;
  inviteCode: string;
}

export function MembersManager({ members, isAdmin, currentMemberId, inviteLink, inviteCode }: Props) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard may be blocked, the link is shown anyway */
    }
  }

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError('A name is required');
      return;
    }
    setBusy(true);
    const res = await fetch('/api/members', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ display_name: name.trim(), email: email.trim() || undefined }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Could not add member');
      setBusy(false);
      return;
    }
    setName('');
    setEmail('');
    setAdding(false);
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <p className="text-sm font-medium text-slate-700">Invite link</p>
        <p className="mt-1 break-all rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
          {inviteLink}
        </p>
        <div className="mt-3 flex items-center gap-3">
          <button
            onClick={copy}
            className="rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
          >
            {copied ? 'Copied' : 'Copy link'}
          </button>
          <span className="text-xs text-slate-400">
            or share the code <span className="font-mono">{inviteCode}</span>
          </span>
        </div>
      </div>

      <ul className="overflow-hidden rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
        {members.map((m) => (
          <li key={m.id} className="flex items-center justify-between px-4 py-3.5">
            <div>
              <p className="text-[15px] font-medium">
                {m.display_name}
                {m.id === currentMemberId && <span className="ml-2 text-xs text-slate-400">you</span>}
              </p>
              <p className="text-xs text-slate-500">
                {m.is_admin ? 'Admin · ' : ''}
                {m.invite_accepted ? 'Joined' : 'Invite pending'}
                {m.paynow_value ? ' · PayNow set' : ' · no PayNow yet'}
              </p>
            </div>
            {!m.is_active && <span className="text-xs text-slate-400">inactive</span>}
          </li>
        ))}
      </ul>

      {isAdmin && (
        <div>
          {adding ? (
            <form onSubmit={add} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
              <input
                className={inputCls}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Name"
              />
              <input
                className={inputCls}
                inputMode="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email (optional)"
              />
              {error && <p className="text-sm text-rose-600">{error}</p>}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAdding(false)}
                  className="flex-1 rounded-full border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="flex-1 rounded-full bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-60"
                >
                  {busy ? 'Adding...' : 'Add member'}
                </button>
              </div>
            </form>
          ) : (
            <button
              onClick={() => setAdding(true)}
              className="w-full rounded-full border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:border-slate-900"
            >
              Add a housemate
            </button>
          )}
        </div>
      )}
    </div>
  );
}

const inputCls =
  'w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-900';
