import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AppNotification,
  AuditLog,
  Branch,
  BusinessProfile,
  CustomProductConfig,
  Customer,
  DairyProduct,
  DeliveryRecord,
  Employee,
  ExpenseRecord,
  Farmer,
  FarmerDeduction,
  FarmerDeductionCategory,
  FarmerLedgerEntry,
  FarmerLedgerPermissionSet,
  FarmerPaymentMethod,
  FarmerPaymentRecord,
  FarmerPurchase,
  FarmerPurchaseCategory,
  FarmerPurchasePaymentType,
  FarmerPurchaseUnit,
  Language,
  MainModuleId,
  MilkCollection,
  MilkPurchase,
  MilkRateConfig,
  NavPage,
  PaymentTransaction,
  PosInvoice,
  ProcessingBatch,
  RateHistoryItem,
  SavedRateSheet,
  StockMovement,
  SubscriptionPlanConfig,
  TenantBusiness,
  UserRoleView,
} from '../types/erp';
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_BRANCHES,
  INITIAL_BUSINESS,
  INITIAL_COLLECTIONS,
  INITIAL_CUSTOMERS,
  INITIAL_DELIVERIES,
  INITIAL_EMPLOYEES,
  INITIAL_EXPENSES,
  INITIAL_FARMERS,
  INITIAL_FARMER_DEDUCTIONS,
  INITIAL_FARMER_LEDGER_ENTRIES,
  INITIAL_FARMER_PAYMENTS,
  INITIAL_FARMER_PURCHASES,
  INITIAL_NOTIFICATIONS,
  INITIAL_PAYMENTS,
  INITIAL_PLANS,
  INITIAL_POS_INVOICES,
  INITIAL_PROCESSING_BATCHES,
  INITIAL_PRODUCTS,
  INITIAL_PURCHASES,
  INITIAL_RATE_CONFIGS,
  INITIAL_RATE_HISTORY,
  INITIAL_SAVED_RATE_SHEETS,
  INITIAL_STOCK_MOVEMENTS,
  INITIAL_TENANTS,
  TODAY,
} from '../data/mockData';
import {
  computeFarmerSignedBalance,
  getEffectivePermissions,
  hasDuplicateIdempotencyKey,
  isDuplicateLedgerSource,
  isDuplicatePaymentReference,
  roundCurrency,
} from '../utils/farmerLedger';
import {
  calcLineTotal,
  calculateBaseStockConversion,
  getProductBaseStock,
  getProductEffectiveConfig,
  roundQty,
  validateProductUnitConfig,
  validatePurchaseUnitSelection,
  type ProductUnitConfig,
} from '../utils/purchaseUnits';

const LEDGER_STORAGE_KEY = 'smart_dairy_erp_farmer_ledger_v1';

interface PersistedLedgerSnapshot {
  farmerPurchases?: FarmerPurchase[];
  farmerPayments?: FarmerPaymentRecord[];
  farmerDeductions?: FarmerDeduction[];
  farmerLedgerEntries?: FarmerLedgerEntry[];
  customFarmerProducts?: CustomProductConfig[];
  farmers?: Farmer[];
  collections?: MilkCollection[];
  payments?: PaymentTransaction[];
  products?: DairyProduct[];
  stockMovements?: StockMovement[];
  auditLogs?: AuditLog[];
}

const loadLedgerSnapshot = (): PersistedLedgerSnapshot | null => {
  try {
    const raw = window.localStorage.getItem(LEDGER_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PersistedLedgerSnapshot;
  } catch {
    return null;
  }
};

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  type: 'success' | 'error' | 'info' | 'warning';
}

export interface RecordFarmerPurchaseInput {
  farmerId: string;
  category: FarmerPurchaseCategory;
  productId?: string;
  productName: string;
  isCustomProduct: boolean;
  quantity: number;
  unit: FarmerPurchaseUnit;
  unitPrice: number;
  purchaseDate: string;
  paymentType: FarmerPurchasePaymentType;
  remarks: string;
  idempotencyKey?: string;
  customProductConfig?: Omit<CustomProductConfig, 'id' | 'updatedAt'>;
}

export interface RecordFarmerPaymentInput {
  farmerId: string;
  amount: number;
  paymentDate: string;
  method: FarmerPaymentMethod;
  reference: string;
  remarks: string;
  idempotencyKey?: string;
}

export interface RecordFarmerDeductionInput {
  farmerId: string;
  entryKind: 'Other Deduction' | 'Refund' | 'Adjustment';
  adjustmentDirection?: 'Credit' | 'Debit';
  category: FarmerDeductionCategory;
  title: string;
  amount: number;
  date: string;
  remarks: string;
  idempotencyKey?: string;
}

export interface LedgerActionResult<T = unknown> {
  ok: boolean;
  error?: string;
  data?: T;
}

interface DairyContextValue {
  // Navigation & UI
  roleView: UserRoleView;
  setRoleView: (r: UserRoleView) => void;
  activeModule: MainModuleId;
  activeSubTab: string;
  openModule: (module: MainModuleId, subTab?: string) => void;
  currentPage: NavPage;
  setCurrentPage: (p: NavPage) => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  language: Language;
  setLanguage: (l: Language) => void;
  selectedBranchId: string; // 'ALL' or branch id
  setSelectedBranchId: (id: string) => void;
  isOfflineMode: boolean;
  toggleOfflineMode: () => void;
  offlinePendingCount: number;
  syncOfflineQueue: () => void;
  isAuthenticated: boolean;
  loginUser: (email: string) => void;
  logoutUser: () => void;

  // Core Business & SaaS
  business: BusinessProfile;
  updateBusiness: (b: Partial<BusinessProfile>) => void;
  branches: Branch[];
  addBranch: (b: Omit<Branch, 'id'>) => void;

  // Entities
  farmers: Farmer[];
  addFarmer: (f: Omit<Farmer, 'id' | 'code' | 'totalSuppliedL' | 'pendingBalance' | 'joinedDate'>) => Farmer;
  updateFarmer: (id: string, patch: Partial<Farmer>) => void;
  deleteFarmer: (id: string) => void;

  rateConfigs: MilkRateConfig[];
  rateHistory: RateHistoryItem[];
  updateRateConfig: (config: MilkRateConfig) => void;
  calculateMilkRate: (milkType: 'Cow' | 'Buffalo', fat: number, snf: number, qtyL: number, farmer?: Farmer) => {
    ratePerL: number;
    totalAmount: number;
    breakdown: string;
    grade: 'A+' | 'A' | 'B' | 'Rejected';
  };
  calculateRateFromFatLr: (milkType: 'Cow' | 'Buffalo', fat: number, lr: number, qtyL?: number) => {
    snf: number;
    ts: number;
    ratePerL: number;
    totalAmount: number;
    isLowQuality: boolean;
    isCustomOverride: boolean;
    grade: 'A+' | 'A' | 'B' | 'Rejected';
  };
  rateSheetOverrides: Record<string, number>;
  setRateCellOverride: (milkType: 'Cow' | 'Buffalo', fat: number, lr: number, rate: number) => void;
  resetRateSheetOverrides: (milkType: 'Cow' | 'Buffalo') => void;
  savedRateSheets: SavedRateSheet[];
  saveRateSheet: (sheet: Omit<SavedRateSheet, 'id' | 'updatedAt'> & { id?: string }) => SavedRateSheet;
  deleteRateSheet: (id: string) => void;
  activateRateSheet: (id: string) => void;

  collections: MilkCollection[];
  addCollection: (input: {
    farmerId: string;
    milkType: 'Cow' | 'Buffalo';
    shift: 'Morning' | 'Evening';
    quantityL: number;
    fat: number;
    snf: number;
    clr: number;
    overrideRatePerL?: number;
    overrideBreakdown?: string;
  }) => MilkCollection;
  updateCollection: (
    id: string,
    patch: {
      milkType?: 'Cow' | 'Buffalo';
      shift?: 'Morning' | 'Evening';
      quantityL?: number;
      fat?: number;
      snf?: number;
      clr?: number;
      ratePerL?: number;
      rateBreakdown?: string;
    }
  ) => void;
  deleteCollection: (id: string) => void;

  purchases: MilkPurchase[];
  addPurchase: (p: Omit<MilkPurchase, 'id' | 'invoiceNo'>) => void;

  customers: Customer[];
  addCustomer: (c: Omit<Customer, 'id' | 'code'>) => void;
  updateCustomer: (id: string, patch: Partial<Customer>) => void;

  deliveries: DeliveryRecord[];
  updateDeliveryStatus: (id: string, deliveredQtyL: number, status: DeliveryRecord['status']) => void;
  addDelivery: (d: Omit<DeliveryRecord, 'id'>) => void;

  products: DairyProduct[];
  addProduct: (p: Omit<DairyProduct, 'id'>) => void;
  updateProduct: (id: string, patch: Partial<DairyProduct>) => void;
  deleteProduct: (id: string) => void;

  stockMovements: StockMovement[];
  recordStockAdjustment: (input: {
    productId?: string;
    itemName: string;
    itemType: StockMovement['itemType'];
    changeQty: number;
    unit: string;
    reason: StockMovement['reason'];
    branchId: string;
  }) => void;

  processingBatches: ProcessingBatch[];
  addProcessingBatch: (b: Omit<ProcessingBatch, 'id' | 'batchNo'>) => void;

  posInvoices: PosInvoice[];
  createPosInvoice: (inv: Omit<PosInvoice, 'id' | 'invoiceNo' | 'dateTime'>) => PosInvoice;
  returnPosInvoice: (id: string) => void;

  payments: PaymentTransaction[];
  addPayment: (p: Omit<PaymentTransaction, 'id' | 'voucherNo'>) => void;

  expenses: ExpenseRecord[];
  addExpense: (e: Omit<ExpenseRecord, 'id' | 'receiptNo'>) => void;

  employees: Employee[];
  addEmployee: (e: Omit<Employee, 'id' | 'empCode'>) => void;
  updateEmployeeAttendance: (id: string, status: Employee['attendanceToday']) => void;

  tenants: TenantBusiness[];
  plans: SubscriptionPlanConfig[];
  updateTenantStatus: (id: string, status: TenantBusiness['status']) => void;
  updatePlanConfig: (plan: SubscriptionPlanConfig) => void;

  auditLogs: AuditLog[];
  notifications: AppNotification[];
  markAllNotificationsRead: () => void;

  toasts: ToastMessage[];
  notify: (title: string, description?: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;

  // Farmer Payment, Khata & Deduction Ledger System
  farmerPurchases: FarmerPurchase[];
  farmerPayments: FarmerPaymentRecord[];
  farmerDeductions: FarmerDeduction[];
  farmerLedgerEntries: FarmerLedgerEntry[];
  customFarmerProducts: CustomProductConfig[];
  saveCustomProductConfig: (config: Omit<CustomProductConfig, 'id' | 'updatedAt'>) => CustomProductConfig;
  managerLedgerPermissions: Partial<FarmerLedgerPermissionSet>;
  effectiveLedgerPermissions: FarmerLedgerPermissionSet;
  updateManagerLedgerPermissions: (patch: Partial<FarmerLedgerPermissionSet>) => void;
  recordFarmerPurchase: (input: RecordFarmerPurchaseInput) => LedgerActionResult<{ purchase: FarmerPurchase; ledgerEntry: FarmerLedgerEntry }>;
  settleCreditPurchase: (
    purchaseId: string,
    method: 'Cash' | 'UPI' | 'Bank Transfer' | 'Deduct From Farmer Milk Balance',
    reference: string,
    remarks?: string
  ) => LedgerActionResult;
  recordFarmerPayment: (input: RecordFarmerPaymentInput) => LedgerActionResult<{ payment: FarmerPaymentRecord; ledgerEntry: FarmerLedgerEntry }>;
  recordFarmerDeduction: (input: RecordFarmerDeductionInput) => LedgerActionResult<{ deduction: FarmerDeduction; ledgerEntry: FarmerLedgerEntry }>;
  reverseFarmerLedgerEntry: (entryId: string, reason: string) => LedgerActionResult;
  resetLedgerDemoData: () => void;
}

const DairyContext = createContext<DairyContextValue | null>(null);

export const DairyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [roleView, setRoleViewState] = useState<UserRoleView>('admin');
  const [activeModule, setActiveModule] = useState<MainModuleId>('dashboard');
  const [activeSubTab, setActiveSubTab] = useState<string>('overview');
  const [currentPage, setCurrentPageState] = useState<NavPage>('dashboard');
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [language, setLanguage] = useState<Language>('en');
  const [selectedBranchId, setSelectedBranchId] = useState<string>('ALL');
  const [isOfflineMode, setIsOfflineMode] = useState<boolean>(false);
  const [offlinePendingCount, setOfflinePendingCount] = useState<number>(0);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(true);

