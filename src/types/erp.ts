export type Language = 'en' | 'hi';

export type UserRoleView = 'superadmin' | 'admin' | 'manager' | 'user';

export type MainModuleId =
  | 'dashboard'
  | 'company_onboard'
  | 'manager_onboard'
  | 'access_control'
  | 'my_profile'
  | 'farmer_onboard'
  | 'milk_rate_sheet'
  | 'manager_collection'
  | 'farmer_history'
  | 'farmer_khata'
  | 'manager_settings'
  | 'procurement'
  | 'sales'
  | 'inventory_plant'
  | 'finance_team'
  | 'reports'
  | 'setup'
  | 'superadmin';

export type NavPage =
  | 'dashboard'
  | 'company_onboard'
  | 'manager_onboard'
  | 'access_control'
  | 'my_profile'
  | 'collection'
  | 'onboard'
  | 'rate_sheet'
  | 'farmers'
  | 'rates'
  | 'purchases'
  | 'customers'
  | 'delivery'
  | 'pos'
  | 'inventory'
  | 'processing'
  | 'accounting'
  | 'employees'
  | 'reports'
  | 'admin'
  | 'setup';

export type MilkType = 'Cow' | 'Buffalo' | 'Mixed';
export type Shift = 'Morning' | 'Evening';
export type PaymentMode = 'Cash' | 'UPI' | 'Bank' | 'Online' | 'Credit' | 'Partial';

export interface BusinessProfile {
  id: string;
  name: string;
  ownerName: string;
  phone: string;
  email: string;
  address: string;
  gstNumber: string;
  businessType: 'Dairy Shop' | 'Collection Center' | 'Dairy Farm' | 'Milk Processing' | 'Multi-Branch Dairy';
  plan: string;
  logoText: string;
}

export interface Branch {
  id: string;
  companyId?: string;
  name: string;
  code: string;
  city: string;
  manager: string;
  phone: string;
  rawCowMilkL: number;
  rawBuffaloMilkL: number;
  processedMilkL: number;
  active: boolean;
}

export interface Company {
  id: string;
  code: string;
  name: string;
  ownerName: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  gstNumber: string;
  businessType: BusinessProfile['businessType'];
  plan: BusinessProfile['plan'];
  logoText: string;
  active: boolean; // Status 1: Company Active / Inactive
  setActive: boolean; // Status 2: Set Active (Current running company for system)
  createdDate: string;
}

export interface Manager {
  id: string;
  code: string;
  companyId: string;
  name: string;
  mobile: string;
  email: string;
  branchId: string;
  designation: 'Center Manager' | 'Branch Manager' | 'Collection Manager' | 'Plant Manager' | 'Operations Manager';
  shiftAccess: 'Morning' | 'Evening' | 'Both';
  salaryMonthly: number;
  aadharMasked?: string;
  username: string;
  password?: string;
  active: boolean;
  joinedDate: string;
  permissions: {
    farmerOnboard: boolean;
    milkCollection: boolean;
    rateSheet: boolean;
    farmerHistory: boolean;
  };
}

export interface AuthSession {
  role: UserRoleView;
  email: string;
  displayName: string;
  managerId?: string;
  companyId?: string;
}

export interface Farmer {
  id: string;
  companyId?: string;
  code: string;
  name: string;
  mobile: string;
  village: string;
  category: 'Small' | 'Medium' | 'Commercial' | 'Co-op Member';
  milkTypes: MilkType[];
  shifts?: Shift[];
  bankAccount: string;
  ifsc: string;
  aadharMasked?: string;
  customRatePerLitre?: number;
  totalSuppliedL: number;
  pendingBalance: number;
  active: boolean;
  joinedDate: string;
  branchId: string;
}

export interface MilkRateConfig {
  id: string;
  companyId?: string;
  milkType: 'Cow' | 'Buffalo';
  formulaType: 'FAT_SNF_MIX' | 'FAT_ONLY' | 'FLAT_PLUS_BONUS';
  baseRate: number;
  fatMultiplier: number;
  snfMultiplier: number;
  fatWeightPct: number;
  snfWeightPct: number;
  minFat: number;
  minSnf: number;
  minLr: number;
  sheetMinFat: number;
  sheetMaxFat: number;
  fatStep: number;
  sheetMinLr: number;
  sheetMaxLr: number;
  qtyBonusThresholdL: number;
  qtyBonusPerL: number;
  effectiveDate: string;
  updatedBy: string;
}

