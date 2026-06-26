'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { SharedExpense } from '@/lib/types';

// Live shared-expense feed for a household. Seeds from an initial server render
// then keeps itself current over Supabase Realtime, so a grocery run someone
// logs shows up on everyone's screen without a refresh.
export function useExpenseFeed(householdId: string, initial: SharedExpense[] = []) {
  const [expenses, setExpenses] = useState<SharedExpense[]>(initial);
  const [loading, setLoading] = useState(initial.length === 0);

  const fetchExpenses = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from('shared_expenses')
      .select('*')
      .eq('household_id', householdId)
      .order('expense_date', { ascending: false })
      .limit(50);
    setExpenses((data || []) as SharedExpense[]);
    setLoading(false);
  }, [householdId]);

  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel(`expenses:${householdId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'shared_expenses', filter: `household_id=eq.${householdId}` },
        (payload) => {
          const next = payload.new as SharedExpense;
          setExpenses((prev) => (prev.some((e) => e.id === next.id) ? prev : [next, ...prev]));
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'shared_expenses', filter: `household_id=eq.${householdId}` },
        (payload) => {
          setExpenses((prev) => prev.filter((e) => e.id !== (payload.old as { id: string }).id));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [householdId]);

  return { expenses, loading, refetch: fetchExpenses };
}