  const DEFAULT_SUBTAB: Record<MainModuleId, string> = {
    dashboard: 'overview',
    farmer_onboard: 'onboard',
    milk_rate_sheet: 'sheet',
    manager_collection: 'collect',
    farmer_history: 'history',
    procurement: 'collection',
    sales: 'pos',
    inventory_plant: 'inventory',
    finance_team: 'accounting',
    reports: 'reports',
    setup: 'profile',
    superadmin: 'tenants',
  };

  const openModule = (mod: MainModuleId, subTab?: string) => {
    setActiveModule(mod);
    setActiveSubTab(subTab || DEFAULT_SUBTAB[mod]);
    if (mod === 'dashboard') setCurrentPageState('dashboard');
    else if (mod === 'reports') setCurrentPageState('reports');
    else if (mod === 'setup') setCurrentPageState('setup');
    else if (mod === 'superadmin') setCurrentPageState('admin');
    else if (subTab) setCurrentPageState(subTab as NavPage);
    else setCurrentPageState(DEFAULT_SUBTAB[mod] as NavPage);
  };

  const setCurrentPage = (page: NavPage) => {
    setCurrentPageState(page);
    switch (page) {
      case 'dashboard':
        openModule('dashboard', 'overview');
        break;
      case 'onboard':
        if (roleView === 'manager') openModule('farmer_onboard', 'onboard');
        else openModule('procurement', page);
        break;
      case 'rate_sheet':
        if (roleView === 'manager') openModule('milk_rate_sheet', 'sheet');
        else openModule('procurement', page);
        break;
      case 'collection':
      case 'farmers':
      case 'rates':
      case 'purchases':
        if (roleView === 'manager') openModule('milk_rate_sheet', 'settings');
        else openModule('procurement', page);
        break;
      case 'pos':
      case 'customers':
      case 'delivery':
        openModule('sales', page);
        break;
      case 'inventory':
      case 'processing':
        openModule('inventory_plant', page);
        break;
      case 'accounting':
      case 'employees':
        openModule('finance_team', page);
        break;
      case 'reports':
        openModule('reports', 'reports');
        break;
      case 'setup':
        openModule('setup', 'profile');
        break;
      case 'admin':
        openModule('superadmin', 'tenants');
        break;
    }
  };

  const setRoleView = (role: UserRoleView) => {
    setRoleViewState(role);
    if (role === 'manager' && selectedBranchId === 'ALL' && INITIAL_BRANCHES[0]) {
      setSelectedBranchId(INITIAL_BRANCHES[0].id);
    } else if (role === 'admin' || role === 'superadmin') {
      setSelectedBranchId('ALL');
    }
    if (role === 'superadmin') {
      openModule('superadmin', 'tenants');
    } else if (role === 'manager') {
      openModule('farmer_onboard', 'onboard');
    } else {
      openModule('dashboard', 'overview');
    }
  };

