import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './hooks/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Money categories, kept in sync with lib/categories.ts.
        rent: '#3b82f6', // blue, predictable and fixed
        utilities: '#8b5cf6', // purple, regular but variable
        expense: '#f97316', // orange, ad-hoc
        deposit: '#14b8a6', // teal, separate lifecycle
        paid: '#16a34a', // green, confirmed
        pending: '#d97706', // amber, waiting
        overdue: '#dc2626', // red, late
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
      },
      fontVariantNumeric: {
        tabular: 'tabular-nums',
      },
    },
  },
  plugins: [],
};

export default config;
