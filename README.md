# RentSplit

Rent, utilities and shared expense splitting for shared housing in Singapore. One clear breakdown a month, a PayNow QR to settle, and no more chasing a blurry screenshot around the group chat.

Built for the SG co-living reality: HDB tenant-pays-landlord setups, SP Services combined bills, PayNow person-to-person transfers, and three to six people who are all a bit awkward about money.

## What it does

- **Rent splitting** by equal share, room size, or custom amounts.
- **Utility bills** including SP Services, with optional electricity / water / gas itemisation.
- **Shared expenses** in a live feed that updates for everyone over Supabase Realtime.
- **Monthly settlement** that nets everything down to the fewest possible transfers.
- **PayNow QR** generated for every transfer, scannable by any local banking app.
- **Deposit ledger** tracking paid-in, deductions and refunds across the lease.

RentSplit never moves money. It builds the PayNow QR strings, your banking app does the rest.

## Tech stack

- Next.js 14 (App Router), TypeScript strict
- Supabase (Postgres, Auth magic link, Realtime, RLS)
- Tailwind CSS
- `qrcode` plus a hand-rolled SGQR / EMVCo string builder for PayNow
- Optional Telegram Bot API for payment reminders

## Getting started

```bash
npm install
cp .env.local.example .env.local   # fill in your Supabase keys
```

Run the SQL in `supabase/migrations/001_initial_schema.sql` against your Supabase project, then:

```bash
npm run dev
```

### Environment

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only, used to create a household and its members |
| `NEXT_PUBLIC_APP_URL` | Base URL for magic links and invite links |
| `TELEGRAM_BOT_TOKEN` | Optional, enables one-tap reminders |

## How settlement works

`lib/settlement/calculate.ts` turns a month of rent, utilities and expenses into a net balance per person (positive means they fronted cash and are owed, negative means they owe out), then runs a greedy minimum-cash-flow pass to produce the smallest set of transfers. For a normal household of three to six this is optimal and always lands at most `n - 1` transfers.

## A note on the PayNow QR

The single highest-risk piece of this app is the CRC on the PayNow string. A wrong checksum produces a QR that looks fine but fails silently in a real banking app. Always scan a generated code with an actual SG bank app before trusting it in production.

## Project layout

```
app/            App Router pages and API routes
components/     UI grouped by feature (household, expenses, utilities, settlement, deposit, layout)
hooks/          Realtime expense feed, settlement and household context
lib/            Supabase clients, PayNow builder, settlement engine, types, helpers
supabase/       SQL migration with schema, indexes and RLS
```
