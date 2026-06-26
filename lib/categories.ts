import type { ExpenseCategory } from '@/lib/types';

// Expense categories with the label and dot colour the feed uses. Kept in one
// place so the AddExpenseForm and ExpenseCard never drift apart.
export const EXPENSE_CATEGORIES: { value: ExpenseCategory; label: string; color: string }[] = [
  { value: 'groceries', label: 'Groceries', color: '#16a34a' },
  { value: 'household_supplies', label: 'Household supplies', color: '#0ea5e9' },
  { value: 'cleaning', label: 'Cleaning', color: '#8b5cf6' },
  { value: 'maintenance', label: 'Maintenance', color: '#f97316' },
  { value: 'entertainment', label: 'Entertainment', color: '#ec4899' },
  { value: 'other', label: 'Other', color: '#64748b' },
];

export function categoryMeta(category: ExpenseCategory | null) {
  return EXPENSE_CATEGORIES.find((c) => c.value === category) ?? EXPENSE_CATEGORIES[5];
}

export const BILL_TYPES: { value: string; label: string }[] = [
  { value: 'sp_services', label: 'SP Services (electricity, water, gas)' },
  { value: 'internet', label: 'Internet / broadband' },
  { value: 'gas_separate', label: 'Town gas (separate)' },
  { value: 'other', label: 'Other utility' },
];

export function billTypeLabel(value: string): string {
  return BILL_TYPES.find((b) => b.value === value)?.label ?? value;
}
