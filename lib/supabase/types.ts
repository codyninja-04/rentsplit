// Hand-written to mirror supabase/migrations/001_initial_schema.sql.
// Regenerate with `npx supabase gen types typescript` once your project is live
// if you change the schema. This file is the single source of DB shape truth.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      households: {
        Row: {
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
          split_method: 'equal' | 'by_room' | 'custom';
          utility_split_method: 'equal' | 'by_room' | 'weighted';
        };
        Insert: {
          id?: string;
          created_at?: string;
          name: string;
          address?: string | null;
          lease_start?: string | null;
          lease_end?: string | null;
          monthly_rent: number;
          admin_id?: string | null;
          invite_code?: string;
          currency?: string;
          split_method?: 'equal' | 'by_room' | 'custom';
          utility_split_method?: 'equal' | 'by_room' | 'weighted';
        };
        Update: Partial<Database['public']['Tables']['households']['Insert']>;
        Relationships: [];
      };
      household_members: {
        Row: {
          id: string;
          household_id: string;
          user_id: string | null;
          display_name: string;
          email: string | null;
          phone: string | null;
          paynow_type: 'phone' | 'nric' | 'uen' | null;
          paynow_value: string | null;
          room_label: string | null;
          room_sqft: number | null;
          rent_share_percentage: number | null;
          rent_amount_fixed: number | null;
          is_active: boolean;
          is_admin: boolean;
          joined_at: string | null;
          invited_at: string | null;
          invite_accepted: boolean;
          telegram_chat_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          household_id: string;
          user_id?: string | null;
          display_name: string;
          email?: string | null;
          phone?: string | null;
          paynow_type?: 'phone' | 'nric' | 'uen' | null;
          paynow_value?: string | null;
          room_label?: string | null;
          room_sqft?: number | null;
          rent_share_percentage?: number | null;
          rent_amount_fixed?: number | null;
          is_active?: boolean;
          is_admin?: boolean;
          joined_at?: string | null;
          invited_at?: string | null;
          invite_accepted?: boolean;
          telegram_chat_id?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['household_members']['Insert']>;
        Relationships: [];
      };
      utility_bills: {
        Row: {
          id: string;
          household_id: string;
          added_by: string;
          created_at: string;
          bill_type: 'sp_services' | 'internet' | 'gas_separate' | 'other';
          billing_month: string;
          billing_period_start: string | null;
          billing_period_end: string | null;
          total_amount: number;
          electricity_amount: number | null;
          water_amount: number | null;
          gas_amount: number | null;
          receipt_url: string | null;
          notes: string | null;
          split_equally: boolean;
          custom_split: Json | null;
        };
        Insert: {
          id?: string;
          household_id: string;
          added_by: string;
          created_at?: string;
          bill_type: 'sp_services' | 'internet' | 'gas_separate' | 'other';
          billing_month: string;
          billing_period_start?: string | null;
          billing_period_end?: string | null;
          total_amount: number;
          electricity_amount?: number | null;
          water_amount?: number | null;
          gas_amount?: number | null;
          receipt_url?: string | null;
          notes?: string | null;
          split_equally?: boolean;
          custom_split?: Json | null;
        };
        Update: Partial<Database['public']['Tables']['utility_bills']['Insert']>;
        Relationships: [];
      };
      shared_expenses: {
        Row: {
          id: string;
          household_id: string;
          paid_by: string;
          created_at: string;
          expense_date: string;
          description: string;
          category: string | null;
          total_amount: number;
          split_between: string[];
          split_method: 'equal' | 'custom';
          custom_split: Json | null;
          receipt_url: string | null;
          notes: string | null;
        };
        Insert: {
          id?: string;
          household_id: string;
          paid_by: string;
          created_at?: string;
          expense_date?: string;
          description: string;
          category?: string | null;
          total_amount: number;
          split_between: string[];
          split_method?: 'equal' | 'custom';
          custom_split?: Json | null;
          receipt_url?: string | null;
          notes?: string | null;
        };
        Update: Partial<Database['public']['Tables']['shared_expenses']['Insert']>;
        Relationships: [];
      };
      monthly_settlements: {
        Row: {
          id: string;
          household_id: string;
          settlement_month: string;
          created_at: string;
          finalized_at: string | null;
          status: 'draft' | 'active' | 'settled';
          member_balances: Json;
          transfer_list: Json;
          total_rent: number;
          total_utilities: number;
          total_shared_expenses: number;
          payments_confirmed: Json;
        };
        Insert: {
          id?: string;
          household_id: string;
          settlement_month: string;
          created_at?: string;
          finalized_at?: string | null;
          status?: 'draft' | 'active' | 'settled';
          member_balances: Json;
          transfer_list: Json;
          total_rent: number;
          total_utilities?: number;
          total_shared_expenses?: number;
          payments_confirmed?: Json;
        };
        Update: Partial<Database['public']['Tables']['monthly_settlements']['Insert']>;
        Relationships: [];
      };
      deposit_ledger: {
        Row: {
          id: string;
          household_id: string;
          member_id: string;
          created_at: string;
          entry_date: string;
          entry_type: 'paid_in' | 'deduction' | 'refund_partial' | 'refund_full';
          amount: number;
          description: string | null;
          receipt_url: string | null;
          authorized_by: string | null;
        };
        Insert: {
          id?: string;
          household_id: string;
          member_id: string;
          created_at?: string;
          entry_date: string;
          entry_type: 'paid_in' | 'deduction' | 'refund_partial' | 'refund_full';
          amount: number;
          description?: string | null;
          receipt_url?: string | null;
          authorized_by?: string | null;
        };
        Update: Partial<Database['public']['Tables']['deposit_ledger']['Insert']>;
        Relationships: [];
      };
    };
    Views: { [key: string]: never };
    Functions: { [key: string]: never };
    Enums: { [key: string]: never };
    CompositeTypes: { [key: string]: never };
  };
}
