export type Language = 'en' | 'hi';

export type UserRoleView = 'superadmin' | 'admin' | 'manager' | 'user';

export type MainModuleId =
  | 'dashboard'
  | 'company_onboard'
  | 'manager_onboard'
  | 'farmer_onboard'
  | 'milk_rate_sheet'
  | 'manager_collection'
  | 'farmer_history'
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
  plan: 'Free Trial' | 'Basic' | 'Professional' | 'Enterprise';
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
  active: boolean;
  joinedDate: string;
  permissions: {
    farmerOnboard: boolean;
    milkCollection: boolean;
    rateSheet: boolean;
    farmerHistory: boolean;
  };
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

export type ProductCategory =
  | 'Milk'
  | 'Curd'
  | 'Paneer'
  | 'Ghee'
  | 'Butter'
  | 'Cheese'
  | 'Buttermilk'
  | 'Cream'
  | 'Flavoured Milk'
  | 'Other';

export interface DairyProduct {
  id: string;
  companyId?: string;
  sku: string;
  barcode: string;
  name: string;
  category: ProductCategory;
  unit: 'Litre' | 'Kg' | 'Pack' | 'Bottle' | 'Cup';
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
}

export interface StockMovement {
  id: string;
  companyId?: string;
  dateTime: string;
  itemName: string;
  itemType: 'Raw Milk' | 'Processed Milk' | 'Product';
  changeQty: number;
  unit: string;
  reason: 'Collection' | 'Purchase' | 'POS Sale' | 'Delivery' | 'Processing Input' | 'Processing Output' | 'Wastage / Spoilage' | 'Branch Transfer' | 'Physical Adjustment';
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
  plan: 'Free Trial' | 'Basic' | 'Professional' | 'Enterprise';
  branchesCount: number;
  usersCount: number;
  monthlyRevenueFee: number;
  expiryDate: string;
  status: 'Active' | 'Expiring Soon' | 'Suspended';
}

export interface SubscriptionPlanConfig {
  id: string;
  name: 'Free Trial' | 'Basic' | 'Professional' | 'Enterprise';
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
