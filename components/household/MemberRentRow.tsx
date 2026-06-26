'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { HouseholdMember, SplitMethod } from '@/lib/types';
import { formatMoney } from '@/lib/format';

interface Props {
  member: HouseholdMember;
  share: number; // computed dollar share for this member
  splitMethod: SplitMethod;
  currency: string;
  editable: boolean;
}

// One member's rent line. For equal splits it is read-only. For custom splits an
// admin can set a fixed dollar amount inline, which saves straight to the member.
export function MemberRentRow({ member, share, splitMethod, currency, editable }: Props) {
  const router = useRouter();
  const [value, setValue] = useState(member.rent_amount_fixed?.toString() ?? '');
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    await fetch(`/api/members/${member.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rent_amount_fixed: value ? Number(value) : null }),
    });
    setSaving(false);
    router.refresh();
  }

  return (
    <div className="flex items-center justify-between px-4 py-3.5">
      <div>
        <p className="text-[15px] font-medium">{member.display_name}</p>
        <p className="text-xs text-slate-500">
          {member.room_label || 'No room set'}
          {member.room_sqft ? ` · ${member.room_sqft} sqft` : ''}
        </p>
      </div>

      {editable && splitMethod === 'custom' ? (
        <div className="flex items-center gap-2">
          <input
            inputMode="decimal"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onBlur={save}
            placeholder="0.00"
            className="w-24 rounded-lg border border-slate-200 px-2 py-1.5 text-right text-sm outline-none focus:border-slate-900 tabular"
          />
          {saving && <span className="text-xs text-slate-400">...</span>}
        </div>
      ) : (
        <span className="text-sm font-semibold tabular">{formatMoney(share, currency)}</span>
      )}
    </div>
  );
}
