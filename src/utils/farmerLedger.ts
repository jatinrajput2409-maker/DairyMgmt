import type {
  DairyProduct,
  Farmer,
  FarmerFinancialSummary,
  FarmerLedgerEntry,
  FarmerLedgerEntryWithBalance,
  FarmerLedgerPermissionSet,
  FarmerLedgerSourceType,
  FarmerPaymentRecord,
  FarmerPurchase,
  FarmerPurchaseCategory,
  FarmerPurchaseUnit,
  UserRoleView,
} from '../types/erp';

export const roundCurrency = (value: number): number =>
  Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;

export const FARMER_PURCHASE_CATEGORIES: FarmerPurchaseCategory[] = [
  'Cattle Feed / Dana',
  'Khal',
  'Animal Fodder',
  'Cattle Supplements',
  'Other Animal Feed Products',
  'Custom Products',
];

export const FARMER_PURCHASE_UNITS: FarmerPurchaseUnit[] = [
  'Bag',
  'KG',
  'Packet',
  'Litre',
  'Bottle',
  'Unit',
];

export const DEFAULT_ROLE_PERMISSIONS: Record<UserRoleView, FarmerLedgerPermissionSet> = {
  superadmin: {
    canViewLedger: true,
    canAddPurchase: true,
    canRecordPayment: true,
    canAddDeduction: true,
    canReverseTransaction: true,
    canExportReports: true,
  },
  admin: {
    canViewLedger: true,
    canAddPurchase: true,
    canRecordPayment: true,
    canAddDeduction: true,
    canReverseTransaction: true,
    canExportReports: true,
  },
  manager: {
    canViewLedger: true,
    canAddPurchase: true,
    canRecordPayment: true,
    canAddDeduction: true,
    canReverseTransaction: true,
    canExportReports: true,
  },
  user: {
    canViewLedger: true,
    canAddPurchase: true,
    canRecordPayment: false,
    canAddDeduction: false,
    canReverseTransaction: false,
    canExportReports: true,
  },
};

export const getEffectivePermissions = (
  role: UserRoleView,
  managerOverrides?: Partial<FarmerLedgerPermissionSet>
): FarmerLedgerPermissionSet => {
  const base = DEFAULT_ROLE_PERMISSIONS[role];
  if (role === 'manager' && managerOverrides) {
    return { ...base, ...managerOverrides };
  }
  return base;
};

export const mapProductUnitToPurchaseUnit = (
  unit?: DairyProduct['unit']
): FarmerPurchaseUnit => {
  if (unit === 'Bag') return 'Bag';
  if (unit === 'Kg') return 'KG';
  if (unit === 'Pack' || unit === 'Packet') return 'Packet';
  if (unit === 'Litre') return 'Litre';
  if (unit === 'Bottle') return 'Bottle';
  return 'Unit';
};

export const isFeedOrFarmerProduct = (product: DairyProduct): boolean => {
  return (
    product.category === 'Cattle Feed' ||
    product.category === 'Animal Fodder' ||
    product.category === 'Supplements' ||
    product.category === 'Other'
  );
};

export const inferCategoryFromProduct = (product: DairyProduct): FarmerPurchaseCategory => {
  const n = product.name.toLowerCase();
  if (n.includes('khal')) return 'Khal';
  if (product.category === 'Animal Fodder' || n.includes('fodder') || n.includes('silage') || n.includes('bhusa')) {
    return 'Animal Fodder';
  }
  if (product.category === 'Supplements' || n.includes('mineral') || n.includes('calcium') || n.includes('supplement')) {
    return 'Cattle Supplements';
  }
  if (product.category === 'Cattle Feed' || n.includes('dana') || n.includes('feed') || n.includes('pellets')) {
    return 'Cattle Feed / Dana';
  }
  return 'Other Animal Feed Products';
};

/**
 * Computes financial summary from saved ledger entries & purchases.
 * Net Payable = Total Milk Earnings (+ Refunds + Credit Adjustments)
 *             - Total Payments
 *             - Balance-Deducted Purchases
 *             - Other Deductions (- Debit Adjustments)
 */
