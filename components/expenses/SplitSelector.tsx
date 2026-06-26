'use client';

import type { HouseholdMember } from '@/lib/types';

interface Props {
  members: HouseholdMember[];
  selected: string[];
  onChange: (ids: string[]) => void;
}

// Pick who an expense is split between. Defaults to everyone, but the late-night
// supper that only three people were on can be trimmed down here.
export function SplitSelector({ members, selected, onChange }: Props) {
  function toggle(id: string) {
    onChange(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]);
  }

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm font-medium text-slate-700">Split between</span>
        <button
          type="button"
          onClick={() => onChange(members.map((m) => m.id))}
          className="text-xs font-medium text-slate-500 hover:text-slate-900"
        >
          Select everyone
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {members.map((m) => {
          const on = selected.includes(m.id);
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => toggle(m.id)}
              className={`rounded-full border px-3 py-1.5 text-sm ${
                on ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 text-slate-600'
              }`}
            >
              {m.display_name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
