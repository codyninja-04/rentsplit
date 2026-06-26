// Domain types shared across the app. These mirror the database rows but are
// the shape the UI and settlement engine actually reason about.

export type SplitMethod = 'equal' | 'by_room' | 'custom';
export type UtilitySplitMethod = 'equal' | 'by_room' | 'weighted';
export type PayNowType = 'phone' | 'nric' | 'uen';
export type BillType = 'sp_services' | 'internet' | 'gas_separate' | 'other';
export type ExpenseCategory =
  | 'groceries'
  | 'household_supplies'
  | 'cleaning'
  | 'maintenance'
  | 'entertainment'
  | 'other';
export type SettlementStatus = 'draft' | 'active' | 'settled';
export type DepositEntryType = 'paid_in' | 'deduction' | 'refund_partial' | 'refund_full';

export interface Household {
  id: string;
  created_at: string;
  name: string;
  address: string | null;
  lease_start: string | null;
  lease_end: string | null;
  monthly_rent: number;
  admin_id: string | null;
  invite_code: string;
  currency: string;
  split_method: SplitMethod;
  utility_split_method: UtilitySplitMethod;
}

export interface HouseholdMember {
  id: string;
  household_id: string;
  user_id: string | null;
  display_name: string;
  email: string | null;
  phone: string | null;
  paynow_type: PayNowType | null;
  paynow_value: string | null;
  room_label: string | null;
  room_sqft: number | null;
  rent_share_percentage: number | null;
  rent_amount_fixed: number | null;
  is_active: boolean;
  is_admin: boolean;
  invite_accepted: boolean;
  telegram_chat_id: string | null;
}

export interface UtilityBill {
  id: string;
  household_id: string;
  added_by: string;
  created_at: string;
  billing_month: string;
  bill_type: BillType;
  billing_period_start: string | null;
  billing_period_end: string | null;
  total_amount: number;
  electricity_amount: number | null;
  water_amount: number | null;
  gas_amount: number | null;
  receipt_url: string | null;
  notes: string | null;
  split_equally: boolean;
  custom_split: Record<string, number> | null;
}

export interface SharedExpense {
  id: string;
  household_id: string;
  paid_by: string;
  created_at: string;
  expense_date: string;
  description: string;
  category: ExpenseCategory | null;
  total_amount: number;
  split_between: string[];
  split_method: 'equal' | 'custom';
  custom_split: Record<string, number> | null;
  receipt_url: string | null;
  notes: string | null;
  // computed for display
  per_person_amount?: number;
}

export interface Transfer {
  from: string; // member id
  to: string; // member id
  amount: number;
  paynow_value: string | null; // for QR generation
  description: string; // e.g. "Rent + utilities share for November"
}

export interface MemberBalance {
  owes_total: number;
  owed_total: number;
  net: number; // positive = owed money back, negative = owes money
}

export interface MonthlySettlement {
  id: string;
  household_id: string;
  settlement_month: string;
  status: SettlementStatus;
  member_balances: Record<string, MemberBalance>;
  transfer_list: Transfer[];
  total_rent: number;
  total_utilities: number;
  total_shared_expenses: number;
  payments_confirmed: Record<string, boolean>;
}

export interface DepositEntry {
  id: string;
  household_id: string;
  member_id: string;
  entry_date: string;
  entry_type: DepositEntryType;
  amount: number;
  description: string | null;
  receipt_url: string | null;
  authorized_by: string | null;
}