export interface RateHistoryItem {
  id: string;
  effectiveDate: string;
  milkType: 'Cow' | 'Buffalo';
  formulaLabel: string;
  baseRate: number;
  fatMultiplier: number;
  snfMultiplier: number;
  changedBy: string;
}

export interface SavedRateSheet {
  id: string;
  companyId?: string;
  name: string;
  createdDate: string;
  fatRows: number[];
  lrColumns: number[];
  cellRates: Record<string, number>;
  cellSnf?: Record<string, number>;
  active: boolean;
  updatedAt: string;
}

export interface MilkCollection {
  id: string;
  companyId?: string;
  receiptNo: string;
  date: string;
  time: string;
  shift: Shift;
  farmerId: string;
  farmerName: string;
  farmerCode: string;
  milkType: 'Cow' | 'Buffalo';
  quantityL: number;
  fat: number;
  snf: number;
  clr: number;
  qualityGrade: 'A+' | 'A' | 'B' | 'Rejected';
  ratePerL: number;
  totalAmount: number;
  rateBreakdown: string;
  branchId: string;
  operator: string;
}

export interface MilkPurchase {
  id: string;
  companyId?: string;
  invoiceNo: string;
  date: string;
  supplierName: string;
  supplierType: 'Farmer Group' | 'Chilling Center' | 'Dairy Co-op';
  milkType: MilkType;
  quantityL: number;
  fat: number;
  snf: number;
  ratePerL: number;
  totalAmount: number;
  paidAmount: number;
  paymentStatus: 'Paid' | 'Partial' | 'Pending';
  branchId: string;
  notes?: string;
}

export interface Customer {
  id: string;
  companyId?: string;
  code: string;
  name: string;
  mobile: string;
  address: string;
  route: string;
  category: 'Household' | 'Hotel / Cafe' | 'Sweet Shop' | 'Wholesale';
  preferredMilk: MilkType;
  preferredShift: 'Morning' | 'Evening' | 'Both';
  dailyQtyL: number;
  subscriptionActive: boolean;
  pausedUntil?: string;
  customRatePerL?: number;
  pendingDues: number;
  branchId: string;
}

export interface DeliveryRecord {
  id: string;
  companyId?: string;
  date: string;
  shift: Shift;
  route: string;
  deliveryPerson: string;
  customerId: string;
  customerName: string;
  mobile: string;
  milkType: MilkType;
  scheduledQtyL: number;
  deliveredQtyL: number;
  undeliveredQtyL: number;
  status: 'Delivered' | 'Partial' | 'Pending' | 'Paused' | 'Holiday';
  ratePerL: number;
  amount: number;
  branchId: string;
}

export type ProductCategory = string;

export type ProductMeasurementType = 'Solid' | 'Liquid' | 'Packaged' | 'Other';

export type BaseMeasurementUnit = 'KG' | 'Litre' | 'Unit';

export interface DairyProduct {
  id: string;
  companyId?: string;
  sku: string;
  barcode: string;
  name: string;
  category: ProductCategory;
  unit: 'Litre' | 'Kg' | 'Pack' | 'Bottle' | 'Cup' | 'Bag' | 'Packet' | 'Can' | 'Unit' | (string & {});
  packSize: string;
  purchasePrice: number;
  sellingPrice: number;
  gstRate: number;
  stockQty: number;
  minStockAlert: number;
  batchNo: string;
  expiryDate: string;
  status: 'Active' | 'Low Stock' | 'Inactive';
  branchId: string;
  colorTag: string;
  // Product-based unit & packaging configuration
  productType?: ProductMeasurementType;
  baseUnit?: BaseMeasurementUnit;
  purchaseUnit?: FarmerPurchaseUnit;
  allowedPurchaseUnits?: FarmerPurchaseUnit[];
  packageSize?: number;
  packageSizeUnit?: BaseMeasurementUnit;
  baseStockQty?: number;
  farmerCategory?: FarmerPurchaseCategory;
}

export interface StockMovement {
  id: string;
  companyId?: string;
  dateTime: string;
  itemName: string;
  itemType: 'Raw Milk' | 'Processed Milk' | 'Product';
  changeQty: number;
  unit: string;
  reason:
    | 'Collection'
    | 'Purchase'
    | 'POS Sale'
    | 'Delivery'
    | 'Processing Input'
    | 'Processing Output'
    | 'Wastage / Spoilage'
    | 'Branch Transfer'
    | 'Physical Adjustment'
    | 'Farmer Purchase'
    | 'Farmer Purchase Reversal';
  referenceNo: string;
  branchId: string;
  performedBy: string;
}

