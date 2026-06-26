'use client';

import { createContext, useContext } from 'react';
import type { Household, HouseholdMember } from '@/lib/types';

// Lightweight client-side household context. Server components resolve the
// session and pass the household and member down, then any client component
// inside the tree can read it without re-fetching.
export interface HouseholdContextValue {
  household: Household;
  member: HouseholdMember;
  members: HouseholdMember[];
}

export const HouseholdContext = createContext<HouseholdContextValue | null>(null);

export function useHousehold(): HouseholdContextValue {
  const ctx = useContext(HouseholdContext);
  if (!ctx) {
    throw new Error('useHousehold must be used inside a HouseholdContext provider');
  }
  return ctx;
}