  const [initialSnapshot] = useState<PersistedLedgerSnapshot | null>(() => loadLedgerSnapshot());
  const [business, setBusiness] = useState<BusinessProfile>(INITIAL_BUSINESS);
  const [branches, setBranches] = useState<Branch[]>(INITIAL_BRANCHES);
  const [farmers, setFarmers] = useState<Farmer[]>(() => initialSnapshot?.farmers ?? INITIAL_FARMERS);
  const [rateConfigs, setRateConfigs] = useState<MilkRateConfig[]>(INITIAL_RATE_CONFIGS);
  const [rateHistory, setRateHistory] = useState<RateHistoryItem[]>(INITIAL_RATE_HISTORY);
  const [collections, setCollections] = useState<MilkCollection[]>(() => initialSnapshot?.collections ?? INITIAL_COLLECTIONS);
  const [purchases, setPurchases] = useState<MilkPurchase[]>(INITIAL_PURCHASES);
  const [customers, setCustomers] = useState<Customer[]>(INITIAL_CUSTOMERS);
  const [deliveries, setDeliveries] = useState<DeliveryRecord[]>(INITIAL_DELIVERIES);
  const [products, setProducts] = useState<DairyProduct[]>(() => initialSnapshot?.products ?? INITIAL_PRODUCTS);
  const [stockMovements, setStockMovements] = useState<StockMovement[]>(
    () => initialSnapshot?.stockMovements ?? INITIAL_STOCK_MOVEMENTS
  );
  const [processingBatches, setProcessingBatches] = useState<ProcessingBatch[]>(INITIAL_PROCESSING_BATCHES);
  const [posInvoices, setPosInvoices] = useState<PosInvoice[]>(INITIAL_POS_INVOICES);
  const [payments, setPayments] = useState<PaymentTransaction[]>(() => initialSnapshot?.payments ?? INITIAL_PAYMENTS);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>(INITIAL_EXPENSES);
  const [employees, setEmployees] = useState<Employee[]>(INITIAL_EMPLOYEES);
  const [tenants, setTenants] = useState<TenantBusiness[]>(INITIAL_TENANTS);
  const [plans, setPlans] = useState<SubscriptionPlanConfig[]>(INITIAL_PLANS);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() => initialSnapshot?.auditLogs ?? INITIAL_AUDIT_LOGS);
  const [notifications, setNotifications] = useState<AppNotification[]>(INITIAL_NOTIFICATIONS);
  const [rateSheetOverrides, setRateSheetOverrides] = useState<Record<string, number>>({});
  const [savedRateSheets, setSavedRateSheets] = useState<SavedRateSheet[]>(INITIAL_SAVED_RATE_SHEETS);
  const [farmerPurchases, setFarmerPurchases] = useState<FarmerPurchase[]>(
    () => initialSnapshot?.farmerPurchases ?? INITIAL_FARMER_PURCHASES
  );
  const [farmerPayments, setFarmerPayments] = useState<FarmerPaymentRecord[]>(
    () => initialSnapshot?.farmerPayments ?? INITIAL_FARMER_PAYMENTS
  );
  const [farmerDeductions, setFarmerDeductions] = useState<FarmerDeduction[]>(
    () => initialSnapshot?.farmerDeductions ?? INITIAL_FARMER_DEDUCTIONS
  );
  const [farmerLedgerEntries, setFarmerLedgerEntries] = useState<FarmerLedgerEntry[]>(
    () => initialSnapshot?.farmerLedgerEntries ?? INITIAL_FARMER_LEDGER_ENTRIES
  );
  const [customFarmerProducts, setCustomFarmerProducts] = useState<CustomProductConfig[]>(
    () => initialSnapshot?.customFarmerProducts ?? []
  );
  const [managerLedgerPermissions, setManagerLedgerPermissions] = useState<Partial<FarmerLedgerPermissionSet>>({});
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const effectiveLedgerPermissions = useMemo(
    () => getEffectivePermissions(roleView, managerLedgerPermissions),
    [roleView, managerLedgerPermissions]
  );

  useEffect(() => {
    try {
      const snapshot: PersistedLedgerSnapshot = {
        farmerPurchases,
        farmerPayments,
        farmerDeductions,
        farmerLedgerEntries,
        customFarmerProducts,
        farmers,
        collections,
        payments,
        products,
        stockMovements,
        auditLogs,
      };
      window.localStorage.setItem(LEDGER_STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Ignore storage quota or restricted mode errors
    }
  }, [
    farmerPurchases,
    farmerPayments,
    farmerDeductions,
    farmerLedgerEntries,
    customFarmerProducts,
    farmers,
    collections,
    payments,
    products,
    stockMovements,
    auditLogs,
  ]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [darkMode]);

  const notify = (title: string, description?: string, type: ToastMessage['type'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, title, description, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  };

  const dismissToast = (id: string) => setToasts((prev) => prev.filter((t) => t.id !== id));

  const logAudit = (module: string, action: string, details: string) => {
    const nowTime = new Date().toTimeString().slice(0, 5);
    setAuditLogs((prev) => [
      { id: `aud-${Date.now()}`, timestamp: `${TODAY} ${nowTime}`, actor: business.ownerName, module, action, details },
      ...prev,
    ]);
  };

  const toggleDarkMode = () => setDarkMode((d) => !d);

  const toggleOfflineMode = () => {
    setIsOfflineMode((prev) => {
      const next = !prev;
      notify(
        next ? 'Offline Mode Enabled' : 'Back Online',
        next ? 'Collection entries will queue locally until synced.' : 'Connection restored. Ready to sync.',
        next ? 'warning' : 'success'
      );
      return next;
    });
  };

  const syncOfflineQueue = () => {
    if (offlinePendingCount === 0) {
      notify('All Synced', 'No pending offline records.', 'info');
      return;
    }
    const count = offlinePendingCount;
    setOfflinePendingCount(0);
    setIsOfflineMode(false);
    notify('Offline Queue Synced', `${count} offline entry(s) synchronized to cloud ledger.`, 'success');
  };

  const loginUser = (email: string) => {
    setIsAuthenticated(true);
    setBusiness((b) => ({ ...b, email }));
    setCurrentPage('dashboard');
    notify('Welcome to Smart Dairy ERP', `Signed in as ${email}`);
  };

  const logoutUser = () => {
    setIsAuthenticated(false);
    setCurrentPage('setup');
    notify('Signed Out', 'You have safely exited your session.', 'info');
  };

  const updateBusiness = (patch: Partial<BusinessProfile>) => {
    setBusiness((prev) => ({ ...prev, ...patch }));
    logAudit('Business Setup', 'Updated Profile', `Updated ${Object.keys(patch).join(', ')}`);
    notify('Business Profile Saved', 'Your dairy settings have been updated.');
  };

  const addBranch = (b: Omit<Branch, 'id'>) => {
    const newBranch: Branch = { ...b, id: `br-${Date.now()}` };
    setBranches((prev) => [...prev, newBranch]);
    logAudit('Branches', 'Added Branch', `${b.name} (${b.code})`);
    notify('Branch Added', `${b.name} is now active.`);
  };

  const calculateMilkRate = (
    milkType: 'Cow' | 'Buffalo',
    fat: number,
    snf: number,
    qtyL: number,
    farmer?: Farmer
  ) => {
    const cfg = rateConfigs.find((r) => r.milkType === milkType) || rateConfigs[0];
    let grade: 'A+' | 'A' | 'B' | 'Rejected' = 'A';
    if (fat < cfg.minFat - 0.5 || snf < cfg.minSnf - 0.5) grade = 'Rejected';
    else if (fat >= cfg.minFat + 0.8 && snf >= cfg.minSnf + 0.4) grade = 'A+';
    else if (fat < cfg.minFat || snf < cfg.minSnf) grade = 'B';

    if (farmer?.customRatePerLitre) {
      const ratePerL = Number(farmer.customRatePerLitre.toFixed(2));
      return {
        ratePerL,
        totalAmount: Number((ratePerL * qtyL).toFixed(2)),
        breakdown: `Farmer Custom Contract Rate ₹${ratePerL.toFixed(2)}/L`,
        grade,
      };
    }

    let rate = cfg.baseRate;
    let breakdown = '';

    if (cfg.formulaType === 'FAT_SNF_MIX') {
      const fatPart = fat * cfg.fatMultiplier * (cfg.fatWeightPct / 100);
      const snfPart = snf * cfg.snfMultiplier * (cfg.snfWeightPct / 100);
      rate = cfg.baseRate + fatPart + snfPart;
      breakdown = `Base ₹${cfg.baseRate} + FAT(${fat}×${cfg.fatMultiplier}×${cfg.fatWeightPct}%) + SNF(${snf}×${cfg.snfMultiplier}×${cfg.snfWeightPct}%)`;
    } else if (cfg.formulaType === 'FAT_ONLY') {
      rate = cfg.baseRate + fat * cfg.fatMultiplier;
      breakdown = `Base ₹${cfg.baseRate} + FAT(${fat}×${cfg.fatMultiplier})`;
    } else {
      rate = cfg.baseRate + (fat >= cfg.minFat ? 4 : 0);
      breakdown = `Flat Base ₹${cfg.baseRate} + Quality Bonus`;
    }

    if (qtyL >= cfg.qtyBonusThresholdL && cfg.qtyBonusPerL > 0) {
      rate += cfg.qtyBonusPerL;
      breakdown += ` + Qty Bonus ₹${cfg.qtyBonusPerL}`;
    }

    const ratePerL = Number(rate.toFixed(2));
    return {
      ratePerL,
      totalAmount: Number((ratePerL * qtyL).toFixed(2)),
      breakdown,
      grade,
    };
  };

  const calculateRateFromFatLr = (milkType: 'Cow' | 'Buffalo', fat: number, lr: number, qtyL = 1) => {
    const cfg = rateConfigs.find((r) => r.milkType === milkType) || rateConfigs[0];
    // Standard Indian dairy co-op (Sanchi / IS) LR-to-SNF formula: SNF = LR/4 + 0.21*FAT + 0.36
    const snf = Number((lr / 4 + 0.21 * fat + 0.36).toFixed(2));
    const ts = Number((fat + snf).toFixed(2));
    const baseCalc = calculateMilkRate(milkType, fat, snf, qtyL);
    const key = `${milkType}-${fat.toFixed(1)}-${lr}`;
    const hasOverride = Object.prototype.hasOwnProperty.call(rateSheetOverrides, key);
    const ratePerL = hasOverride ? rateSheetOverrides[key] : baseCalc.ratePerL;
    const isLowQuality = fat < cfg.minFat || lr < cfg.minLr;
    return {
      snf,
      ts,
      ratePerL,
      totalAmount: Number((ratePerL * qtyL).toFixed(2)),
      isLowQuality,
      isCustomOverride: hasOverride,
      grade: isLowQuality && baseCalc.grade === 'A+' ? 'B' : baseCalc.grade,
    };
  };

  const setRateCellOverride = (milkType: 'Cow' | 'Buffalo', fat: number, lr: number, rate: number) => {
    const key = `${milkType}-${fat.toFixed(1)}-${lr}`;
    setRateSheetOverrides((prev) => ({ ...prev, [key]: Number(rate.toFixed(2)) }));
  };

  const resetRateSheetOverrides = (milkType: 'Cow' | 'Buffalo') => {
    setRateSheetOverrides((prev) => {
      const next: Record<string, number> = {};
      Object.entries(prev).forEach(([k, v]) => {
        if (!k.startsWith(`${milkType}-`)) next[k] = v;
      });
      return next;
    });
    notify('Sheet Reset', `${milkType} manual rate edits cleared back to formula.`);
  };

  const saveRateSheet = (sheet: Omit<SavedRateSheet, 'id' | 'updatedAt'> & { id?: string }): SavedRateSheet => {
    const id = sheet.id || `rs-${Date.now()}`;
    const saved: SavedRateSheet = {
      ...sheet,
      id,
      updatedAt: TODAY,
    };
    setSavedRateSheets((prev) => {
      const exists = prev.some((s) => s.id === id);
      const updated = exists ? prev.map((s) => (s.id === id ? saved : s)) : [saved, ...prev];
      if (saved.active) {
        return updated.map((s) => (s.id !== saved.id ? { ...s, active: false } : s));
      }
      return updated;
    });
    notify('Rate Sheet Saved', `"${saved.name}" saved.`);
    return saved;
  };

  const deleteRateSheet = (id: string) => {
    const target = savedRateSheets.find((s) => s.id === id);
    setSavedRateSheets((prev) => {
      const remaining = prev.filter((s) => s.id !== id);
      if (target?.active && remaining.length > 0 && !remaining.some((s) => s.active)) {
        return remaining.map((s, idx) => (idx === 0 ? { ...s, active: true } : s));
      }
      return remaining;
    });
    if (target) notify('Rate Sheet Deleted', `"${target.name}" removed.`, 'info');
  };

  const activateRateSheet = (id: string) => {
    const target = savedRateSheets.find((s) => s.id === id);
    if (!target || target.active) return;
    setSavedRateSheets((prev) =>
      prev.map((s) => ({ ...s, active: s.id === id }))
    );
    notify('Active Rate Sheet Updated', `"${target.name}" is now active.`);
  };

  const updateRateConfig = (config: MilkRateConfig) => {
    setRateConfigs((prev) => prev.map((c) => (c.milkType === config.milkType ? config : c)));
    setRateHistory((prev) => [
      {
        id: `rh-${Date.now()}`,
        effectiveDate: config.effectiveDate,
        milkType: config.milkType,
        formulaLabel: config.formulaType.replace(/_/g, ' '),
        baseRate: config.baseRate,
        fatMultiplier: config.fatMultiplier,
        snfMultiplier: config.snfMultiplier,
        changedBy: business.ownerName,
      },
      ...prev,
    ]);
    logAudit('Rate Engine', 'Updated Rate Chart', `${config.milkType} Milk base ₹${config.baseRate}/L`);
    notify('Milk Rate Updated', `${config.milkType} milk pricing formula saved.`);
  };

  const addFarmer = (f: Omit<Farmer, 'id' | 'code' | 'totalSuppliedL' | 'pendingBalance' | 'joinedDate'>) => {
    const newFarmer: Farmer = {
      ...f,
      id: `f-${Date.now()}`,
      code: `FRM-${101 + farmers.length}`,
      totalSuppliedL: 0,
      pendingBalance: 0,
      joinedDate: TODAY,
    };
    setFarmers((prev) => [newFarmer, ...prev]);
    logAudit('Farmers', 'Added Farmer', `${newFarmer.name} (${newFarmer.code})`);
    notify('Farmer Added', `${newFarmer.name} registered with ID ${newFarmer.code}`);
    return newFarmer;
  };

  const updateFarmer = (id: string, patch: Partial<Farmer>) => {
    setFarmers((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));
    notify('Farmer Updated', 'Farmer record updated successfully.');
  };

  const deleteFarmer = (id: string) => {
    const target = farmers.find((f) => f.id === id);
    setFarmers((prev) => prev.filter((f) => f.id !== id));
    if (target) notify('Farmer Removed', `${target.name} removed from directory.`, 'info');
  };

  const addCollection = (input: {
    farmerId: string;
    milkType: 'Cow' | 'Buffalo';
    shift: 'Morning' | 'Evening';
    quantityL: number;
    fat: number;
    snf: number;
    clr: number;
    overrideRatePerL?: number;
    overrideBreakdown?: string;
  }) => {
    const farmer = farmers.find((f) => f.id === input.farmerId)!;
    const calc = calculateMilkRate(input.milkType, input.fat, input.snf, input.quantityL, farmer);
    const ratePerL =
      input.overrideRatePerL !== undefined
        ? Number(input.overrideRatePerL.toFixed(2))
        : calc.ratePerL;
    const totalAmount = Number((ratePerL * input.quantityL).toFixed(2));
    const rateBreakdown = input.overrideBreakdown || calc.breakdown;
    const branchId = selectedBranchId === 'ALL' ? farmer.branchId : selectedBranchId;
    const receiptNo = `MC-${2606 + collections.length}`;
    const time = new Date().toTimeString().slice(0, 5);

    const newCol: MilkCollection = {
      id: `col-${Date.now()}`,
      receiptNo,
      date: TODAY,
      time,
      shift: input.shift,
      farmerId: farmer.id,
      farmerName: farmer.name,
      farmerCode: farmer.code,
      milkType: input.milkType,
      quantityL: input.quantityL,
      fat: input.fat,
      snf: input.snf,
      clr: input.clr,
      qualityGrade: calc.grade,
      ratePerL,
      totalAmount,
      rateBreakdown,
      branchId,
      operator: 'Harish Patel',
    };

    setCollections((prev) => [newCol, ...prev]);

    // Sync Milk Earnings into Farmer Financial Ledger (preventing duplicates)
    let nextLedger = farmerLedgerEntries;
    if (!isDuplicateLedgerSource(farmerLedgerEntries, 'Collection', newCol.id)) {
      const txnNum = 10001 + farmerLedgerEntries.length;
      const milkLedgerEntry: FarmerLedgerEntry = {
        id: `fl-col-${newCol.id}`,
        transactionId: `TXN-${txnNum}`,
        farmerId: farmer.id,
        farmerName: farmer.name,
        farmerCode: farmer.code,
        branchId,
        date: TODAY,
        time,
        dateTime: `${TODAY} ${time}`,
        description: `${input.shift} ${input.milkType} Milk (${input.quantityL}L @ ₹${ratePerL}/L • FAT ${input.fat}%, LR ${input.clr})`,
        transactionType: 'Milk Earnings',
        creditAmount: totalAmount,
        debitAmount: 0,
        affectsBalance: true,
        paymentMethod: 'Milk Collection',
        referenceNo: receiptNo,
        sourceType: 'Collection',
        sourceId: newCol.id,
        status: 'Active',
        remarks: rateBreakdown,
        addedBy: newCol.operator,
        addedByRole: roleView,
      };
      nextLedger = [milkLedgerEntry, ...farmerLedgerEntries];
      setFarmerLedgerEntries(nextLedger);
    }

    const syncedBalance = computeFarmerSignedBalance(farmer.id, nextLedger, farmerPurchases);
    setFarmers((prev) =>
      prev.map((f) =>
        f.id === farmer.id
          ? {
              ...f,
              totalSuppliedL: Number((f.totalSuppliedL + input.quantityL).toFixed(2)),
              pendingBalance: syncedBalance.netPayable,
            }
          : f
      )
    );
    setBranches((prev) =>
      prev.map((b) =>
        b.id === branchId
          ? {
              ...b,
              rawCowMilkL: input.milkType === 'Cow' ? Number((b.rawCowMilkL + input.quantityL).toFixed(1)) : b.rawCowMilkL,
              rawBuffaloMilkL:
                input.milkType === 'Buffalo' ? Number((b.rawBuffaloMilkL + input.quantityL).toFixed(1)) : b.rawBuffaloMilkL,
            }
          : b
      )
    );
    setStockMovements((prev) => [
      {
        id: `sm-${Date.now()}`,
        dateTime: `${TODAY} ${time}`,
        itemName: `Raw ${input.milkType} Milk`,
        itemType: 'Raw Milk',
        changeQty: input.quantityL,
        unit: 'L',
        reason: 'Collection',
        referenceNo: receiptNo,
        branchId,
        performedBy: 'Collection Desk',
      },
      ...prev,
    ]);

    if (isOfflineMode) {
      setOfflinePendingCount((c) => c + 1);
    }

    logAudit('Milk Collection', 'Recorded Intake', `${receiptNo} — ${input.quantityL}L ${input.milkType} (${farmer.name})`);
    notify(
      `Collected ${input.quantityL}L (${receiptNo})`,
      `${farmer.name} • ₹${totalAmount.toFixed(2)} @ ₹${ratePerL}/L`
    );
    return newCol;
  };

  const updateCollection = (
    id: string,
    patch: {
      milkType?: 'Cow' | 'Buffalo';
      shift?: 'Morning' | 'Evening';
      quantityL?: number;
      fat?: number;
      snf?: number;
      clr?: number;
      ratePerL?: number;
      rateBreakdown?: string;
    }
  ) => {
    const existing = collections.find((c) => c.id === id);
    if (!existing) return;

    const nextQty = patch.quantityL ?? existing.quantityL;
    const nextFat = patch.fat ?? existing.fat;
    const nextSnf = patch.snf ?? existing.snf;
    const nextClr = patch.clr ?? existing.clr;
    const nextRate = Number((patch.ratePerL ?? existing.ratePerL).toFixed(2));
    const nextTotal = Number((nextQty * nextRate).toFixed(2));
    const nextMilkType = patch.milkType ?? existing.milkType;
    const nextShift = patch.shift ?? existing.shift;
    const nextBreakdown =
      patch.rateBreakdown ??
      `Updated Rate ₹${nextRate.toFixed(2)}/L (FAT ${nextFat.toFixed(1)}%, LR ${nextClr})`;

    const updated: MilkCollection = {
      ...existing,
      milkType: nextMilkType,
      shift: nextShift,
      quantityL: nextQty,
      fat: nextFat,
      snf: nextSnf,
      clr: nextClr,
      ratePerL: nextRate,
      totalAmount: nextTotal,
      rateBreakdown: nextBreakdown,
    };

    const qtyDelta = nextQty - existing.quantityL;
    const amtDelta = roundCurrency(nextTotal - existing.totalAmount);

    setCollections((prev) => prev.map((c) => (c.id === id ? updated : c)));

    let nextLedger = farmerLedgerEntries;
    if (amtDelta !== 0) {
      const nowTime = new Date().toTimeString().slice(0, 5);
      const txnNum = 10001 + farmerLedgerEntries.length;
      const correctionEntry: FarmerLedgerEntry = {
        id: `fl-adj-${Date.now()}`,
        transactionId: `TXN-${txnNum}`,
        farmerId: existing.farmerId,
        farmerName: existing.farmerName,
        farmerCode: existing.farmerCode,
        branchId: existing.branchId,
        date: TODAY,
        time: nowTime,
        dateTime: `${TODAY} ${nowTime}`,
        description: `Milk Rate/Qty Correction for ${existing.receiptNo} (₹${existing.totalAmount.toFixed(2)} → ₹${nextTotal.toFixed(2)})`,
        transactionType: 'Adjustment',
        creditAmount: amtDelta > 0 ? amtDelta : 0,
        debitAmount: amtDelta < 0 ? Math.abs(amtDelta) : 0,
        affectsBalance: true,
        paymentMethod: 'Milk Collection Edit',
        referenceNo: existing.receiptNo,
        sourceType: 'Collection',
        sourceId: `${existing.id}-edit-${Date.now()}`,
        status: 'Active',
        remarks: nextBreakdown,
        addedBy: getActorName(),
        addedByRole: roleView,
      };
      nextLedger = [correctionEntry, ...farmerLedgerEntries];
      setFarmerLedgerEntries(nextLedger);
    }

    const syncedBalance = computeFarmerSignedBalance(existing.farmerId, nextLedger, farmerPurchases);
    setFarmers((prev) =>
      prev.map((f) =>
        f.id === existing.farmerId
          ? {
              ...f,
              totalSuppliedL: Math.max(0, Number((f.totalSuppliedL + qtyDelta).toFixed(2))),
              pendingBalance: syncedBalance.netPayable,
            }
          : f
      )
    );
    logAudit(
      'Milk Collection',
      'Updated Collection Entry',
      `${existing.receiptNo} — FAT ${nextFat}%, LR ${nextClr}, Rate ₹${nextRate}/L, Total ₹${nextTotal}`
    );
    notify(
      'Collection Updated',
      `${existing.farmerName} (${existing.receiptNo}) updated to ₹${nextRate}/L • Total ₹${nextTotal.toFixed(2)}`
    );
  };

  const deleteCollection = (id: string) => {
    const col = collections.find((c) => c.id === id);
    if (!col) return;
    setCollections((prev) => prev.filter((c) => c.id !== id));

    const nowTime = new Date().toTimeString().slice(0, 5);
    const txnNum = 10001 + farmerLedgerEntries.length;
    const reversalKey = `col-del-${col.id}`;
    let nextLedger = farmerLedgerEntries;
    if (!isDuplicateLedgerSource(farmerLedgerEntries, 'Reversal', reversalKey)) {
      const reversalEntry: FarmerLedgerEntry = {
        id: `fl-rev-col-${Date.now()}`,
        transactionId: `TXN-${txnNum}`,
        farmerId: col.farmerId,
        farmerName: col.farmerName,
        farmerCode: col.farmerCode,
        branchId: col.branchId,
        date: TODAY,
        time: nowTime,
        dateTime: `${TODAY} ${nowTime}`,
        description: `Reversal of deleted milk entry ${col.receiptNo} (${col.quantityL}L ${col.milkType})`,
        transactionType: 'Adjustment',
        creditAmount: 0,
        debitAmount: col.totalAmount,
        affectsBalance: true,
        paymentMethod: 'Collection Reversal',
        referenceNo: col.receiptNo,
        sourceType: 'Reversal',
        sourceId: reversalKey,
        status: 'Active',
        remarks: 'Authorized milk collection deletion reversal',
        addedBy: getActorName(),
        addedByRole: roleView,
      };
      nextLedger = [reversalEntry, ...farmerLedgerEntries];
      setFarmerLedgerEntries(nextLedger);
    }

    const syncedBalance = computeFarmerSignedBalance(col.farmerId, nextLedger, farmerPurchases);
    setFarmers((prev) =>
      prev.map((f) =>
        f.id === col.farmerId
          ? {
              ...f,
              totalSuppliedL: Math.max(0, Number((f.totalSuppliedL - col.quantityL).toFixed(2))),
              pendingBalance: syncedBalance.netPayable,
            }
          : f
      )
    );
    logAudit('Milk Collection', 'Deleted Entry (Authorized)', `${col.receiptNo} removed & reversed in ledger`);
    notify('Collection Entry Reversed', `${col.receiptNo} reversed from farmer ledger.`, 'warning');
  };

  const addPurchase = (p: Omit<MilkPurchase, 'id' | 'invoiceNo'>) => {
    const invoiceNo = `PUR-${903 + purchases.length}`;
    const newPur: MilkPurchase = { ...p, id: `pur-${Date.now()}`, invoiceNo };
    setPurchases((prev) => [newPur, ...prev]);
    setStockMovements((prev) => [
      {
        id: `sm-${Date.now()}`,
        dateTime: `${p.date} ${new Date().toTimeString().slice(0, 5)}`,
        itemName: `Raw ${p.milkType} Milk`,
        itemType: 'Raw Milk',
        changeQty: p.quantityL,
        unit: 'L',
        reason: 'Purchase',
        referenceNo: invoiceNo,
        branchId: p.branchId,
        performedBy: business.ownerName,
      },
      ...prev,
    ]);
    notify('Milk Purchase Saved', `${invoiceNo} — ${p.quantityL}L from ${p.supplierName}`);
  };

  const addCustomer = (c: Omit<Customer, 'id' | 'code'>) => {
    const code = `CUS-${201 + customers.length}`;
    setCustomers((prev) => [{ ...c, id: `c-${Date.now()}`, code }, ...prev]);
    notify('Customer Added', `${c.name} (${code}) created.`);
  };

  const updateCustomer = (id: string, patch: Partial<Customer>) => {
    setCustomers((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    notify('Customer Updated', 'Subscription & details saved.');
  };

  const updateDeliveryStatus = (id: string, deliveredQtyL: number, status: DeliveryRecord['status']) => {
    const target = deliveries.find((d) => d.id === id);
    if (!target) return;
    const undeliveredQtyL = Math.max(0, Number((target.scheduledQtyL - deliveredQtyL).toFixed(1)));
    const amount = Number((deliveredQtyL * target.ratePerL).toFixed(2));

    setDeliveries((prev) =>
      prev.map((d) => (d.id === id ? { ...d, deliveredQtyL, undeliveredQtyL, status, amount } : d))
    );

    if (deliveredQtyL > 0 && target.status !== 'Delivered') {
      setStockMovements((prev) => [
        {
          id: `sm-${Date.now()}`,
          dateTime: `${TODAY} ${new Date().toTimeString().slice(0, 5)}`,
          itemName: `${target.milkType} Milk (Delivery)`,
          itemType: 'Processed Milk',
          changeQty: -deliveredQtyL,
          unit: 'L',
          reason: 'Delivery',
          referenceNo: target.route,
          branchId: target.branchId,
          performedBy: target.deliveryPerson,
        },
        ...prev,
      ]);
      setBranches((prev) =>
        prev.map((b) =>
          b.id === target.branchId
            ? { ...b, processedMilkL: Math.max(0, Number((b.processedMilkL - deliveredQtyL).toFixed(1))) }
            : b
        )
      );
    }

    notify('Delivery Updated', `${target.customerName}: ${status} (${deliveredQtyL}L)`);
  };

  const addDelivery = (d: Omit<DeliveryRecord, 'id'>) => {
    setDeliveries((prev) => [{ ...d, id: `del-${Date.now()}` }, ...prev]);
    notify('Delivery Scheduled', `${d.customerName} added to ${d.route}`);
  };

  const addProduct = (p: Omit<DairyProduct, 'id'>) => {
    setProducts((prev) => [{ ...p, id: `p-${Date.now()}` }, ...prev]);
    notify('Product Added', `${p.name} added to catalog.`);
  };

  const updateProduct = (id: string, patch: Partial<DairyProduct>) => {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const updated = { ...p, ...patch };
        updated.status = updated.stockQty <= updated.minStockAlert ? 'Low Stock' : 'Active';
        return updated;
      })
    );
    notify('Product Updated', 'Product details & stock thresholds updated.');
  };

  const deleteProduct = (id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    notify('Product Deleted', 'Removed from product catalog.', 'info');
  };

  const recordStockAdjustment = (input: {
    productId?: string;
    itemName: string;
    itemType: StockMovement['itemType'];
    changeQty: number;
    unit: string;
    reason: StockMovement['reason'];
    branchId: string;
  }) => {
    if (input.productId) {
      setProducts((prev) =>
        prev.map((p) => {
          if (p.id !== input.productId) return p;
          const nextQty = Math.max(0, roundQty(p.stockQty + input.changeQty));
          const cfg = getProductEffectiveConfig(p);
          const currentBase = getProductBaseStock(p);
          const baseDelta =
            cfg.packageSize &&
            cfg.packageSize > 0 &&
            cfg.packageSizeUnit === cfg.baseUnit &&
            p.unit.toLowerCase() !== cfg.baseUnit.toLowerCase()
              ? roundQty(input.changeQty * cfg.packageSize)
              : input.changeQty;
          const nextBaseQty = Math.max(0, roundQty(currentBase + baseDelta));
          return {
            ...p,
            stockQty: nextQty,
            baseStockQty: nextBaseQty,
            status: nextQty <= p.minStockAlert ? 'Low Stock' : 'Active',
          };
        })
      );
    }
    setStockMovements((prev) => [
      {
        id: `sm-${Date.now()}`,
        dateTime: `${TODAY} ${new Date().toTimeString().slice(0, 5)}`,
        itemName: input.itemName,
        itemType: input.itemType,
        changeQty: input.changeQty,
        unit: input.unit,
        reason: input.reason,
        referenceNo: `ADJ-${Math.floor(100 + Math.random() * 899)}`,
        branchId: input.branchId,
        performedBy: business.ownerName,
      },
      ...prev,
    ]);
    notify('Stock Movement Recorded', `${input.itemName} (${input.changeQty > 0 ? '+' : ''}${input.changeQty} ${input.unit})`);
  };

  const addProcessingBatch = (b: Omit<ProcessingBatch, 'id' | 'batchNo'>) => {
    const batchNo = `PB-${304 + processingBatches.length}`;
    const newBatch: ProcessingBatch = { ...b, id: `pb-${Date.now()}`, batchNo };
    setProcessingBatches((prev) => [newBatch, ...prev]);

    // Deduct raw milk & add stock movement
    setBranches((prev) =>
      prev.map((br) =>
        br.id === b.branchId
          ? {
              ...br,
              rawCowMilkL:
                b.rawMilkType === 'Cow' ? Math.max(0, br.rawCowMilkL - b.inputMilkL) : br.rawCowMilkL,
              rawBuffaloMilkL:
                b.rawMilkType === 'Buffalo' ? Math.max(0, br.rawBuffaloMilkL - b.inputMilkL) : br.rawBuffaloMilkL,
            }
          : br
      )
    );
    setStockMovements((prev) => [
      {
        id: `sm-out-${Date.now()}`,
        dateTime: `${b.date} ${new Date().toTimeString().slice(0, 5)}`,
        itemName: b.targetProduct,
        itemType: 'Product',
        changeQty: b.outputQty,
        unit: b.outputUnit,
        reason: 'Processing Output',
        referenceNo: batchNo,
        branchId: b.branchId,
        performedBy: 'Plant Tech',
      },
      {
        id: `sm-in-${Date.now() + 1}`,
        dateTime: `${b.date} ${new Date().toTimeString().slice(0, 5)}`,
        itemName: `Raw ${b.rawMilkType} Milk`,
        itemType: 'Raw Milk',
        changeQty: -b.inputMilkL,
        unit: 'L',
        reason: 'Processing Input',
        referenceNo: batchNo,
        branchId: b.branchId,
        performedBy: 'Plant Tech',
      },
      ...prev,
    ]);
    notify('Processing Batch Completed', `${batchNo}: Produced ${b.outputQty} ${b.outputUnit} of ${b.targetProduct}`);
  };

  const createPosInvoice = (inv: Omit<PosInvoice, 'id' | 'invoiceNo' | 'dateTime'>) => {
    const invoiceNo = `INV-${4404 + posInvoices.length}`;
    const dateTime = `${TODAY} ${new Date().toTimeString().slice(0, 5)}`;
    const newInv: PosInvoice = { ...inv, id: `inv-${Date.now()}`, invoiceNo, dateTime };

    setPosInvoices((prev) => [newInv, ...prev]);

    // Deduct product stock
    setProducts((prev) =>
      prev.map((prod) => {
        const sold = inv.items.find((i) => i.productId === prod.id);
        if (!sold) return prod;
        const nextQty = Math.max(0, prod.stockQty - sold.qty);
        return { ...prod, stockQty: nextQty, status: nextQty <= prod.minStockAlert ? 'Low Stock' : 'Active' };
      })
    );

    // Record stock movements
    const movements: StockMovement[] = inv.items.map((item, idx) => ({
      id: `sm-pos-${Date.now()}-${idx}`,
      dateTime,
      itemName: item.name,
      itemType: 'Product',
      changeQty: -item.qty,
      unit: 'Unit',
      reason: 'POS Sale',
      referenceNo: invoiceNo,
      branchId: inv.branchId,
      performedBy: 'POS Counter',
    }));
    setStockMovements((prev) => [...movements, ...prev]);

    // Update customer dues if credit/partial
    if (inv.customerId && inv.dueAmount > 0) {
      setCustomers((prev) =>
        prev.map((c) => (c.id === inv.customerId ? { ...c, pendingDues: Number((c.pendingDues + inv.dueAmount).toFixed(2)) } : c))
      );
    }

    logAudit('POS Billing', 'Created Invoice', `${invoiceNo} — ₹${inv.grandTotal.toFixed(2)} (${inv.paymentMode})`);
    notify(`Invoice ${invoiceNo} Generated`, `Total ₹${inv.grandTotal.toFixed(2)} • ${inv.paymentMode}`);
    return newInv;
  };

  const returnPosInvoice = (id: string) => {
    const inv = posInvoices.find((i) => i.id === id);
    if (!inv || inv.status === 'Returned') return;
    setPosInvoices((prev) => prev.map((i) => (i.id === id ? { ...i, status: 'Returned' } : i)));
    setProducts((prev) =>
      prev.map((prod) => {
        const item = inv.items.find((it) => it.productId === prod.id);
        if (!item) return prod;
        const nextQty = prod.stockQty + item.qty;
        return { ...prod, stockQty: nextQty, status: nextQty <= prod.minStockAlert ? 'Low Stock' : 'Active' };
      })
    );
    notify('Sales Return Processed', `${inv.invoiceNo} returned and stock restored.`, 'warning');
  };

  const getActorName = () => {
    if (roleView === 'superadmin') return `${business.ownerName} (Super Admin)`;
    if (roleView === 'admin') return `${business.ownerName} (Admin)`;
    if (roleView === 'manager') {
      const br = branches.find((b) => b.id === selectedBranchId);
      return br?.manager || 'Vikram Desai';
    }
    return 'Dairy Staff';
  };

  const addPayment = (p: Omit<PaymentTransaction, 'id' | 'voucherNo'>) => {
    const voucherNo = `VCH-${705 + payments.length}`;
    const newPay: PaymentTransaction = { ...p, id: `pay-${Date.now()}`, voucherNo };
    setPayments((prev) => [newPay, ...prev]);

    if (p.partyType === 'Farmer') {
      const farmer = farmers.find((f) => f.id === p.partyId);
      const nowTime = new Date().toTimeString().slice(0, 5);
      const prevBal = computeFarmerSignedBalance(p.partyId, farmerLedgerEntries, farmerPurchases);
      const receiptNo = `PAY-${5001 + farmerPayments.length}`;
      const fPayId = `fpay-${Date.now()}`;
      const method: FarmerPaymentMethod =
        p.mode === 'Cash' ? 'Cash' : p.mode === 'UPI' ? 'UPI' : 'Bank Transfer';

      const newFarmerPay: FarmerPaymentRecord = {
        id: fPayId,
        receiptNo,
        voucherNo,
        farmerId: p.partyId,
        farmerName: p.partyName,
        farmerCode: farmer?.code || '',
        branchId: p.branchId,
        amount: p.amount,
        paymentDate: p.date,
        createdAt: `${p.date} ${nowTime}`,
        method,
        reference: p.reference,
        remarks: `${p.paymentType} payout via ${p.mode}`,
        addedBy: getActorName(),
        previousBalance: prevBal.rawBalance,
        remainingBalance: roundCurrency(prevBal.rawBalance - p.amount),
        status: 'Active',
      };
      const newLedgerEntry: FarmerLedgerEntry = {
        id: `fl-pay-${fPayId}`,
        transactionId: `TXN-${10001 + farmerLedgerEntries.length}`,
        farmerId: p.partyId,
        farmerName: p.partyName,
        farmerCode: farmer?.code || '',
        branchId: p.branchId,
        date: p.date,
        time: nowTime,
        dateTime: `${p.date} ${nowTime}`,
        description: `Farmer Payout (${method}) • Ref: ${p.reference}`,
        transactionType: 'Farmer Payment',
        creditAmount: 0,
        debitAmount: p.amount,
        affectsBalance: true,
        paymentMethod: method,
        referenceNo: receiptNo,
        sourceType: 'Payment',
        sourceId: fPayId,
        status: 'Active',
        remarks: newFarmerPay.remarks,
        addedBy: getActorName(),
        addedByRole: roleView,
      };
      const nextLedger = [newLedgerEntry, ...farmerLedgerEntries];
      setFarmerPayments((prev) => [newFarmerPay, ...prev]);
      setFarmerLedgerEntries(nextLedger);
      const synced = computeFarmerSignedBalance(p.partyId, nextLedger, farmerPurchases);
      setFarmers((prev) =>
        prev.map((f) => (f.id === p.partyId ? { ...f, pendingBalance: synced.netPayable } : f))
      );
    } else if (p.partyType === 'Customer') {
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === p.partyId ? { ...c, pendingDues: Math.max(0, Number((c.pendingDues - p.amount).toFixed(2))) } : c
        )
      );
    }

    logAudit('Accounting', 'Payment Recorded', `${voucherNo} — ₹${p.amount} (${p.partyName})`);
    notify(`Payment ${voucherNo} Saved`, `₹${p.amount.toLocaleString('en-IN')} • ${p.partyName}`);
  };

  const updateManagerLedgerPermissions = (patch: Partial<FarmerLedgerPermissionSet>) => {
    setManagerLedgerPermissions((prev) => ({ ...prev, ...patch }));
    logAudit('Permissions', 'Updated Manager Ledger Permissions', JSON.stringify(patch));
    notify('Permissions Updated', 'Manager financial access rules updated.', 'info');
  };

  const saveCustomProductConfig = (
    config: Omit<CustomProductConfig, 'id' | 'updatedAt'>
  ): CustomProductConfig => {
    const cleanName = config.name.trim();
    const norm = cleanName.toLowerCase();
    const nowStamp = `${TODAY} ${new Date().toTimeString().slice(0, 5)}`;
    const existing = customFarmerProducts.find((c) => c.name.trim().toLowerCase() === norm);
    const saved: CustomProductConfig = {
      ...config,
      name: cleanName,
      id: existing?.id || `cust-prod-${Date.now()}`,
      updatedAt: nowStamp,
    };
    setCustomFarmerProducts((prev) => {
      const idx = prev.findIndex((c) => c.name.trim().toLowerCase() === norm);
      if (idx >= 0) {
        return prev.map((c, i) => (i === idx ? saved : c));
      }
      return [saved, ...prev];
    });
    return saved;
  };

  const recordFarmerPurchase = (
    input: RecordFarmerPurchaseInput
  ): LedgerActionResult<{ purchase: FarmerPurchase; ledgerEntry: FarmerLedgerEntry }> => {
    if (!effectiveLedgerPermissions.canAddPurchase) {
      notify('Permission Denied', 'Your role is not authorized to add farmer purchases.', 'error');
      return { ok: false, error: 'Permission denied' };
    }

    const farmer = farmers.find((f) => f.id === input.farmerId);
    if (!farmer) {
      notify('Invalid Farmer', 'Please select a valid farmer.', 'error');
      return { ok: false, error: 'Please select a farmer.' };
    }

    if (
      hasDuplicateIdempotencyKey(farmerLedgerEntries, input.idempotencyKey) ||
      (input.idempotencyKey && farmerPurchases.some((p) => p.idempotencyKey === input.idempotencyKey))
    ) {
      notify('Duplicate Prevented', 'This purchase transaction was already recorded.', 'warning');
      return { ok: false, error: 'Duplicate submission prevented' };
    }

    const cleanName = input.productName.trim();
    if (!cleanName) {
      notify('Product Required', 'Please select an inventory product or enter a custom product name.', 'error');
      return { ok: false, error: 'Please select or enter a product.' };
    }

    const linkedProduct = input.productId ? products.find((p) => p.id === input.productId) : undefined;
    if (!input.isCustomProduct && !linkedProduct) {
      notify('Product Required', 'Selected inventory product was not found.', 'error');
      return { ok: false, error: 'Please select a valid inventory product.' };
    }

    const qty = Number(input.quantity);
    const unitPrice = Number(input.unitPrice);
    if (!Number.isFinite(qty) || qty <= 0) {
      notify('Invalid Quantity', 'Quantity must be greater than zero.', 'error');
      return { ok: false, error: 'Quantity must be greater than zero.' };
    }
    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      notify('Invalid Price', 'Unit price cannot be negative.', 'error');
      return { ok: false, error: 'Unit price cannot be negative.' };
    }
    if (unitPrice <= 0) {
      notify('Invalid Price', 'Unit price must be greater than zero.', 'error');
      return { ok: false, error: 'Unit price must be greater than zero.' };
    }

    const totalAmount = calcLineTotal(qty, unitPrice);
    if (totalAmount <= 0) {
      notify('Invalid Total', 'Total purchase amount must be greater than zero.', 'error');
      return { ok: false, error: 'Total amount must be greater than zero.' };
    }

    // Build effective product unit configuration & validate unit compatibility + conversion
    let unitConfig: ProductUnitConfig | undefined;
    if (linkedProduct) {
      unitConfig = getProductEffectiveConfig(linkedProduct);
    } else if (input.customProductConfig) {
      const cfgCheck = validateProductUnitConfig({
        name: input.customProductConfig.name,
        productType: input.customProductConfig.productType,
        baseUnit: input.customProductConfig.baseUnit,
        purchaseUnit: input.customProductConfig.purchaseUnit,
        allowedUnits: input.customProductConfig.allowedUnits,
        packageSize: input.customProductConfig.packageSize,
        packageSizeUnit: input.customProductConfig.packageSizeUnit,
        purchasePrice: input.customProductConfig.unitPrice,
      });
      if (!cfgCheck.valid) {
        notify('Invalid Product Unit Configuration', cfgCheck.error || 'Incompatible unit configuration.', 'error');
        return { ok: false, error: cfgCheck.error };
      }
      unitConfig = {
        name: cleanName,
        productType: input.customProductConfig.productType,
        baseUnit: input.customProductConfig.baseUnit,
        purchaseUnit: input.customProductConfig.purchaseUnit,
        allowedUnits: input.customProductConfig.allowedUnits,
        packageSize: input.customProductConfig.packageSize,
        packageSizeUnit: input.customProductConfig.packageSizeUnit,
        unitPrice: input.customProductConfig.unitPrice,
      };
    }

    let conversionResult: ReturnType<typeof calculateBaseStockConversion> | undefined;
    if (unitConfig) {
      const unitValidation = validatePurchaseUnitSelection(unitConfig, input.unit);
      if (!unitValidation.valid) {
        notify('Incompatible Unit', unitValidation.error || 'Selected unit is not allowed for this product.', 'error');
        return { ok: false, error: unitValidation.error };
      }
      conversionResult = calculateBaseStockConversion(unitConfig, qty, input.unit);
      if (!conversionResult.valid) {
        notify('Invalid Unit Conversion', conversionResult.error || 'Incompatible unit conversion.', 'error');
        return { ok: false, error: conversionResult.error };
      }
    }

    const nowTime = new Date().toTimeString().slice(0, 5);
    const purchaseNo = `FP-${3001 + farmerPurchases.length}`;
    const purchaseId = `fp-${Date.now()}`;
    const deductedFromBalance = input.paymentType === 'Deduct From Farmer Milk Balance';
    const creditSettled = input.paymentType !== 'Credit / Pending';
    const actor = getActorName();

    const baseQtyToAdd = linkedProduct
      ? conversionResult?.convertedBaseQty ?? conversionResult?.packageQtyDelta ?? qty
      : conversionResult?.convertedBaseQty;
    const baseUnitToAdd = linkedProduct
      ? conversionResult?.convertedBaseUnit ?? unitConfig?.baseUnit
      : conversionResult?.convertedBaseUnit;

    const newPurchase: FarmerPurchase = {
      id: purchaseId,
      purchaseNo,
      farmerId: farmer.id,
      farmerName: farmer.name,
      farmerCode: farmer.code,
      branchId: farmer.branchId,
      category: input.category,
      productId: linkedProduct?.id,
      productName: cleanName,
      isCustomProduct: input.isCustomProduct || !linkedProduct,
      quantity: qty,
      unit: input.unit,
      unitPrice,
      totalAmount,
      purchaseDate: input.purchaseDate || TODAY,
      createdAt: `${input.purchaseDate || TODAY} ${nowTime}`,
      paymentType: input.paymentType,
      deductedFromBalance,
      creditSettled,
      stockDeducted: false,
      stockAdded: Boolean(linkedProduct),
      baseQtyAdded: linkedProduct ? baseQtyToAdd : conversionResult?.convertedBaseQty,
      baseUnitAdded: linkedProduct ? baseUnitToAdd : conversionResult?.convertedBaseUnit,
      packageQtyAdded: linkedProduct ? conversionResult?.packageQtyDelta ?? qty : undefined,
      packageSizeSnapshot: unitConfig?.packageSize,
      packageSizeUnitSnapshot: unitConfig?.packageSizeUnit,
      stockRestored: false,
      remarks: input.remarks.trim(),
      addedBy: actor,
      status: 'Active',
      idempotencyKey: input.idempotencyKey,
    };

    const conversionNote =
      conversionResult?.conversionApplied && conversionResult.convertedBaseQty && conversionResult.convertedBaseUnit
        ? ` • +${conversionResult.convertedBaseQty} ${conversionResult.convertedBaseUnit}`
        : '';

    const ledgerEntry: FarmerLedgerEntry = {
      id: `fl-pur-${purchaseId}`,
      transactionId: `TXN-${10001 + farmerLedgerEntries.length}`,
      farmerId: farmer.id,
      farmerName: farmer.name,
      farmerCode: farmer.code,
      branchId: farmer.branchId,
      date: newPurchase.purchaseDate,
      time: nowTime,
      dateTime: newPurchase.createdAt,
      description: `${newPurchase.productName} (${qty} ${input.unit} × ₹${unitPrice.toFixed(2)}${conversionNote})${
        deductedFromBalance ? '' : ` [${input.paymentType} — No Milk Balance Deduction]`
      }`,
      transactionType: input.category === 'Custom Products' ? 'Product Purchase' : 'Feed Purchase',
      creditAmount: 0,
      debitAmount: totalAmount,
      affectsBalance: deductedFromBalance,
      paymentMethod: input.paymentType,
      referenceNo: purchaseNo,
      sourceType: 'Purchase',
      sourceId: purchaseId,
      status: 'Active',
      remarks: newPurchase.remarks,
      addedBy: actor,
      addedByRole: roleView,
      idempotencyKey: input.idempotencyKey,
    };

    // Atomic state updates: Purchase + Stock INCREASE + StockMovement + Custom Config + Ledger + Farmer Balance + Audit
    const nextPurchases = [newPurchase, ...farmerPurchases];
    const nextLedger = [ledgerEntry, ...farmerLedgerEntries];
    setFarmerPurchases(nextPurchases);
    setFarmerLedgerEntries(nextLedger);

    if (newPurchase.isCustomProduct && input.customProductConfig) {
      saveCustomProductConfig({
        ...input.customProductConfig,
        unitPrice,
      });
    }

    if (linkedProduct) {
      const alreadyMoved = stockMovements.some(
        (m) => m.referenceNo === purchaseNo && m.reason === 'Farmer Purchase'
      );
      if (!alreadyMoved) {
        const packageDelta = conversionResult?.packageQtyDelta ?? qty;
        const baseDelta = conversionResult?.convertedBaseQty ?? packageDelta;
        const movementUnit = conversionResult?.convertedBaseUnit ?? input.unit;
        const movementQty = conversionResult?.convertedBaseQty ?? packageDelta;

        setProducts((prev) =>
          prev.map((prod) => {
            if (prod.id !== linkedProduct.id) return prod;
            const nextQty = roundQty(prod.stockQty + packageDelta);
            const currentBase = getProductBaseStock(prod);
            const nextBaseQty = roundQty(currentBase + baseDelta);
            return {
              ...prod,
              stockQty: nextQty,
              baseStockQty: nextBaseQty,
              status: nextQty <= prod.minStockAlert ? 'Low Stock' : 'Active',
            };
          })
        );
        setStockMovements((prev) => [
          {
            id: `sm-fp-${Date.now()}`,
            dateTime: `${newPurchase.purchaseDate} ${nowTime}`,
            itemName: linkedProduct.name,
            itemType: 'Product',
            changeQty: movementQty,
            unit: movementUnit,
            reason: 'Farmer Purchase',
            referenceNo: purchaseNo,
            branchId: farmer.branchId,
            performedBy: actor,
          },
          ...prev,
        ]);
      }
    }

    const syncedBalance = computeFarmerSignedBalance(farmer.id, nextLedger, nextPurchases);
    setFarmers((prev) =>
      prev.map((f) => (f.id === farmer.id ? { ...f, pendingBalance: syncedBalance.netPayable } : f))
    );

    logAudit(
      'Farmer Purchase',
      'Recorded Feed/Product Purchase',
      `${purchaseNo} — ${farmer.name} purchased ${qty} ${input.unit} ${newPurchase.productName} (₹${totalAmount.toFixed(2)}, ${input.paymentType})${
        linkedProduct && baseQtyToAdd && baseUnitToAdd ? ` • Stock +${baseQtyToAdd} ${baseUnitToAdd}` : ''
      }`
    );
    notify(
      `Purchase ${purchaseNo} Recorded`,
      deductedFromBalance
        ? `₹${totalAmount.toLocaleString('en-IN')} deducted from ${farmer.name}'s milk balance.`
        : `₹${totalAmount.toLocaleString('en-IN')} recorded via ${input.paymentType} (milk balance untouched).`
    );

    return { ok: true, data: { purchase: newPurchase, ledgerEntry } };
  };

  const settleCreditPurchase = (
    purchaseId: string,
    method: 'Cash' | 'UPI' | 'Bank Transfer' | 'Deduct From Farmer Milk Balance',
    reference: string,
    remarks = ''
  ): LedgerActionResult => {
    if (!effectiveLedgerPermissions.canRecordPayment && !effectiveLedgerPermissions.canAddPurchase) {
      notify('Permission Denied', 'You are not authorized to settle credit purchases.', 'error');
      return { ok: false, error: 'Permission denied' };
    }

    const purchase = farmerPurchases.find((p) => p.id === purchaseId);
    if (!purchase || purchase.status !== 'Active') {
      notify('Purchase Not Found', 'Active purchase record not found.', 'error');
      return { ok: false, error: 'Not found' };
    }
    if (purchase.paymentType !== 'Credit / Pending' || purchase.creditSettled) {
      notify('Already Settled', `${purchase.purchaseNo} is already settled.`, 'warning');
      return { ok: false, error: 'Already settled' };
    }

    const settlementSourceId = `${purchase.id}-settle`;
    if (isDuplicateLedgerSource(farmerLedgerEntries, 'Purchase Settlement', settlementSourceId)) {
      notify('Duplicate Prevented', `${purchase.purchaseNo} settlement already exists.`, 'warning');
      return { ok: false, error: 'Duplicate settlement' };
    }

    const nowTime = new Date().toTimeString().slice(0, 5);
    const actor = getActorName();
    const deductsBalance = method === 'Deduct From Farmer Milk Balance';
    const refText = reference.trim() || `STL-${purchase.purchaseNo}`;

    const nextPurchases = farmerPurchases.map((p) =>
      p.id === purchaseId
        ? {
            ...p,
            creditSettled: true,
            deductedFromBalance: deductsBalance,
            settledDate: TODAY,
            settledMethod: method,
            settledReference: refText,
          }
        : p
    );

    const ledgerEntry: FarmerLedgerEntry = {
      id: `fl-stl-${Date.now()}`,
      transactionId: `TXN-${10001 + farmerLedgerEntries.length}`,
      farmerId: purchase.farmerId,
      farmerName: purchase.farmerName,
      farmerCode: purchase.farmerCode,
      branchId: purchase.branchId,
      date: TODAY,
      time: nowTime,
      dateTime: `${TODAY} ${nowTime}`,
      description: `Credit Purchase Settlement for ${purchase.purchaseNo} (${purchase.productName}) via ${method}`,
      transactionType: purchase.category === 'Custom Products' ? 'Product Purchase' : 'Feed Purchase',
      creditAmount: 0,
      debitAmount: purchase.totalAmount,
      affectsBalance: deductsBalance,
      paymentMethod: method,
      referenceNo: refText,
      sourceType: 'Purchase Settlement',
      sourceId: settlementSourceId,
      status: 'Active',
      remarks: remarks.trim() || `Settled ${purchase.purchaseNo}`,
      addedBy: actor,
      addedByRole: roleView,
    };

    const nextLedger = [ledgerEntry, ...farmerLedgerEntries];
    setFarmerPurchases(nextPurchases);
    setFarmerLedgerEntries(nextLedger);

    const syncedBalance = computeFarmerSignedBalance(purchase.farmerId, nextLedger, nextPurchases);
    setFarmers((prev) =>
      prev.map((f) =>
        f.id === purchase.farmerId ? { ...f, pendingBalance: syncedBalance.netPayable } : f
      )
    );

    logAudit(
      'Farmer Purchase',
      'Settled Credit Purchase',
      `${purchase.purchaseNo} settled via ${method} (₹${purchase.totalAmount.toFixed(2)})`
    );
    notify(
      `${purchase.purchaseNo} Settled`,
      deductsBalance
        ? `₹${purchase.totalAmount.toLocaleString('en-IN')} deducted from milk balance.`
        : `Paid via ${method} (Ref: ${refText}).`
    );
    return { ok: true };
  };

  const recordFarmerPayment = (
    input: RecordFarmerPaymentInput
  ): LedgerActionResult<{ payment: FarmerPaymentRecord; ledgerEntry: FarmerLedgerEntry }> => {
    if (!effectiveLedgerPermissions.canRecordPayment) {
      notify('Permission Denied', 'Your role is not authorized to record farmer payments.', 'error');
      return { ok: false, error: 'Permission denied' };
    }

    const farmer = farmers.find((f) => f.id === input.farmerId);
    if (!farmer) {
      notify('Invalid Farmer', 'Please select a valid farmer.', 'error');
      return { ok: false, error: 'Invalid farmer' };
    }

    const amount = roundCurrency(Number(input.amount));
    if (Number.isNaN(amount) || amount <= 0) {
      notify('Invalid Amount', 'Payment amount must be greater than zero.', 'error');
      return { ok: false, error: 'Invalid amount' };
    }

    if (hasDuplicateIdempotencyKey(farmerLedgerEntries, input.idempotencyKey)) {
      notify('Duplicate Prevented', 'This payment was already recorded.', 'warning');
      return { ok: false, error: 'Duplicate submission' };
    }

    const cleanRef = input.reference.trim() || `${input.method.toUpperCase().replace(/\s+/g, '')}-${Date.now().toString().slice(-6)}`;
    if (input.reference.trim() && isDuplicatePaymentReference(farmerPayments, cleanRef, farmer.id)) {
      notify(
        'Duplicate Reference',
        `Transaction reference "${cleanRef}" already exists for ${farmer.name}.`,
        'error'
      );
      return { ok: false, error: `Duplicate reference: ${cleanRef}` };
    }

    const nowTime = new Date().toTimeString().slice(0, 5);
    const prevSigned = computeFarmerSignedBalance(farmer.id, farmerLedgerEntries, farmerPurchases);
    const remainingSigned = roundCurrency(prevSigned.rawBalance - amount);
    const receiptNo = `PAY-${5001 + farmerPayments.length}`;
    const voucherNo = `VCH-${705 + payments.length}`;
    const paymentId = `fpay-${Date.now()}`;
    const actor = getActorName();

    const newPayment: FarmerPaymentRecord = {
      id: paymentId,
      receiptNo,
      voucherNo,
      farmerId: farmer.id,
      farmerName: farmer.name,
      farmerCode: farmer.code,
      branchId: farmer.branchId,
      amount,
      paymentDate: input.paymentDate || TODAY,
      createdAt: `${input.paymentDate || TODAY} ${nowTime}`,
      method: input.method,
      reference: cleanRef,
      remarks: input.remarks.trim() || 'Farmer milk settlement payout',
      addedBy: actor,
      previousBalance: prevSigned.rawBalance,
      remainingBalance: remainingSigned,
      status: 'Active',
      idempotencyKey: input.idempotencyKey,
    };

    const ledgerEntry: FarmerLedgerEntry = {
      id: `fl-pay-${paymentId}`,
      transactionId: `TXN-${10001 + farmerLedgerEntries.length}`,
      farmerId: farmer.id,
      farmerName: farmer.name,
      farmerCode: farmer.code,
      branchId: farmer.branchId,
      date: newPayment.paymentDate,
      time: nowTime,
      dateTime: newPayment.createdAt,
      description: `Farmer Payout (${input.method}) • Ref: ${cleanRef}`,
      transactionType: 'Farmer Payment',
      creditAmount: 0,
      debitAmount: amount,
      affectsBalance: true,
      paymentMethod: input.method,
      referenceNo: receiptNo,
      sourceType: 'Payment',
      sourceId: paymentId,
      status: 'Active',
      remarks: newPayment.remarks,
      addedBy: actor,
      addedByRole: roleView,
      idempotencyKey: input.idempotencyKey,
    };

    const accountingPayment: PaymentTransaction = {
      id: `pay-${Date.now()}`,
      voucherNo,
      date: newPayment.paymentDate,
      partyType: 'Farmer',
      partyId: farmer.id,
      partyName: farmer.name,
      direction: 'Outflow',
      amount,
      mode: input.method === 'Bank Transfer' ? 'Bank' : input.method,
      paymentType: remainingSigned < 0 ? 'Advance' : remainingSigned === 0 ? 'Settlement' : 'Partial',
      reference: cleanRef,
      branchId: farmer.branchId,
    };

    const nextLedger = [ledgerEntry, ...farmerLedgerEntries];
    setFarmerPayments((prev) => [newPayment, ...prev]);
    setFarmerLedgerEntries(nextLedger);
    setPayments((prev) => [accountingPayment, ...prev]);

    const syncedBalance = computeFarmerSignedBalance(farmer.id, nextLedger, farmerPurchases);
    setFarmers((prev) =>
      prev.map((f) => (f.id === farmer.id ? { ...f, pendingBalance: syncedBalance.netPayable } : f))
    );

    logAudit(
      'Farmer Payment',
      'Recorded Farmer Payment',
      `${receiptNo} (${voucherNo}) — ₹${amount.toFixed(2)} to ${farmer.name} via ${input.method} (Ref: ${cleanRef})`
    );
    notify(
      `Payment ${receiptNo} Saved`,
      remainingSigned < 0
        ? `₹${amount.toLocaleString('en-IN')} paid • Advance Receivable: ₹${Math.abs(remainingSigned).toLocaleString('en-IN')}`
        : `₹${amount.toLocaleString('en-IN')} paid • Remaining Payable: ₹${remainingSigned.toLocaleString('en-IN')}`
    );

    return { ok: true, data: { payment: newPayment, ledgerEntry } };
  };

  const recordFarmerDeduction = (
    input: RecordFarmerDeductionInput
  ): LedgerActionResult<{ deduction: FarmerDeduction; ledgerEntry: FarmerLedgerEntry }> => {
    if (!effectiveLedgerPermissions.canAddDeduction) {
      notify('Permission Denied', 'Your role is not authorized to record deductions or adjustments.', 'error');
      return { ok: false, error: 'Permission denied' };
    }

    const farmer = farmers.find((f) => f.id === input.farmerId);
    if (!farmer) {
      notify('Invalid Farmer', 'Please select a valid farmer.', 'error');
      return { ok: false, error: 'Invalid farmer' };
    }

    const amount = roundCurrency(Number(input.amount));
    if (!input.title.trim() || Number.isNaN(amount) || amount <= 0) {
      notify('Invalid Entry', 'Description and positive amount are required.', 'error');
      return { ok: false, error: 'Invalid deduction input' };
    }

    if (hasDuplicateIdempotencyKey(farmerLedgerEntries, input.idempotencyKey)) {
      notify('Duplicate Prevented', 'This transaction was already saved.', 'warning');
      return { ok: false, error: 'Duplicate submission' };
    }

    const nowTime = new Date().toTimeString().slice(0, 5);
    const deductionNo = `DED-${2001 + farmerDeductions.length}`;
    const deductionId = `ded-${Date.now()}`;
    const actor = getActorName();
    const isCredit =
      input.entryKind === 'Refund' ||
      (input.entryKind === 'Adjustment' && input.adjustmentDirection === 'Credit');

    const newDeduction: FarmerDeduction = {
      id: deductionId,
      deductionNo,
      farmerId: farmer.id,
      farmerName: farmer.name,
      farmerCode: farmer.code,
      branchId: farmer.branchId,
      entryKind: input.entryKind,
      adjustmentDirection: input.adjustmentDirection,
      category: input.category,
      title: input.title.trim(),
      amount,
      date: input.date || TODAY,
      createdAt: `${input.date || TODAY} ${nowTime}`,
      remarks: input.remarks.trim(),
      addedBy: actor,
      status: 'Active',
      idempotencyKey: input.idempotencyKey,
    };

    const ledgerEntry: FarmerLedgerEntry = {
      id: `fl-ded-${deductionId}`,
      transactionId: `TXN-${10001 + farmerLedgerEntries.length}`,
      farmerId: farmer.id,
      farmerName: farmer.name,
      farmerCode: farmer.code,
      branchId: farmer.branchId,
      date: newDeduction.date,
      time: nowTime,
      dateTime: newDeduction.createdAt,
      description: `${input.category}: ${newDeduction.title}`,
      transactionType: input.entryKind,
      creditAmount: isCredit ? amount : 0,
      debitAmount: isCredit ? 0 : amount,
      affectsBalance: true,
      paymentMethod: isCredit ? 'Ledger Credit' : 'Milk Balance Deduction',
      referenceNo: deductionNo,
      sourceType: 'Deduction',
      sourceId: deductionId,
      status: 'Active',
      remarks: newDeduction.remarks,
      addedBy: actor,
      addedByRole: roleView,
      idempotencyKey: input.idempotencyKey,
    };

    const nextLedger = [ledgerEntry, ...farmerLedgerEntries];
    setFarmerDeductions((prev) => [newDeduction, ...prev]);
    setFarmerLedgerEntries(nextLedger);

    const syncedBalance = computeFarmerSignedBalance(farmer.id, nextLedger, farmerPurchases);
    setFarmers((prev) =>
      prev.map((f) => (f.id === farmer.id ? { ...f, pendingBalance: syncedBalance.netPayable } : f))
    );

    logAudit(
      'Farmer Ledger',
      `Recorded ${input.entryKind}`,
      `${deductionNo} — ${farmer.name}: ${newDeduction.title} (${isCredit ? '+' : '-'}₹${amount.toFixed(2)})`
    );
    notify(
      `${input.entryKind} Recorded`,
      `${deductionNo} • ${isCredit ? '+' : '-'}₹${amount.toLocaleString('en-IN')} for ${farmer.name}`
    );

    return { ok: true, data: { deduction: newDeduction, ledgerEntry } };
  };

  const reverseFarmerLedgerEntry = (entryId: string, reason: string): LedgerActionResult => {
    if (!effectiveLedgerPermissions.canReverseTransaction) {
      notify('Authorization Required', 'Only Super Admin, Owner/Admin, or authorized Managers can reverse financial entries.', 'error');
      return { ok: false, error: 'Unauthorized reversal' };
    }

    const cleanReason = reason.trim();
    if (!cleanReason) {
      notify('Reason Required', 'Please provide an authorization reason for reversal.', 'error');
      return { ok: false, error: 'Reason required' };
    }

    const orig = farmerLedgerEntries.find((e) => e.id === entryId);
    if (!orig) {
      notify('Not Found', 'Ledger entry not found.', 'error');
      return { ok: false, error: 'Entry not found' };
    }

    if (orig.status === 'Reversed' || orig.reversedByEntryId) {
      notify('Already Reversed', `${orig.transactionId} has already been reversed.`, 'warning');
      return { ok: false, error: 'Already reversed' };
    }

    if (orig.sourceType === 'Reversal') {
      notify('Cannot Reverse Reversal', 'Reversal entries cannot be reversed again.', 'warning');
      return { ok: false, error: 'Cannot reverse a reversal entry' };
    }

    const nowTime = new Date().toTimeString().slice(0, 5);
    const reversalId = `fl-rev-${Date.now()}`;
    const txnNum = 10001 + farmerLedgerEntries.length;
    const actor = getActorName();
    const isPurchaseReversal =
      orig.transactionType === 'Feed Purchase' || orig.transactionType === 'Product Purchase';

    const reversalEntry: FarmerLedgerEntry = {
      id: reversalId,
      transactionId: `TXN-${txnNum}`,
      farmerId: orig.farmerId,
      farmerName: orig.farmerName,
      farmerCode: orig.farmerCode,
      branchId: orig.branchId,
      date: TODAY,
      time: nowTime,
      dateTime: `${TODAY} ${nowTime}`,
      description: `Reversal of ${orig.transactionId} (${orig.referenceNo}): ${cleanReason}`,
      transactionType: isPurchaseReversal && orig.affectsBalance ? 'Refund' : 'Adjustment',
      creditAmount: orig.debitAmount,
      debitAmount: orig.creditAmount,
      affectsBalance: orig.affectsBalance,
      paymentMethod: 'Authorized Reversal',
      referenceNo: `REV-${orig.transactionId}`,
      sourceType: 'Reversal',
      sourceId: orig.id,
      reversesEntryId: orig.id,
      status: 'Active',
      remarks: `Authorized by ${actor}: ${cleanReason}`,
      addedBy: actor,
      addedByRole: roleView,
    };

    const nextLedger = [
      reversalEntry,
      ...farmerLedgerEntries.map((e) =>
        e.id === orig.id ? { ...e, status: 'Reversed' as const, reversedByEntryId: reversalId } : e
      ),
    ];
    setFarmerLedgerEntries(nextLedger);

    // Sync linked entity status & reverse inventory stock change once if applicable
    let nextPurchases = farmerPurchases;
    if (orig.sourceType === 'Purchase') {
      const targetPurchase = farmerPurchases.find((p) => p.id === orig.sourceId);
      const shouldRestore = Boolean(
        targetPurchase &&
          targetPurchase.productId &&
          !targetPurchase.stockRestored &&
          (targetPurchase.stockAdded || targetPurchase.stockDeducted)
      );
      nextPurchases = farmerPurchases.map((p) =>
        p.id === orig.sourceId
          ? { ...p, status: 'Reversed', stockRestored: shouldRestore ? true : p.stockRestored }
          : p
      );
      setFarmerPurchases(nextPurchases);

      if (targetPurchase && shouldRestore && targetPurchase.productId) {
        const pkgDelta = targetPurchase.packageQtyAdded ?? targetPurchase.quantity;
        const baseDelta = targetPurchase.baseQtyAdded ?? pkgDelta;
        const isAddedFlow = Boolean(targetPurchase.stockAdded);
        const signedPkgDelta = isAddedFlow ? -pkgDelta : pkgDelta;
        const signedBaseDelta = isAddedFlow ? -baseDelta : baseDelta;
        const movementUnit = targetPurchase.baseUnitAdded ?? targetPurchase.unit;

        setProducts((prev) =>
          prev.map((prod) => {
            if (prod.id !== targetPurchase.productId) return prod;
            const nextQty = Math.max(0, roundQty(prod.stockQty + signedPkgDelta));
            const nextBase = Math.max(0, roundQty(getProductBaseStock(prod) + signedBaseDelta));
            return {
              ...prod,
              stockQty: nextQty,
              baseStockQty: nextBase,
              status: nextQty <= prod.minStockAlert ? 'Low Stock' : 'Active',
            };
          })
        );
        setStockMovements((prev) => [
          {
            id: `sm-rev-${Date.now()}`,
            dateTime: `${TODAY} ${nowTime}`,
            itemName: targetPurchase.productName,
            itemType: 'Product',
            changeQty: signedBaseDelta,
            unit: movementUnit,
            reason: 'Farmer Purchase Reversal',
            referenceNo: targetPurchase.purchaseNo,
            branchId: targetPurchase.branchId,
            performedBy: actor,
          },
          ...prev,
        ]);
      }
    } else if (orig.sourceType === 'Payment') {
      setFarmerPayments((prev) =>
        prev.map((p) => (p.id === orig.sourceId ? { ...p, status: 'Reversed' } : p))
      );
    } else if (orig.sourceType === 'Deduction') {
      setFarmerDeductions((prev) =>
        prev.map((d) => (d.id === orig.sourceId ? { ...d, status: 'Reversed' } : d))
      );
    }

    const syncedBalance = computeFarmerSignedBalance(orig.farmerId, nextLedger, nextPurchases);
    setFarmers((prev) =>
      prev.map((f) => (f.id === orig.farmerId ? { ...f, pendingBalance: syncedBalance.netPayable } : f))
    );

    logAudit(
      'Farmer Ledger',
      'Reversed Transaction (Authorized)',
      `${orig.transactionId} (${orig.referenceNo}) reversed via ${reversalEntry.transactionId} — Reason: ${cleanReason}`
    );
    notify(
      `${orig.transactionId} Reversed`,
      `Counter-entry ${reversalEntry.transactionId} posted without deleting audit history.`,
      'warning'
    );

    return { ok: true };
  };

  const resetLedgerDemoData = () => {
    try {
      window.localStorage.removeItem(LEDGER_STORAGE_KEY);
    } catch {
      // ignore
    }
    setFarmers(INITIAL_FARMERS);
    setCollections(INITIAL_COLLECTIONS);
    setPayments(INITIAL_PAYMENTS);
    setProducts(INITIAL_PRODUCTS);
    setStockMovements(INITIAL_STOCK_MOVEMENTS);
    setAuditLogs(INITIAL_AUDIT_LOGS);
    setFarmerPurchases(INITIAL_FARMER_PURCHASES);
    setFarmerPayments(INITIAL_FARMER_PAYMENTS);
    setFarmerDeductions(INITIAL_FARMER_DEDUCTIONS);
    setFarmerLedgerEntries(INITIAL_FARMER_LEDGER_ENTRIES);
    setCustomFarmerProducts([]);
    notify('Demo Data Restored', 'Farmer financial ledger reset to clean initial sample records.', 'info');
  };

  const addExpense = (e: Omit<ExpenseRecord, 'id' | 'receiptNo'>) => {
    const receiptNo = `EXP-${105 + expenses.length}`;
    setExpenses((prev) => [{ ...e, id: `exp-${Date.now()}`, receiptNo }, ...prev]);
    notify('Expense Recorded', `${e.category}: ₹${e.amount.toLocaleString('en-IN')}`);
  };

  const addEmployee = (e: Omit<Employee, 'id' | 'empCode'>) => {
    const empCode = `EMP-0${employees.length + 1}`;
    setEmployees((prev) => [{ ...e, id: `emp-${Date.now()}`, empCode }, ...prev]);
    notify('Employee Added', `${e.name} (${empCode}) onboarded.`);
  };

  const updateEmployeeAttendance = (id: string, attendanceToday: Employee['attendanceToday']) => {
    setEmployees((prev) => prev.map((e) => (e.id === id ? { ...e, attendanceToday } : e)));
    notify('Attendance Updated', `Marked as ${attendanceToday}`, 'info');
  };

  const updateTenantStatus = (id: string, status: TenantBusiness['status']) => {
    setTenants((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
    notify('Tenant Status Updated', `Account status changed to ${status}.`);
  };

  const updatePlanConfig = (plan: SubscriptionPlanConfig) => {
    setPlans((prev) => prev.map((p) => (p.id === plan.id ? plan : p)));
    notify('Plan Limits Saved', `${plan.name} plan configuration updated.`);
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  return (
    <DairyContext.Provider
      value={{
        roleView,
        setRoleView,
        activeModule,
        activeSubTab,
        openModule,
        currentPage,
        setCurrentPage,
        darkMode,
        toggleDarkMode,
        language,
        setLanguage,
        selectedBranchId,
        setSelectedBranchId,
        isOfflineMode,
        toggleOfflineMode,
        offlinePendingCount,
        syncOfflineQueue,
        isAuthenticated,
        loginUser,
        logoutUser,
        business,
        updateBusiness,
        branches,
        addBranch,
        farmers,
        addFarmer,
        updateFarmer,
        deleteFarmer,
        rateConfigs,
        rateHistory,
        updateRateConfig,
        calculateMilkRate,
        calculateRateFromFatLr,
        rateSheetOverrides,
        setRateCellOverride,
        resetRateSheetOverrides,
        savedRateSheets,
        saveRateSheet,
        deleteRateSheet,
        activateRateSheet,
        collections,
        addCollection,
        updateCollection,
        deleteCollection,
        purchases,
        addPurchase,
        customers,
        addCustomer,
        updateCustomer,
        deliveries,
        updateDeliveryStatus,
        addDelivery,
        products,
        addProduct,
        updateProduct,
        deleteProduct,
        stockMovements,
        recordStockAdjustment,
        processingBatches,
        addProcessingBatch,
        posInvoices,
        createPosInvoice,
        returnPosInvoice,
        payments,
        addPayment,
        expenses,
        addExpense,
        employees,
        addEmployee,
        updateEmployeeAttendance,
        tenants,
        plans,
        updateTenantStatus,
        updatePlanConfig,
        auditLogs,
        notifications,
        markAllNotificationsRead,
        toasts,
        notify,
        dismissToast,
        farmerPurchases,
        farmerPayments,
        farmerDeductions,
        farmerLedgerEntries,
        customFarmerProducts,
        saveCustomProductConfig,
        managerLedgerPermissions,
        effectiveLedgerPermissions,
        updateManagerLedgerPermissions,
        recordFarmerPurchase,
        settleCreditPurchase,
        recordFarmerPayment,
        recordFarmerDeduction,
        reverseFarmerLedgerEntry,
        resetLedgerDemoData,
      }}
    >
      {children}
    </DairyContext.Provider>
  );
};

export const useDairy = () => {
  const ctx = useContext(DairyContext);
  if (!ctx) throw new Error('useDairy must be used inside DairyProvider');
  return ctx;
};