export interface ProcessingBatch {
  id: string;
  companyId?: string;
  batchNo: string;
  date: string;
  rawMilkType: 'Cow' | 'Buffalo' | 'Mixed';
  inputMilkL: number;
  pasteurizationTempC: number;
  qualityStatus: 'Passed' | 'Hold';
  targetProduct: string;
  targetCategory: ProductCategory;
  expectedYieldPct: number;
  outputQty: number;
  outputUnit: string;
  processingLossL: number;
  processingCost: number;
  branchId: string;
}

export interface PosSaleItem {
  productId: string;
  name: string;
  qty: number;
  unitPrice: number;
  gstRate: number;
  lineTotal: number;
}

export interface PosInvoice {
  id: string;
  companyId?: string;
  invoiceNo: string;
  dateTime: string;
  customerId?: string;
  customerName: string;
  customerMobile?: string;
  items: PosSaleItem[];
  subtotal: number;
  discount: number;
  gstAmount: number;
  grandTotal: number;
  paidAmount: number;
  dueAmount: number;
  paymentMode: PaymentMode;
  status: 'Completed' | 'Returned' | 'Partial Due';
  branchId: string;
}

export interface PaymentTransaction {
  id: string;
  companyId?: string;
  voucherNo: string;
  date: string;
  partyType: 'Farmer' | 'Customer' | 'Supplier' | 'Employee';
  partyId: string;
  partyName: string;
  direction: 'Inflow' | 'Outflow';
  amount: number;
  mode: 'Cash' | 'UPI' | 'Bank' | 'Online';
  paymentType: 'Settlement' | 'Advance' | 'Partial' | 'Salary';
  reference: string;
  branchId: string;
}

export type ExpenseCategory =
  | 'Electricity'
  | 'Employee Salary'
  | 'Transportation'
  | 'Animal Feed'
  | 'Packaging'
  | 'Maintenance'
  | 'Equipment'
  | 'Fuel'
  | 'Rent'
  | 'Other';

export interface ExpenseRecord {
  id: string;
  companyId?: string;
  date: string;
  category: ExpenseCategory;
  title: string;
  amount: number;
  mode: 'Cash' | 'UPI' | 'Bank';
  receiptNo: string;
  branchId: string;
  notes?: string;
}

export interface Employee {
  id: string;
  companyId?: string;
  empCode: string;
  name: string;
  mobile: string;
  role: 'Dairy Manager' | 'Collection Operator' | 'Delivery Executive' | 'Plant Technician' | 'Cashier / POS' | 'Accountant';
  branchId: string;
  salaryMonthly: number;
  assignedRouteOrDesk: string;
  attendanceToday: 'Present' | 'Half Day' | 'Absent' | 'On Route';
  active: boolean;
  joinedDate: string;
}

export interface TenantBusiness {
  id: string;
  businessName: string;
  ownerName: string;
  city: string;
  plan: string;
  branchesCount: number;
  usersCount: number;
  monthlyRevenueFee: number;
  expiryDate: string;
  status: 'Active' | 'Expiring Soon' | 'Suspended';
}

export interface SubscriptionPlanConfig {
  id: string;
  name: string;
  monthlyPrice: number;
  yearlyPrice: number;
  maxBranches: number;
  maxUsers: number;
  maxFarmers: number;
  features: string[];
}

export interface AuditLog {
  id: string;
  timestamp: string;
  actor: string;
  module: string;
  action: string;
  details: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical' | 'success';
  time: string;
  read: boolean;
  targetPage: NavPage;
}

// --- Advanced Farmer Payment, Khata & Deduction Management Types ---

export type FarmerPurchaseCategory =
  | 'Cattle Feed / Dana'
  | 'Khal'
  | 'Animal Fodder'
  | 'Cattle Supplements'
  | 'Other Animal Feed Products'
  | 'Custom Products';

export type FarmerPurchaseUnit = 'Bag' | 'KG' | 'Packet' | 'Litre' | 'Bottle' | 'Can' | 'Unit';

export interface CustomProductConfig {
  id: string;
  name: string;
  category: FarmerPurchaseCategory;
  productType: ProductMeasurementType;
  baseUnit: BaseMeasurementUnit;
  purchaseUnit: FarmerPurchaseUnit;
  allowedUnits: FarmerPurchaseUnit[];
  packageSize?: number;
  packageSizeUnit?: BaseMeasurementUnit;
  unitPrice: number;
  updatedAt: string;
}

