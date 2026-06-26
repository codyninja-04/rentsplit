'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const links = [
  { href: '/household', label: 'Overview' },
  { href: '/household/expenses', label: 'Shared expenses' },
  { href: '/household/utilities', label: 'Utility bills' },
  { href: '/household/settle', label: 'Settlement' },
  { href: '/household/rent', label: 'Rent split' },
  { href: '/household/deposit', label: 'Deposit ledger' },
  { href: '/household/members', label: 'Members' },
  { href: '/settings', label: 'Settings' },
];

// Desktop-only sidebar. Hidden on mobile where the bottom nav takes over.
export function Sidebar({ householdName, isAdmin }: { householdName: string; isAdmin: boolean }) {
  const pathname = usePathname();

  return (
    <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white px-4 py-6 md:block">
      <div className="px-2">
        <Link href="/household" className="text-lg font-bold tracking-tight">
          RentSplit
        </Link>
        <p className="mt-1 truncate text-sm text-slate-500">{householdName}</p>
        {isAdmin && (
          <span className="mt-2 inline-block rounded-full bg-slate-900 px-2 py-0.5 text-[11px] font-medium text-white">
            Admin
          </span>
        )}
      </div>

      <nav className="mt-6 space-y-1">
        {links.map((link) => {
          const active =
            pathname === link.href ||
            (link.href !== '/household' && pathname.startsWith(`${link.href}/`));
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`block rounded-xl px-3 py-2 text-sm ${
                active ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
