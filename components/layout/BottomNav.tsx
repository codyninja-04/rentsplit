'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const items = [
  { href: '/household', label: 'Home', icon: HomeIcon },
  { href: '/household/expenses', label: 'Expenses', icon: ReceiptIcon },
  { href: '/household/utilities', label: 'Bills', icon: BoltIcon },
  { href: '/household/settle', label: 'Settle', icon: SwapIcon },
  { href: '/settings', label: 'You', icon: UserIcon },
];

// Mobile-only bottom navigation. The five things a housemate actually opens.
export function BottomNav({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  void isAdmin; // same tabs for everyone, admin-only actions live inside pages

  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur md:hidden">
      <ul className="mx-auto flex max-w-lg">
        {items.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] ${
                  active ? 'text-slate-900' : 'text-slate-400'
                }`}
              >
                <Icon active={active} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function base(active: boolean) {
  return `h-5 w-5 ${active ? 'stroke-slate-900' : 'stroke-slate-400'}`;
}

function HomeIcon({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.8" className={base(active)}>
      <path d="M3 10.5 12 4l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
    </svg>
  );
}
function ReceiptIcon({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.8" className={base(active)}>
      <path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6" />
    </svg>
  );
}
function BoltIcon({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.8" className={base(active)}>
      <path d="M13 2 4 14h6l-1 8 9-12h-6z" />
    </svg>
  );
}
function SwapIcon({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.8" className={base(active)}>
      <path d="M7 7h11l-3-3M17 17H6l3 3" />
    </svg>
  );
}
function UserIcon({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.8" className={base(active)}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </svg>
  );
}