export type FarmerPurchasePaymentType =
  | 'Deduct From Farmer Milk Balance'
  | 'Cash Payment'
  | 'UPI Payment'
  | 'Credit / Pending';

export interface FarmerPurchase {
  id: string;
  purchaseNo: string;
  farmerId: string;
  farmerName: string;
  farmerCode: string;
  branchId: string;
  category: FarmerPurchaseCategory;
  productId?: string;
  productName: string;
  isCustomProduct: boolean;
  quantity: number;
  unit: FarmerPurchaseUnit;
  unitPrice: number;
  totalAmount: number;
  purchaseDate: string;
  createdAt: string;
  paymentType: FarmerPurchasePaymentType;
  deductedFromBalance: boolean;
  creditSettled: boolean;
  settledDate?: string;
  settledMethod?: 'Cash' | 'UPI' | 'Bank Transfer' | 'Deduct From Farmer Milk Balance';
  settledReference?: string;
  stockDeducted: boolean;
  stockAdded?: boolean;
  baseQtyAdded?: number;
  baseUnitAdded?: BaseMeasurementUnit;
  packageQtyAdded?: number;
  packageSizeSnapshot?: number;
  packageSizeUnitSnapshot?: BaseMeasurementUnit;
  stockRestored?: boolean;
  remarks: string;
  addedBy: string;
  status: 'Active' | 'Reversed';
  idempotencyKey?: string;
}

export type FarmerPaymentMethod = 'Cash' | 'UPI' | 'Bank Transfer';

export interface FarmerPaymentRecord {
  id: string;
  receiptNo: string;
  voucherNo: string;
  farmerId: string;
  farmerName: string;
  farmerCode: string;
  branchId: string;
  amount: number;
  paymentDate: string;
  createdAt: string;
  method: FarmerPaymentMethod;
  reference: string;
  remarks: string;
  addedBy: string;
  previousBalance: number;
  remainingBalance: number;
  status: 'Active' | 'Reversed';
  idempotencyKey?: string;
}

export type FarmerDeductionCategory =
  | 'Veterinary'
  | 'Loan / EMI'
  | 'Transport'
  | 'Equipment / Can'
  | 'Penalty'
  | 'Other';

export interface FarmerDeduction {
  id: string;
  deductionNo: string;
  farmerId: string;
  farmerName: string;
  farmerCode: string;
  branchId: string;
  entryKind: 'Other Deduction' | 'Refund' | 'Adjustment';
  adjustmentDirection?: 'Credit' | 'Debit';
  category: FarmerDeductionCategory;
  title: string;
  amount: number;
  date: string;
  createdAt: string;
  remarks: string;
  addedBy: string;
  status: 'Active' | 'Reversed';
  idempotencyKey?: string;
}

export type FarmerLedgerTransactionType =
  | 'Milk Earnings'
  | 'Farmer Payment'
  | 'Feed Purchase'
  | 'Product Purchase'
  | 'Other Deduction'
  | 'Refund'
  | 'Adjustment';

export type FarmerLedgerSourceType =
  | 'Collection'
  | 'Purchase'
  | 'Purchase Settlement'
  | 'Payment'
  | 'Deduction'
  | 'Opening'
  | 'Reversal';

export interface FarmerLedgerEntry {
  id: string;
  transactionId: string;
  farmerId: string;
  farmerName: string;
  farmerCode: string;
  branchId: string;
  date: string;
  time: string;
  dateTime: string;
  description: string;
  transactionType: FarmerLedgerTransactionType;
  creditAmount: number;
  debitAmount: number;
  affectsBalance: boolean;
  paymentMethod: string;
  referenceNo: string;
  sourceType: FarmerLedgerSourceType;
  sourceId: string;
  reversedByEntryId?: string;
  reversesEntryId?: string;
  status: 'Active' | 'Reversed';
  remarks?: string;
  addedBy: string;
  addedByRole: UserRoleView;
  idempotencyKey?: string;
}

export interface FarmerLedgerEntryWithBalance extends FarmerLedgerEntry {
  runningBalance: number;
}

export interface FarmerFinancialSummary {
  totalMilkEarnings: number;
  totalPaymentsMade: number;
  totalPurchases: number;
  balanceDeductedPurchases: number;
  cashUpiPurchases: number;
  creditPendingPurchases: number;
  totalOtherDeductions: number;
  totalRefunds: number;
  netAdjustments: number;
  rawNetBalance: number;
  netBalancePayable: number;
  advanceReceivable: number;
}