export const computeFarmerFinancialSummary = (
  entries: FarmerLedgerEntry[],
  purchases: FarmerPurchase[],
  fromDate?: string,
  toDate?: string
): FarmerFinancialSummary => {
  const inRange = (d: string) => {
    if (fromDate && d < fromDate) return false;
    if (toDate && d > toDate) return false;
    return true;
  };

  const filteredEntries = entries.filter((e) => inRange(e.date));
  const filteredPurchases = purchases.filter((p) => inRange(p.purchaseDate));

  let totalMilkEarnings = 0;
  let totalPaymentsMade = 0;
  let balanceDeductedPurchases = 0;
  let totalOtherDeductions = 0;
  let totalRefunds = 0;
  let netAdjustments = 0;

  for (const e of filteredEntries) {
    if (!e.affectsBalance) continue;
    switch (e.transactionType) {
      case 'Milk Earnings':
        totalMilkEarnings += e.creditAmount - e.debitAmount;
        break;
      case 'Farmer Payment':
        totalPaymentsMade += e.debitAmount - e.creditAmount;
        break;
      case 'Feed Purchase':
      case 'Product Purchase':
        balanceDeductedPurchases += e.debitAmount - e.creditAmount;
        break;
      case 'Other Deduction':
        totalOtherDeductions += e.debitAmount - e.creditAmount;
        break;
      case 'Refund':
        totalRefunds += e.creditAmount - e.debitAmount;
        break;
      case 'Adjustment':
        netAdjustments += e.creditAmount - e.debitAmount;
        break;
    }
  }

  let totalPurchases = 0;
  let cashUpiPurchases = 0;
  let creditPendingPurchases = 0;

  for (const p of filteredPurchases) {
    if (p.status === 'Reversed') continue;
    totalPurchases += p.totalAmount;
    if (p.paymentType === 'Cash Payment' || p.paymentType === 'UPI Payment') {
      cashUpiPurchases += p.totalAmount;
    } else if (p.paymentType === 'Credit / Pending' && !p.creditSettled) {
      creditPendingPurchases += p.totalAmount;
    } else if (
      p.paymentType === 'Credit / Pending' &&
      p.creditSettled &&
      (p.settledMethod === 'Cash' || p.settledMethod === 'UPI' || p.settledMethod === 'Bank Transfer')
    ) {
      cashUpiPurchases += p.totalAmount;
    }
  }

  const rawNetBalance = roundCurrency(
    totalMilkEarnings +
      totalRefunds +
      netAdjustments -
      totalPaymentsMade -
      balanceDeductedPurchases -
      totalOtherDeductions
  );

  return {
    totalMilkEarnings: roundCurrency(totalMilkEarnings),
    totalPaymentsMade: roundCurrency(totalPaymentsMade),
    totalPurchases: roundCurrency(totalPurchases),
    balanceDeductedPurchases: roundCurrency(balanceDeductedPurchases),
    cashUpiPurchases: roundCurrency(cashUpiPurchases),
    creditPendingPurchases: roundCurrency(creditPendingPurchases),
    totalOtherDeductions: roundCurrency(totalOtherDeductions),
    totalRefunds: roundCurrency(totalRefunds),
    netAdjustments: roundCurrency(netAdjustments),
    rawNetBalance,
    netBalancePayable: rawNetBalance > 0 ? rawNetBalance : 0,
    advanceReceivable: rawNetBalance < 0 ? roundCurrency(Math.abs(rawNetBalance)) : 0,
  };
};

/**
 * Sorts entries chronologically ascending and attaches exact running balance per entry,
 * then returns newest-first for ledger table display.
 */
export const buildLedgerWithRunningBalance = (
  entries: FarmerLedgerEntry[]
): FarmerLedgerEntryWithBalance[] => {
  const chronological = [...entries].sort((a, b) => {
    const cmp = a.dateTime.localeCompare(b.dateTime);
    if (cmp !== 0) return cmp;
    return a.transactionId.localeCompare(b.transactionId);
  });

  let running = 0;
  const withBalance: FarmerLedgerEntryWithBalance[] = chronological.map((entry) => {
    if (entry.affectsBalance) {
      running = roundCurrency(running + entry.creditAmount - entry.debitAmount);
    }
    return {
      ...entry,
      runningBalance: running,
    };
  });

  return withBalance.reverse();
};

export const isDuplicateLedgerSource = (
  entries: FarmerLedgerEntry[],
  sourceType: FarmerLedgerSourceType,
  sourceId: string
): boolean =>
  entries.some(
    (e) => e.sourceType === sourceType && e.sourceId === sourceId && e.status === 'Active'
  );

export const hasDuplicateIdempotencyKey = (
  entries: FarmerLedgerEntry[],
  idempotencyKey?: string
): boolean => {
  if (!idempotencyKey) return false;
  return entries.some((e) => e.idempotencyKey === idempotencyKey);
};

export const isDuplicatePaymentReference = (
  payments: FarmerPaymentRecord[],
  reference: string,
  farmerId?: string
): boolean => {
  const norm = reference.trim().toLowerCase();
  if (!norm) return false;
  return payments.some(
    (p) =>
      p.status === 'Active' &&
      p.reference.trim().toLowerCase() === norm &&
      (!farmerId || p.farmerId === farmerId)
  );
};

export const computeFarmerSignedBalance = (
  farmerId: string,
  entries: FarmerLedgerEntry[],
  purchases: FarmerPurchase[]
): { netPayable: number; advanceReceivable: number; rawBalance: number } => {
  const farmerEntries = entries.filter((e) => e.farmerId === farmerId);
  const farmerPurchases = purchases.filter((p) => p.farmerId === farmerId);
  const summary = computeFarmerFinancialSummary(farmerEntries, farmerPurchases);
  return {
    netPayable: summary.netBalancePayable,
    advanceReceivable: summary.advanceReceivable,
    rawBalance: summary.rawNetBalance,
  };
};

export interface PendingBalanceReportRow {
  farmerId: string;
  code: string;
  name: string;
  village: string;
  mobile: string;
  milkEarnings: number;
  paymentsMade: number;
  balanceDeductedPurchases: number;
  otherDeductions: number;
  creditPendingPurchases: number;
  netPayable: number;
  advanceReceivable: number;
}

export const buildPendingBalanceReport = (
  farmers: Farmer[],
  entries: FarmerLedgerEntry[],
  purchases: FarmerPurchase[]
): PendingBalanceReportRow[] => {
  return farmers.map((f) => {
    const fEntries = entries.filter((e) => e.farmerId === f.id);
    const fPurchases = purchases.filter((p) => p.farmerId === f.id);
    const s = computeFarmerFinancialSummary(fEntries, fPurchases);
    return {
      farmerId: f.id,
      code: f.code,
      name: f.name,
      village: f.village,
      mobile: f.mobile,
      milkEarnings: s.totalMilkEarnings,
      paymentsMade: s.totalPaymentsMade,
      balanceDeductedPurchases: s.balanceDeductedPurchases,
      otherDeductions: s.totalOtherDeductions,
      creditPendingPurchases: s.creditPendingPurchases,
      netPayable: s.netBalancePayable,
      advanceReceivable: s.advanceReceivable,
    };
  });
};
