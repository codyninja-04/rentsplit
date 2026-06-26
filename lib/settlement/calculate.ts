import type {
  HouseholdMember,
  UtilityBill,
  SharedExpense,
  MonthlySettlement,
  MemberBalance,
  Transfer,
} from '@/lib/types';

export interface SettlementInput {
  household: { monthly_rent: number; split_method: string };
  members: HouseholdMember[];
  utilityBills: UtilityBill[];
  sharedExpenses: SharedExpense[];
  month: string; // 'YYYY-MM-DD' (first of month)
}

export type SettlementResult = Pick<
  MonthlySettlement,
  | 'settlement_month'
  | 'member_balances'
  | 'transfer_list'
  | 'total_rent'
  | 'total_utilities'
  | 'total_shared_expenses'
>;

function monthLabel(month: string): string {
  // month is YYYY-MM-DD. Parse as a plain date so timezone never shifts it.
  const [y, m] = month.split('-').map(Number);
  const date = new Date(Date.UTC(y, (m || 1) - 1, 1));
  return date.toLocaleDateString('en-SG', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/**
 * Turn a month of rent, utilities and shared expenses into per-person net
 * balances, then the minimum set of PayNow transfers that settles everyone.
 *
 * Convention used throughout: a positive net means people owe this member money
 * (they fronted cash), a negative net means this member owes money out.
 */
export function calculateMonthlySettlement(input: SettlementInput): SettlementResult {
  const { household, members, utilityBills, sharedExpenses } = input;
  const activeMembers = members.filter((m) => m.is_active);

  const netBalances: Record<string, number> = {};
  activeMembers.forEach((m) => {
    netBalances[m.id] = 0;
  });

  // Record that `ower` owes `receiver` `amount`. The receiver fronted the cash.
  const charge = (owerId: string, receiverId: string, amount: number) => {
    if (owerId === receiverId || amount <= 0) return;
    netBalances[owerId] -= amount;
    netBalances[receiverId] += amount;
  };

  // STEP 1: rent. The admin pays the landlord, everyone else owes the admin.
  const adminId = activeMembers.find((m) => m.is_admin)?.id;
  const label = monthLabel(input.month);
  let totalRent = 0;

  if (adminId) {
    if (household.split_method === 'equal') {
      const perPerson = household.monthly_rent / activeMembers.length;
      activeMembers.forEach((m) => charge(m.id, adminId, perPerson));
      totalRent = household.monthly_rent;
    } else {
      // by_room or custom: each member has a fixed amount or a percentage share.
      activeMembers.forEach((m) => {
        const share =
          m.rent_amount_fixed ??
          (m.rent_share_percentage != null
            ? (m.rent_share_percentage / 100) * household.monthly_rent
            : 0);
        if (share > 0) {
          charge(m.id, adminId, share);
          totalRent += share;
        }
      });
    }
  }

  // STEP 2: utility bills. Whoever added the bill fronted it.
  let totalUtilities = 0;
  for (const bill of utilityBills) {
    const payer = activeMembers.find((m) => m.id === bill.added_by);
    if (!payer) continue;

    if (bill.split_equally) {
      const perPerson = bill.total_amount / activeMembers.length;
      activeMembers.forEach((m) => charge(m.id, payer.id, perPerson));
    } else if (bill.custom_split) {
      for (const [memberId, percentage] of Object.entries(bill.custom_split)) {
        charge(memberId, payer.id, (percentage / 100) * bill.total_amount);
      }
    }
    totalUtilities += bill.total_amount;
  }

  // STEP 3: shared expenses. Whoever is in split_between owes the payer.
  let totalSharedExpenses = 0;
  for (const expense of sharedExpenses) {
    const split = expense.split_between.filter((id) => netBalances[id] != null);
    if (split.length === 0) continue;

    if (expense.split_method === 'equal') {
      const perPerson = expense.total_amount / split.length;
      for (const memberId of split) charge(memberId, expense.paid_by, perPerson);
    } else if (expense.custom_split) {
      for (const [memberId, amount] of Object.entries(expense.custom_split)) {
        charge(memberId, expense.paid_by, amount);
      }
    }
    totalSharedExpenses += expense.total_amount;
  }

  // STEP 4: minimise the number of actual transfers.
  const transfers = minimizeTransfers(netBalances, activeMembers, label);

  const memberBalances: Record<string, MemberBalance> = {};
  for (const member of activeMembers) {
    const net = Math.round((netBalances[member.id] || 0) * 100) / 100;
    memberBalances[member.id] = {
      owes_total: net < 0 ? Math.abs(net) : 0,
      owed_total: net > 0 ? net : 0,
      net,
    };
  }

  return {
    settlement_month: input.month,
    member_balances: memberBalances,
    transfer_list: transfers,
    total_rent: Math.round(totalRent * 100) / 100,
    total_utilities: Math.round(totalUtilities * 100) / 100,
    total_shared_expenses: Math.round(totalSharedExpenses * 100) / 100,
  };
}

export interface MemberShare {
  rent: number;
  utilities: number;
  expenses: number;
  total: number;
}

/**
 * What a single member's consumption costs them this month, broken out by
 * category. This is the "your total for November" figure on the home screen,
 * which is deliberately separate from the net settlement balance (that also
 * credits whatever they fronted).
 */
export function memberMonthlyShare(input: SettlementInput, memberId: string): MemberShare {
  const { household, members, utilityBills, sharedExpenses } = input;
  const activeMembers = members.filter((m) => m.is_active);
  const me = activeMembers.find((m) => m.id === memberId);
  if (!me) return { rent: 0, utilities: 0, expenses: 0, total: 0 };

  // Rent share.
  let rent = 0;
  if (household.split_method === 'equal') {
    rent = household.monthly_rent / activeMembers.length;
  } else {
    rent =
      me.rent_amount_fixed ??
      (me.rent_share_percentage != null
        ? (me.rent_share_percentage / 100) * household.monthly_rent
        : 0);
  }

  // Utilities share across every bill this month.
  let utilities = 0;
  for (const bill of utilityBills) {
    if (bill.split_equally) {
      utilities += bill.total_amount / activeMembers.length;
    } else if (bill.custom_split && bill.custom_split[memberId] != null) {
      utilities += (bill.custom_split[memberId] / 100) * bill.total_amount;
    }
  }

  // Shared expenses share for everything they are split into.
  let expenses = 0;
  for (const expense of sharedExpenses) {
    if (!expense.split_between.includes(memberId)) continue;
    if (expense.split_method === 'equal') {
      expenses += expense.total_amount / expense.split_between.length;
    } else if (expense.custom_split && expense.custom_split[memberId] != null) {
      expenses += expense.custom_split[memberId];
    }
  }

  const round = (n: number) => Math.round(n * 100) / 100;
  rent = round(rent);
  utilities = round(utilities);
  expenses = round(expenses);
  return { rent, utilities, expenses, total: round(rent + utilities + expenses) };
}

/**
 * Classic minimum cash flow: greedily match the biggest debtor against the
 * biggest creditor until everyone nets to zero. For a household of 3 to 6 this
 * is optimal in practice and always produces at most n-1 transfers.
 */
function minimizeTransfers(
  netBalances: Record<string, number>,
  members: HouseholdMember[],
  label: string
): Transfer[] {
  const creditors = members
    .filter((m) => netBalances[m.id] > 0.01)
    .map((m) => ({ member: m, amount: netBalances[m.id] }))
    .sort((a, b) => b.amount - a.amount);

  const debtors = members
    .filter((m) => netBalances[m.id] < -0.01)
    .map((m) => ({ member: m, amount: Math.abs(netBalances[m.id]) }))
    .sort((a, b) => b.amount - a.amount);

  const transfers: Transfer[] = [];
  let ci = 0;
  let di = 0;

  while (ci < creditors.length && di < debtors.length) {
    const creditor = creditors[ci];
    const debtor = debtors[di];

    const settleAmount = Math.min(creditor.amount, debtor.amount);
    const rounded = Math.round(settleAmount * 100) / 100;

    if (rounded > 0) {
      transfers.push({
        from: debtor.member.id,
        to: creditor.member.id,
        amount: rounded,
        paynow_value: creditor.member.paynow_value,
        description: `Settlement for ${label}`,
      });
    }

    creditor.amount -= settleAmount;
    debtor.amount -= settleAmount;
    if (creditor.amount < 0.01) ci++;
    if (debtor.amount < 0.01) di++;
  }

  return transfers;
}
