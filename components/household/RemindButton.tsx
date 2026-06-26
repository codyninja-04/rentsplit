'use client';

import { useState } from 'react';

// One-tap reminder to anyone still pending. Telegram is optional, so we surface
// whatever the server tells us rather than assuming it went out.
export function RemindButton() {
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'unconfigured'>('idle');

  async function send() {
    setState('sending');
    const res = await fetch('/api/notifications/remind', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    const data = await res.json().catch(() => ({}));
    setState(data.ok ? 'done' : 'unconfigured');
  }

  if (state === 'done') {
    return <p className="text-sm text-paid">Reminder sent.</p>;
  }
  if (state === 'unconfigured') {
    return (
      <p className="text-sm text-slate-500">
        Telegram reminders are not set up yet. Add a bot token to enable one-tap nudges.
      </p>
    );
  }

  return (
    <button
      type="button"
      onClick={send}
      disabled={state === 'sending'}
      className="w-full rounded-full border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:border-slate-900 disabled:opacity-60"
    >
      {state === 'sending' ? 'Sending...' : 'Send a reminder to anyone still pending'}
    </button>
  );
}
