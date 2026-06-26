// Small formatting helpers used across the money-facing UI.

export function formatMoney(amount: number, currency = 'SGD'): string {
  return new Intl.NumberFormat('en-SG', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/** "$680.00" without the currency code prefix, for big hero numbers. */
export function formatAmount(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

/** First-of-month YYYY-MM-DD for a given date, in local terms. */
export function firstOfMonth(date = new Date()): string {
  const y = date.getFullYear();
  const m = (date.getMonth() + 1).toString().padStart(2, '0');
  return `${y}-${m}-01`;
}

/** "November 2025" from a YYYY-MM-DD first-of-month string. */
export function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number);
  const date = new Date(Date.UTC(y, (m || 1) - 1, 1));
  return date.toLocaleDateString('en-SG', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** "1 Dec" style short date, used for due dates. */
export function shortDate(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString('en-SG', { day: 'numeric', month: 'short' });
}
