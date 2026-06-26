'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

interface Props {
  inviteCode: string;
  alreadySignedIn: boolean;
  alreadyMember: boolean;
}

// Handles the two states an invitee can be in: signed out (send them a magic
// link that returns to this same page) or signed in (claim membership).
export function JoinFlow({ inviteCode, alreadySignedIn, alreadyMember }: Props) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (alreadyMember) {
    return (
      <div className="mt-5">
        <p className="text-sm text-slate-600">You are already in this household.</p>
        <Link
          href="/household"
          className="mt-4 inline-block rounded-full bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-700"
        >
          Go to your overview
        </Link>
      </div>
    );
  }

  async function handleJoin() {
    setBusy(true);
    setError(null);
    const res = await fetch('/api/households/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ invite_code: inviteCode }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Could not join');
      setBusy(false);
      return;
    }
    router.push('/household');
  }

  async function handleSignIn(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const next = encodeURIComponent(`/join/${inviteCode}`);
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=${next}` },
    });
    if (error) {
      setError(error.message);
      setBusy(false);
      return;
    }
    setSent(true);
    setBusy(false);
  }

  if (alreadySignedIn) {
    return (
      <div className="mt-5">
        {error && <p className="mb-3 text-sm text-rose-600">{error}</p>}
        <button
          onClick={handleJoin}
          disabled={busy}
          className="w-full rounded-full bg-slate-900 px-5 py-3 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-60"
        >
          {busy ? 'Joining...' : 'Join this household'}
        </button>
      </div>
    );
  }

  if (sent) {
    return (
      <p className="mt-5 text-sm text-slate-600">
        Magic link sent to <strong>{email}</strong>. Tap it on this device and you will land
        back here, signed in and ready to join.
      </p>
    );
  }

  return (
    <form onSubmit={handleSignIn} className="mt-5">
      <p className="text-sm text-slate-500">Sign in to join. We will email you a magic link.</p>
      <input
        type="email"
        required
        inputMode="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@example.com"
        className="mt-3 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-900"
      />
      {error && <p className="mt-3 text-sm text-rose-600">{error}</p>}
      <button
        type="submit"
        disabled={busy}
        className="mt-4 w-full rounded-full bg-slate-900 px-5 py-3 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-60"
      >
        {busy ? 'Sending...' : 'Send magic link'}
      </button>
    </form>
  );
}