export interface FarmerLedgerPermissionSet {
  canViewLedger: boolean;
  canAddPurchase: boolean;
  canRecordPayment: boolean;
  canAddDeduction: boolean;
  canReverseTransaction: boolean;
  canExportReports: boolean;
}

// --- Central Settings & Control Center Types ---

export interface MasterProductCategory {
  id: string;
  name: string;
  code: string;
  scope: 'Dairy' | 'Feed & Fodder' | 'Both';
  defaultGstPct: number;
  description: string;
  active: boolean;
  createdAt: string;
}

export interface MasterUnit {
  id: string;
  name: string;
  shortCode: string;
  description: string;
  active: boolean;
  createdAt: string;
}

export interface Supplier {
  id: string;
  code: string;
  name: string;
  supplierType: 'Chilling Center' | 'Dairy Co-op' | 'Farmer Group' | 'Feed & Input Vendor';
  contactPerson: string;
  mobile: string;
  address: string;
  gstNumber?: string;
  bankAccount?: string;
  ifsc?: string;
  paymentTermsDays: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export type PaymentMethodScope = 'Farmer Payment' | 'Farmer Purchase' | 'POS Billing' | 'Milk Purchase';

export interface PaymentMethodConfig {
  id: string;
  name: string;
  code: string;
  applicableTo: PaymentMethodScope[];
  requiresReference: boolean;
  deductsFromMilkBalance: boolean;
  active: boolean;
}

export interface PriceVersionRecord {
  id: string;
  entityType: 'Product' | 'MilkRate';
  entityId: string;
  entityName: string;
  previousPrice: number;
  newPrice: number;
  effectiveDate: string;
  createdAt: string;
  updatedBy: string;
  reason: string;
  rateConfigPatch?: Partial<MilkRateConfig>;
}

export interface CentralSystemSettings {
  khata: {
    allowNegativeAdvance: boolean;
    requireRefForUpiBank: boolean;
    defaultPurchasePaymentType: FarmerPurchasePaymentType;
    autoSyncMilkEarningsToKhata: boolean;
    allowBackdatedEntries: boolean;
    settlementCycleDays: number;
  };
  inventory: {
    blockSaleWhenOutOfStock: boolean;
    autoLowStockAlerts: boolean;
    defaultMinStockAlert: number;
    allowCustomProductsInFarmerPurchase: boolean;
    autoRestoreStockOnReversal: boolean;
  };
  invoice: {
    invoicePrefix: string;
    receiptPrefix: string;
    defaultPrintFormat: 'thermal' | 'a4';
    showGstBreakdown: boolean;
    showPreviousBalanceOnReceipt: boolean;
    footerNote: string;
  };
  tax: {
    gstEnabled: boolean;
    gstPricingMode: 'Exclusive' | 'Inclusive';
    defaultDairyGstPct: number;
    defaultFeedGstPct: number;
    gstNumber: string;
  };
  backup: {
    autoBackupEnabled: boolean;
    autoBackupFrequencyHours: number;
    maxRetainedBackups: number;
    lastAutoBackupAt?: string;
  };
}

export type CentralRoleName = 'Super Admin' | 'Admin' | 'Manager' | 'Staff' | 'Viewer';

export interface CentralRolePermissionMatrix {
  canViewSettings: boolean;
  canManageSettings: boolean;
  canManageProductsAndPrices: boolean;
  canManageMilkRates: boolean;
  canManageSuppliers: boolean;
  canManageFarmers: boolean;
  canManageKhataAndPayments: boolean;
  canReverseTransactions: boolean;
  canManageBackups: boolean;
  canExportReports: boolean;
  readOnly: boolean;
}

export interface BackupSnapshotRecord {
  id: string;
  backupNo: string;
  createdAt: string;
  createdBy: string;
  trigger: 'Manual' | 'Automatic' | 'Pre-Restore Safety';
  note: string;
  recordCounts: {
    farmers: number;
    products: number;
    collections: number;
    ledgerEntries: number;
    purchases: number;
    payments: number;
    suppliers: number;
  };
  payloadJson: string;
}

export interface ActionPermissionItem {
  id: string;
  module: string;
  actionLabel: string;
  description: string;
}

/** Map of userId (e.g. manager.id or staff.id) -> array of granted ActionPermissionItem.id */
export type UserActionPermissions = Record<string, string[]>;
