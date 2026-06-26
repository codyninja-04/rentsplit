-- 001_initial_schema.sql
-- RentSplit core schema: households, members, utility bills, shared expenses,
-- monthly settlements and the deposit ledger, plus RLS so a member can only
-- ever read the household they belong to.

create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

create table households (
  id uuid primary key default uuid_generate_v4(),
  created_at timestamptz default now(),
  name text not null,                    -- e.g. "Tiong Bahru Flat"
  address text,
  lease_start date,
  lease_end date,
  monthly_rent numeric not null,
  admin_id uuid references auth.users(id),
  invite_code text unique not null default encode(gen_random_bytes(8), 'hex'),
  currency text default 'SGD',
  -- Settings
  split_method text default 'equal' check (split_method in ('equal', 'by_room', 'custom')),
  -- For SP Services: split electricity + water + gas individually or as one
  utility_split_method text default 'equal' check (utility_split_method in ('equal', 'by_room', 'weighted'))
);

create table household_members (
  id uuid primary key default uuid_generate_v4(),
  household_id uuid not null references households(id) on delete cascade,
  user_id uuid references auth.users(id),  -- null until invite accepted
  display_name text not null,
  email text,
  phone text,
  -- PayNow details for generating QR codes
  paynow_type text check (paynow_type in ('phone', 'nric', 'uen')),
  paynow_value text,                  -- the actual phone number / NRIC / UEN
  -- Room details for room-based splitting
  room_label text,                    -- e.g. "Master Bedroom", "Common Room"
  room_sqft integer,
  rent_share_percentage numeric,      -- computed from sqft OR custom-set
  rent_amount_fixed numeric,          -- overrides percentage if set
  -- Status
  is_active boolean default true,
  is_admin boolean default false,
  joined_at timestamptz,
  invited_at timestamptz default now(),
  invite_accepted boolean default false,
  -- Telegram (optional, for reminders)
  telegram_chat_id text,
  created_at timestamptz default now(),
  unique(household_id, user_id)
);

create table utility_bills (
  id uuid primary key default uuid_generate_v4(),
  household_id uuid not null references households(id) on delete cascade,
  added_by uuid not null references household_members(id),
  created_at timestamptz default now(),
  -- Bill details
  bill_type text not null check (bill_type in ('sp_services', 'internet', 'gas_separate', 'other')),
  billing_month date not null,        -- first of the billing month
  billing_period_start date,
  billing_period_end date,
  total_amount numeric not null,
  -- SP Services breakdown (optional, if admin wants to show itemized)
  electricity_amount numeric,
  water_amount numeric,
  gas_amount numeric,
  -- Receipt
  receipt_url text,                   -- Supabase Storage path (optional)
  notes text,
  -- Split config
  split_equally boolean default true,
  custom_split jsonb                  -- { member_id: percentage } if not equal
);

create table shared_expenses (
  id uuid primary key default uuid_generate_v4(),
  household_id uuid not null references households(id) on delete cascade,
  paid_by uuid not null references household_members(id),
  created_at timestamptz default now(),
  expense_date date not null default current_date,
  -- Expense details
  description text not null,
  category text check (category in ('groceries', 'household_supplies', 'cleaning', 'maintenance', 'entertainment', 'other')),
  total_amount numeric not null,
  -- Who splits this
  split_between uuid[] not null,      -- array of household_member IDs
  split_method text default 'equal' check (split_method in ('equal', 'custom')),
  custom_split jsonb,                 -- { member_id: amount } for unequal splits
  -- Receipt
  receipt_url text,
  notes text
);

create table monthly_settlements (
  id uuid primary key default uuid_generate_v4(),
  household_id uuid not null references households(id) on delete cascade,
  settlement_month date not null,     -- first of the month being settled
  created_at timestamptz default now(),
  finalized_at timestamptz,
  status text default 'draft' check (status in ('draft', 'active', 'settled')),
  -- Computed balances stored here
  member_balances jsonb not null,     -- { member_id: { owes_total, owed_total, net } }
  transfer_list jsonb not null,       -- [{ from, to, amount, paynow_value }]
  -- Totals
  total_rent numeric not null,
  total_utilities numeric default 0,
  total_shared_expenses numeric default 0,
  -- Payment tracking
  payments_confirmed jsonb default '{}'::jsonb,  -- { "from:to": true } when confirmed
  unique(household_id, settlement_month)
);

create table deposit_ledger (
  id uuid primary key default uuid_generate_v4(),
  household_id uuid not null references households(id) on delete cascade,
  member_id uuid not null references household_members(id),
  created_at timestamptz default now(),
  entry_date date not null,
  entry_type text not null check (entry_type in ('paid_in', 'deduction', 'refund_partial', 'refund_full')),
  amount numeric not null,
  description text,
  receipt_url text,
  -- For deductions: who authorized it
  authorized_by uuid references household_members(id)
);

-- Indexes
create index idx_members_household on household_members(household_id, is_active);
create index idx_utilities_household_month on utility_bills(household_id, billing_month desc);
create index idx_expenses_household on shared_expenses(household_id, expense_date desc);
create index idx_settlements_household on monthly_settlements(household_id, settlement_month desc);
create index idx_deposit_household on deposit_ledger(household_id, member_id);

-- RLS: members can see all data for their household
alter table households enable row level security;
alter table household_members enable row level security;
alter table utility_bills enable row level security;
alter table shared_expenses enable row level security;
alter table monthly_settlements enable row level security;
alter table deposit_ledger enable row level security;

-- Helper: is the current user an active member of this household?
create or replace function is_household_member(household_uuid uuid)
returns boolean as $$
  select exists (
    select 1 from household_members
    where household_id = household_uuid
      and user_id = auth.uid()
      and is_active = true
  );
$$ language sql security definer;

-- Helper: is the current user an active admin of this household?
create or replace function is_household_admin(household_uuid uuid)
returns boolean as $$
  select exists (
    select 1 from household_members
    where household_id = household_uuid
      and user_id = auth.uid()
      and is_admin = true
      and is_active = true
  );
$$ language sql security definer;

create policy "household_member_access" on households
  for select using (is_household_member(id));

create policy "members_see_household_members" on household_members
  for select using (is_household_member(household_id));

create policy "members_see_utilities" on utility_bills
  for select using (is_household_member(household_id));

create policy "members_add_utilities" on utility_bills
  for insert with check (is_household_member(household_id));

create policy "members_manage_expenses" on shared_expenses
  for all using (is_household_member(household_id));

create policy "members_see_settlements" on monthly_settlements
  for select using (is_household_member(household_id));

create policy "members_see_deposit" on deposit_ledger
  for select using (is_household_member(household_id));

-- Only admins can finalize settlements and edit deposit entries
create policy "admin_manage_settlements" on monthly_settlements
  for all using (is_household_admin(household_id));

create policy "admin_manage_deposit" on deposit_ledger
  for all using (is_household_admin(household_id));
