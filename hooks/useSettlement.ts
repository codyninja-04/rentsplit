'use client';

import { useState } from 'react';
import type { MonthlySettlement } from '@/lib/types';

// Drives the settlement page: ask the server to (re)calculate the month, then
// confirm individual transfers as they get paid. All the heavy arithmetic runs
// server-side so the page never blocks on a calculation.
export function useSettlement(initial: MonthlySettlement | null) {
  const [settlement, setSettlement] = useState<MonthlySettlement | null>(initial);
  const [calculating, setCalculating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate(month?: string) {
    setCalculating(true);
    setError(null);
    const res = await fetch('/api/settle/calculate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ month }),
    });
    const data = await res.json();
    setCalculating(false);
    if (!res.ok) {
      setError(data.error || 'Could not generate the settlement');
      return;
    }
    setSettlement(data.settlement as MonthlySettlement);
  }

  async function confirmTransfer(from: string, to: string) {
    if (!settlement) return;
    // Optimistically mark it paid so the tap feels instant.
    setSettlement((prev) =>
      prev
        ? { ...prev, payments_confirmed: { ...prev.payments_confirmed, [`${from}:${to}`]: true } }
        : prev
    );
    const res = await fetch('/api/settle/confirm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ settlement_id: settlement.id, from, to }),
    });
    const data = await res.json();
    if (res.ok) setSettlement(data.settlement as MonthlySettlement);
  }

  return { settlement, calculating, error, generate, confirmTransfer };
}
