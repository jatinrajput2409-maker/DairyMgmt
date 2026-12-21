import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AppNotification,
  AuditLog,
  AuthSession,
  BackupSnapshotRecord,
  Branch,
  BusinessProfile,
  CentralRoleName,
  CentralRolePermissionMatrix,
  CentralSystemSettings,
  Company,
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
  Manager,
  MasterProductCategory,
  MasterUnit,
  MilkCollection,
  MilkPurchase,
  MilkRateConfig,
  NavPage,
  PaymentMethodConfig,
  PaymentTransaction,
  PosInvoice,
  PriceVersionRecord,
  ProcessingBatch,
  RateHistoryItem,
  SavedRateSheet,
  StockMovement,
  SubscriptionPlanConfig,
  Supplier,
  TenantBusiness,
  UserRoleView,
  UserActionPermissions,
} from '../types/erp';
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_BACKUP_HISTORY,
  INITIAL_BRANCHES,
  INITIAL_BUSINESS,
  INITIAL_CENTRAL_SETTINGS,
  INITIAL_COLLECTIONS,
  INITIAL_COMPANIES,
  INITIAL_CUSTOMERS,
  INITIAL_DELIVERIES,
  INITIAL_EMPLOYEES,
  INITIAL_EXPENSES,
  INITIAL_FARMERS,
  INITIAL_FARMER_DEDUCTIONS,
  INITIAL_FARMER_LEDGER_ENTRIES,
  INITIAL_FARMER_PAYMENTS,
  INITIAL_FARMER_PURCHASES,
  INITIAL_MANAGERS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PAYMENTS,
  INITIAL_PAYMENT_METHODS,
  INITIAL_PLANS,
  INITIAL_POS_INVOICES,
  INITIAL_PRICE_VERSIONS,
  INITIAL_PROCESSING_BATCHES,
  INITIAL_PRODUCTS,
  INITIAL_PRODUCT_CATEGORIES,
  INITIAL_PURCHASES,
  INITIAL_RATE_CONFIGS,
  INITIAL_RATE_HISTORY,
  INITIAL_SAVED_RATE_SHEETS,
  INITIAL_STOCK_MOVEMENTS,
  INITIAL_SUPPLIERS,
  INITIAL_TENANTS,
  INITIAL_UNITS,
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
  DEFAULT_CENTRAL_ROLE_MATRICES,
  getEffectiveMilkRateConfig,
  getEffectiveProductPrice,
  hasFarmerHistoricalTransactions,
  hasProductHistoricalTransactions,
  hasSupplierHistoricalTransactions,
  mapRoleViewToCentralRole,
  parseAndValidateBackupPayload,
} from '../utils/centralSettings';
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
  purchases?: MilkPurchase[];
  posInvoices?: PosInvoice[];
  rateConfigs?: MilkRateConfig[];
  rateHistory?: RateHistoryItem[];
  savedRateSheets?: SavedRateSheet[];
  productCategories?: MasterProductCategory[];
  masterUnits?: MasterUnit[];
  suppliers?: Supplier[];
  paymentMethods?: PaymentMethodConfig[];
  priceVersions?: PriceVersionRecord[];
  centralSettings?: CentralSystemSettings;
  centralRoleMatrices?: Record<CentralRoleName, CentralRolePermissionMatrix>;
  backupHistory?: BackupSnapshotRecord[];
  business?: BusinessProfile;
  branches?: Branch[];
  companies?: Company[];
  managers?: Manager[];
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
  authSession: AuthSession | null;
  loggedInManager: Manager | null;
  userActionPermissions: UserActionPermissions;
  toggleUserActionPermission: (userId: string, actionId: string) => void;
  setUserActionPermissionsBatch: (userId: string, actionIds: string[], grant: boolean) => void;
  loginUser: (email: string, password?: string, targetRole?: 'superadmin' | 'admin') => { ok: boolean; error?: string };
  loginManager: (identifier: string, password: string) => { ok: boolean; error?: string; manager?: Manager };
  logoutUser: () => void;

  // Core Business & Multi-Company SaaS
  companies: Company[];
  activeCompany: Company;
  activeCompanyId: string;
  addCompany: (
    c: Omit<Company, 'id' | 'code' | 'setActive' | 'createdDate'>,
    setAsActiveNow?: boolean
  ) => Company;
  updateCompany: (id: string, patch: Partial<Company>) => void;
  toggleCompanyActiveStatus: (id: string) => void;
  setActiveCompany: (id: string) => boolean;

  managers: Manager[];
  allManagers: Manager[];
  addManager: (m: Omit<Manager, 'id' | 'code' | 'companyId' | 'joinedDate'>) => Manager;
  updateManager: (id: string, patch: Partial<Manager>) => void;
  deleteManager: (id: string) => void;

  business: BusinessProfile;
  updateBusiness: (b: Partial<BusinessProfile>) => void;
  branches: Branch[];
  allBranches: Branch[];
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
    date?: string;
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
  addPlanConfig: (plan: Omit<SubscriptionPlanConfig, 'id'>) => SubscriptionPlanConfig;
  deletePlanConfig: (id: string) => void;
  resetPlansToDefault: () => void;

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

  // Central Settings & Master Control Center
  productCategories: MasterProductCategory[];
  addProductCategory: (c: Omit<MasterProductCategory, 'id' | 'createdAt'>) => LedgerActionResult;
  updateProductCategory: (id: string, patch: Partial<MasterProductCategory>) => LedgerActionResult;
  masterUnits: MasterUnit[];
  addMasterUnit: (u: Omit<MasterUnit, 'id' | 'createdAt'>) => LedgerActionResult;
  updateMasterUnit: (id: string, patch: Partial<MasterUnit>) => LedgerActionResult;
  suppliers: Supplier[];
  addSupplier: (s: Omit<Supplier, 'id' | 'code' | 'createdAt' | 'updatedAt'>) => LedgerActionResult;
  updateSupplier: (id: string, patch: Partial<Supplier>) => LedgerActionResult;
  archiveSupplier: (id: string) => LedgerActionResult;
  paymentMethods: PaymentMethodConfig[];
  addPaymentMethod: (pm: Omit<PaymentMethodConfig, 'id'>) => LedgerActionResult;
  updatePaymentMethod: (id: string, patch: Partial<PaymentMethodConfig>) => LedgerActionResult;
  priceVersions: PriceVersionRecord[];
  scheduleProductPriceVersion: (input: {
    productId: string;
    newPrice: number;
    effectiveDate: string;
    reason: string;
  }) => LedgerActionResult;
  scheduleMilkRateVersion: (input: {
    milkType: 'Cow' | 'Buffalo';
    newBaseRate: number;
    effectiveDate: string;
    reason: string;
    configPatch?: Partial<MilkRateConfig>;
  }) => LedgerActionResult;
  getEffectivePriceForProduct: (productId: string, targetDate?: string) => number;
  centralSettings: CentralSystemSettings;
  updateCentralSettings: (patch: {
    khata?: Partial<CentralSystemSettings['khata']>;
    inventory?: Partial<CentralSystemSettings['inventory']>;
    invoice?: Partial<CentralSystemSettings['invoice']>;
    tax?: Partial<CentralSystemSettings['tax']>;
    backup?: Partial<CentralSystemSettings['backup']>;
  }) => LedgerActionResult;
  centralRoleMatrices: Record<CentralRoleName, CentralRolePermissionMatrix>;
  activeCentralRole: CentralRoleName;
  effectiveCentralPermissions: CentralRolePermissionMatrix;
  viewerReadOnlyMode: boolean;
  setViewerReadOnlyMode: (v: boolean) => void;
  updateCentralRoleMatrix: (role: CentralRoleName, patch: Partial<CentralRolePermissionMatrix>) => LedgerActionResult;
  backupHistory: BackupSnapshotRecord[];
  createBackupSnapshot: (trigger?: 'Manual' | 'Automatic' | 'Pre-Restore Safety', note?: string) => BackupSnapshotRecord;
  restoreFromBackupSnapshot: (backupIdOrJson: string) => LedgerActionResult;
}

const DairyContext = createContext<DairyContextValue | null>(null);

const AUTH_SESSION_STORAGE_KEY = 'smart_dairy_auth_session_v1';

const loadAuthSession = (): AuthSession | null => {
  try {
    const raw = window.localStorage.getItem(AUTH_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (!parsed || !parsed.role) return null;
    return parsed;
  } catch {
    return null;
  }
};

export const DairyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [initialAuthSession] = useState<AuthSession | null>(() => loadAuthSession());
  const [initialSnapshot] = useState<PersistedLedgerSnapshot | null>(() => loadLedgerSnapshot());
  const [authSession, setAuthSession] = useState<AuthSession | null>(initialAuthSession);
  const [roleView, setRoleViewState] = useState<UserRoleView>(
    initialAuthSession?.role || 'admin'
  );
  const [activeModule, setActiveModule] = useState<MainModuleId>(
    initialAuthSession?.role === 'manager' ? 'farmer_onboard' : 'dashboard'
  );
  const [activeSubTab, setActiveSubTab] = useState<string>(
    initialAuthSession?.role === 'manager' ? 'onboard' : 'overview'
  );
  const [currentPage, setCurrentPageState] = useState<NavPage>(
    initialAuthSession?.role === 'manager' ? 'onboard' : 'dashboard'
  );
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [language, setLanguage] = useState<Language>('en');
  const [selectedBranchId, setSelectedBranchId] = useState<string>(() => {
    if (initialAuthSession?.role === 'manager' && initialAuthSession.managerId) {
      const list = initialSnapshot?.managers ?? INITIAL_MANAGERS;
      const mgr = list.find((m) => m.id === initialAuthSession.managerId);
      if (mgr?.branchId) return mgr.branchId;
    }
    return 'ALL';
  });
  const [isOfflineMode, setIsOfflineMode] = useState<boolean>(false);
  const [offlinePendingCount, setOfflinePendingCount] = useState<number>(0);
  const isAuthenticated = authSession !== null;
  const [userActionPermissions, setUserActionPermissions] = useState<UserActionPermissions>(() => {
    try {
      const saved = localStorage.getItem('dairy_erp_access_control');
      return saved ? (JSON.parse(saved) as UserActionPermissions) : {};
    } catch {
      return {};
    }
  });

  const toggleUserActionPermission = (userId: string, actionId: string) => {
    setUserActionPermissions((prev) => {
      const current = prev[userId] || [];
      const exists = current.includes(actionId);
      const updated = exists ? current.filter((id) => id !== actionId) : [...current, actionId];
      const next = { ...prev, [userId]: updated };
      try {
        localStorage.setItem('dairy_erp_access_control', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const setUserActionPermissionsBatch = (userId: string, actionIds: string[], grant: boolean) => {
    setUserActionPermissions((prev) => {
      const current = new Set(prev[userId] || []);
      if (grant) {
        actionIds.forEach((id) => current.add(id));
      } else {
        actionIds.forEach((id) => current.delete(id));
      }
      const next = { ...prev, [userId]: Array.from(current) };
      try {
        localStorage.setItem('dairy_erp_access_control', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const DEFAULT_SUBTAB: Record<MainModuleId, string> = {
    dashboard: 'overview',
    company_onboard: 'companies',
    manager_onboard: 'managers',
    access_control: 'access',
    my_profile: 'profile',
    farmer_onboard: 'onboard',
    milk_rate_sheet: 'sheet',
    manager_collection: 'collect',
    farmer_history: 'history',
    farmer_khata: 'khata',
    manager_settings: 'products',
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
    else if (mod === 'company_onboard') setCurrentPageState('company_onboard');
    else if (mod === 'manager_onboard') setCurrentPageState('manager_onboard');
    else if (mod === 'access_control') setCurrentPageState('access_control');
    else if (mod === 'my_profile') setCurrentPageState('my_profile');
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
      case 'company_onboard':
        openModule('company_onboard', 'companies');
        break;
      case 'manager_onboard':
        openModule('manager_onboard', 'managers');
        break;
      case 'access_control':
        openModule('access_control', 'access');
        break;
      case 'my_profile':
        openModule('my_profile', 'profile');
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

  const [companies, setCompanies] = useState<Company[]>(() => initialSnapshot?.companies ?? INITIAL_COMPANIES);
  const [rawManagers, setRawManagers] = useState<Manager[]>(() => initialSnapshot?.managers ?? INITIAL_MANAGERS);
  const [rawBranches, setBranches] = useState<Branch[]>(() => initialSnapshot?.branches ?? INITIAL_BRANCHES);
  const [rawFarmers, setFarmers] = useState<Farmer[]>(() => initialSnapshot?.farmers ?? INITIAL_FARMERS);
  const [rateConfigs, setRateConfigs] = useState<MilkRateConfig[]>(
    () => initialSnapshot?.rateConfigs ?? INITIAL_RATE_CONFIGS
  );
  const [rateHistory, setRateHistory] = useState<RateHistoryItem[]>(
    () => initialSnapshot?.rateHistory ?? INITIAL_RATE_HISTORY
  );
  const [rawCollections, setCollections] = useState<MilkCollection[]>(
    () => initialSnapshot?.collections ?? INITIAL_COLLECTIONS
  );
  const [rawPurchases, setPurchases] = useState<MilkPurchase[]>(
    () => initialSnapshot?.purchases ?? INITIAL_PURCHASES
  );
  const [rawCustomers, setCustomers] = useState<Customer[]>(INITIAL_CUSTOMERS);
  const [rawDeliveries, setDeliveries] = useState<DeliveryRecord[]>(INITIAL_DELIVERIES);
  const [rawProducts, setProducts] = useState<DairyProduct[]>(() => initialSnapshot?.products ?? INITIAL_PRODUCTS);
  const [rawStockMovements, setStockMovements] = useState<StockMovement[]>(
    () => initialSnapshot?.stockMovements ?? INITIAL_STOCK_MOVEMENTS
  );
  const [rawProcessingBatches, setProcessingBatches] = useState<ProcessingBatch[]>(INITIAL_PROCESSING_BATCHES);
  const [rawPosInvoices, setPosInvoices] = useState<PosInvoice[]>(
    () => initialSnapshot?.posInvoices ?? INITIAL_POS_INVOICES
  );
  const [rawPayments, setPayments] = useState<PaymentTransaction[]>(
    () => initialSnapshot?.payments ?? INITIAL_PAYMENTS
  );
  const [rawExpenses, setExpenses] = useState<ExpenseRecord[]>(INITIAL_EXPENSES);
  const [rawEmployees, setEmployees] = useState<Employee[]>(INITIAL_EMPLOYEES);
  const [tenants, setTenants] = useState<TenantBusiness[]>(INITIAL_TENANTS);
  const [plans, setPlans] = useState<SubscriptionPlanConfig[]>(() => {
    if (typeof window === 'undefined') return INITIAL_PLANS;
    try {
      const saved = window.localStorage.getItem('dairy_erp_subscription_plans');
      if (saved) {
        const parsed = JSON.parse(saved) as SubscriptionPlanConfig[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_PLANS;
  });
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() => initialSnapshot?.auditLogs ?? INITIAL_AUDIT_LOGS);
  const [notifications, setNotifications] = useState<AppNotification[]>(INITIAL_NOTIFICATIONS);
  const [rateSheetOverrides, setRateSheetOverrides] = useState<Record<string, number>>({});
  const [rawSavedRateSheets, setSavedRateSheets] = useState<SavedRateSheet[]>(
    () => initialSnapshot?.savedRateSheets ?? INITIAL_SAVED_RATE_SHEETS
  );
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
  const [productCategories, setProductCategories] = useState<MasterProductCategory[]>(
    () => initialSnapshot?.productCategories ?? INITIAL_PRODUCT_CATEGORIES
  );
  const [masterUnits, setMasterUnits] = useState<MasterUnit[]>(
    () => initialSnapshot?.masterUnits ?? INITIAL_UNITS
  );
  const [suppliers, setSuppliers] = useState<Supplier[]>(
    () => initialSnapshot?.suppliers ?? INITIAL_SUPPLIERS
  );
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodConfig[]>(
    () => initialSnapshot?.paymentMethods ?? INITIAL_PAYMENT_METHODS
  );
  const [priceVersions, setPriceVersions] = useState<PriceVersionRecord[]>(
    () => initialSnapshot?.priceVersions ?? INITIAL_PRICE_VERSIONS
  );
  const [centralSettings, setCentralSettings] = useState<CentralSystemSettings>(
    () => initialSnapshot?.centralSettings ?? INITIAL_CENTRAL_SETTINGS
  );
  const [centralRoleMatrices, setCentralRoleMatrices] = useState<
    Record<CentralRoleName, CentralRolePermissionMatrix>
  >(() => initialSnapshot?.centralRoleMatrices ?? DEFAULT_CENTRAL_ROLE_MATRICES);
  const [viewerReadOnlyMode, setViewerReadOnlyMode] = useState<boolean>(false);
  const [backupHistory, setBackupHistory] = useState<BackupSnapshotRecord[]>(() => {
    if (initialSnapshot?.backupHistory && initialSnapshot.backupHistory.length > 0) {
      return initialSnapshot.backupHistory;
    }
    if (!INITIAL_CENTRAL_SETTINGS.backup.autoBackupEnabled) {
      return INITIAL_BACKUP_HISTORY;
    }
    const seedPayload = {
      exportedAt: new Date().toISOString(),
      schemaVersion: 'central-settings-v1',
      business: INITIAL_BUSINESS,
      branches: INITIAL_BRANCHES,
      farmers: INITIAL_FARMERS,
      products: INITIAL_PRODUCTS,
      productCategories: INITIAL_PRODUCT_CATEGORIES,
      masterUnits: INITIAL_UNITS,
      suppliers: INITIAL_SUPPLIERS,
      paymentMethods: INITIAL_PAYMENT_METHODS,
      priceVersions: INITIAL_PRICE_VERSIONS,
      centralSettings: INITIAL_CENTRAL_SETTINGS,
      centralRoleMatrices: DEFAULT_CENTRAL_ROLE_MATRICES,
      rateConfigs: INITIAL_RATE_CONFIGS,
      rateHistory: INITIAL_RATE_HISTORY,
      savedRateSheets: INITIAL_SAVED_RATE_SHEETS,
      collections: INITIAL_COLLECTIONS,
      purchases: INITIAL_PURCHASES,
      posInvoices: INITIAL_POS_INVOICES,
      payments: INITIAL_PAYMENTS,
      stockMovements: INITIAL_STOCK_MOVEMENTS,
      farmerPurchases: INITIAL_FARMER_PURCHASES,
      farmerPayments: INITIAL_FARMER_PAYMENTS,
      farmerDeductions: INITIAL_FARMER_DEDUCTIONS,
      farmerLedgerEntries: INITIAL_FARMER_LEDGER_ENTRIES,
      auditLogs: INITIAL_AUDIT_LOGS,
    };
    return [
      {
        id: 'bkp-seed-auto',
        backupNo: 'BKP-101',
        createdAt: `${TODAY} 06:00`,
        createdBy: 'Auto Scheduler',
        trigger: 'Automatic',
        note: 'Initial scheduled daily backup',
        recordCounts: {
          farmers: INITIAL_FARMERS.length,
          products: INITIAL_PRODUCTS.length,
          collections: INITIAL_COLLECTIONS.length,
          ledgerEntries: INITIAL_FARMER_LEDGER_ENTRIES.length,
          purchases: INITIAL_FARMER_PURCHASES.length,
          payments: INITIAL_FARMER_PAYMENTS.length,
          suppliers: INITIAL_SUPPLIERS.length,
        },
        payloadJson: JSON.stringify(seedPayload),
      },
    ];
  });
  const [customFarmerProducts, setCustomFarmerProducts] = useState<CustomProductConfig[]>(
    () => initialSnapshot?.customFarmerProducts ?? []
  );
  const [managerLedgerPermissions, setManagerLedgerPermissions] = useState<Partial<FarmerLedgerPermissionSet>>({});
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const activeCompany = useMemo(
    () => companies.find((c) => c.setActive && c.active) || companies.find((c) => c.active) || companies[0],
    [companies]
  );
  const activeCompanyId = activeCompany.id;

  const business: BusinessProfile = useMemo(
    () => ({
      id: activeCompany.id,
      name: activeCompany.name,
      ownerName: activeCompany.ownerName,
      phone: activeCompany.phone,
      email: activeCompany.email,
      address: activeCompany.address,
      gstNumber: activeCompany.gstNumber,
      businessType: activeCompany.businessType,
      plan: activeCompany.plan,
      logoText: activeCompany.logoText,
    }),
    [activeCompany]
  );

  const setBusiness = (updater: BusinessProfile | ((prev: BusinessProfile) => BusinessProfile)) => {
    setCompanies((prev) =>
      prev.map((c) => {
        if (c.id !== activeCompanyId) return c;
        const currentBiz: BusinessProfile = {
          id: c.id,
          name: c.name,
          ownerName: c.ownerName,
          phone: c.phone,
          email: c.email,
          address: c.address,
          gstNumber: c.gstNumber,
          businessType: c.businessType,
          plan: c.plan,
          logoText: c.logoText,
        };
        const nextBiz = typeof updater === 'function' ? updater(currentBiz) : updater;
        return { ...c, ...nextBiz, id: c.id };
      })
    );
  };

  const branches = useMemo(() => rawBranches.filter((b) => (b.companyId || 'comp-1') === activeCompanyId), [rawBranches, activeCompanyId]);
  const managers = useMemo(() => rawManagers.filter((m) => m.companyId === activeCompanyId), [rawManagers, activeCompanyId]);
  const farmers = useMemo(() => rawFarmers.filter((f) => (f.companyId || 'comp-1') === activeCompanyId), [rawFarmers, activeCompanyId]);
  const collections = useMemo(() => rawCollections.filter((c) => (c.companyId || 'comp-1') === activeCompanyId), [rawCollections, activeCompanyId]);
  const purchases = useMemo(() => rawPurchases.filter((p) => (p.companyId || 'comp-1') === activeCompanyId), [rawPurchases, activeCompanyId]);
  const customers = useMemo(() => rawCustomers.filter((c) => (c.companyId || 'comp-1') === activeCompanyId), [rawCustomers, activeCompanyId]);
  const deliveries = useMemo(() => rawDeliveries.filter((d) => (d.companyId || 'comp-1') === activeCompanyId), [rawDeliveries, activeCompanyId]);
  const products = useMemo(() => rawProducts.filter((p) => (p.companyId || 'comp-1') === activeCompanyId), [rawProducts, activeCompanyId]);
  const stockMovements = useMemo(() => rawStockMovements.filter((s) => (s.companyId || 'comp-1') === activeCompanyId), [rawStockMovements, activeCompanyId]);
  const processingBatches = useMemo(() => rawProcessingBatches.filter((pb) => (pb.companyId || 'comp-1') === activeCompanyId), [rawProcessingBatches, activeCompanyId]);
  const posInvoices = useMemo(() => rawPosInvoices.filter((inv) => (inv.companyId || 'comp-1') === activeCompanyId), [rawPosInvoices, activeCompanyId]);
  const payments = useMemo(() => rawPayments.filter((p) => (p.companyId || 'comp-1') === activeCompanyId), [rawPayments, activeCompanyId]);
  const expenses = useMemo(() => rawExpenses.filter((e) => (e.companyId || 'comp-1') === activeCompanyId), [rawExpenses, activeCompanyId]);
  const employees = useMemo(() => rawEmployees.filter((e) => (e.companyId || 'comp-1') === activeCompanyId), [rawEmployees, activeCompanyId]);
  const savedRateSheets = useMemo(() => rawSavedRateSheets.filter((s) => (s.companyId || 'comp-1') === activeCompanyId), [rawSavedRateSheets, activeCompanyId]);

  const loggedInManager = useMemo(() => {
    if (authSession?.role !== 'manager' || !authSession.managerId) return null;
    return rawManagers.find((m) => m.id === authSession.managerId) || null;
  }, [authSession, rawManagers]);

  const setRoleView = (role: UserRoleView) => {
    if (authSession?.role === 'manager' && role !== 'manager') {
      return;
    }
    setRoleViewState(role);
    if ((role === 'manager' || role === 'user') && selectedBranchId === 'ALL' && branches[0]) {
      setSelectedBranchId(branches[0].id);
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

  const activeCentralRole = useMemo(
    () => mapRoleViewToCentralRole(roleView, viewerReadOnlyMode),
    [roleView, viewerReadOnlyMode]
  );

  const effectiveCentralPermissions = useMemo(
    () => centralRoleMatrices[activeCentralRole] || DEFAULT_CENTRAL_ROLE_MATRICES.Manager,
    [centralRoleMatrices, activeCentralRole]
  );

  const effectiveLedgerPermissions = useMemo(() => {
    const base = getEffectivePermissions(roleView, managerLedgerPermissions);
    if (effectiveCentralPermissions.readOnly) {
      return {
        canViewLedger: true,
        canAddPurchase: false,
        canRecordPayment: false,
        canAddDeduction: false,
        canReverseTransaction: false,
        canExportReports: effectiveCentralPermissions.canExportReports,
      };
    }
    return {
      canViewLedger: true,
      canAddPurchase: base.canAddPurchase && effectiveCentralPermissions.canManageKhataAndPayments,
      canRecordPayment: base.canRecordPayment && effectiveCentralPermissions.canManageKhataAndPayments,
      canAddDeduction: base.canAddDeduction && effectiveCentralPermissions.canManageKhataAndPayments,
      canReverseTransaction:
        base.canReverseTransaction && effectiveCentralPermissions.canReverseTransactions,
      canExportReports: base.canExportReports && effectiveCentralPermissions.canExportReports,
    };
  }, [roleView, managerLedgerPermissions, effectiveCentralPermissions]);

  useEffect(() => {
    try {
      const snapshot: PersistedLedgerSnapshot = {
        farmerPurchases,
        farmerPayments,
        farmerDeductions,
        farmerLedgerEntries,
        customFarmerProducts,
        farmers: rawFarmers,
        collections: rawCollections,
        payments: rawPayments,
        products: rawProducts,
        stockMovements: rawStockMovements,
        auditLogs,
        purchases: rawPurchases,
        posInvoices: rawPosInvoices,
        rateConfigs,
        rateHistory,
        savedRateSheets: rawSavedRateSheets,
        productCategories,
        masterUnits,
        suppliers,
        paymentMethods,
        priceVersions,
        centralSettings,
        centralRoleMatrices,
        backupHistory,
        business,
        branches: rawBranches,
        companies,
        managers: rawManagers,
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
    rawFarmers,
    rawCollections,
    rawPayments,
    rawProducts,
    rawStockMovements,
    auditLogs,
    rawPurchases,
    rawPosInvoices,
    rateConfigs,
    rateHistory,
    rawSavedRateSheets,
    productCategories,
    masterUnits,
    suppliers,
    paymentMethods,
    priceVersions,
    centralSettings,
    centralRoleMatrices,
    backupHistory,
    business,
    rawBranches,
    companies,
    rawManagers,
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

  useEffect(() => {
    try {
      if (authSession) {
        window.localStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(authSession));
      } else {
        window.localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [authSession]);

  const loginUser = (
    emailInput: string,
    passwordInput = 'dairy@2026',
    targetRole?: 'superadmin' | 'admin'
  ): { ok: boolean; error?: string } => {
    const email = emailInput.trim().toLowerCase();
    const pass = passwordInput.trim();
    if (!email) {
      return { ok: false, error: 'Please enter your username.' };
    }

    const isSuperAdmin =
      targetRole === 'superadmin' ||
      email === 'superadmin@smartdairy.in' ||
      email === 'superadmin@dairy.in';

    if (isSuperAdmin) {
      if (pass && pass !== 'super@2026' && pass !== 'dairy@2026') {
        return { ok: false, error: 'Invalid password for Super Admin (Demo: super@2026).' };
      }
      const session: AuthSession = {
        role: 'superadmin',
        email,
        displayName: 'Platform Super Admin',
      };
      setAuthSession(session);
      setRoleViewState('superadmin');
      setSelectedBranchId('ALL');
      openModule('dashboard', 'overview');
      notify('Welcome Super Admin', `Signed in as ${email}`);
      return { ok: true };
    }

    const matchedCompany =
      companies.find((c) => c.email.toLowerCase() === email) || activeCompany;

    if (matchedCompany && !matchedCompany.active) {
      return {
        ok: false,
        error: `Company "${matchedCompany.name}" is currently Inactive. Contact Super Admin.`,
      };
    }

    if (pass && pass !== 'dairy@2026' && pass !== 'admin@2026') {
      return { ok: false, error: 'Invalid password (Demo: dairy@2026).' };
    }

    if (matchedCompany && !matchedCompany.setActive) {
      setCompanies((prev) => prev.map((c) => ({ ...c, setActive: c.id === matchedCompany.id })));
    }

    const session: AuthSession = {
      role: 'admin',
      email,
      displayName: matchedCompany?.ownerName || 'Owner / Admin',
      companyId: matchedCompany?.id || activeCompanyId,
    };
    setAuthSession(session);
    setRoleViewState('admin');
    setSelectedBranchId('ALL');
    openModule('dashboard', 'overview');
    notify('Welcome to Smart Dairy ERP', `Signed in as ${session.displayName} (${matchedCompany.name})`);
    return { ok: true };
  };

  const loginManager = (
    identifierInput: string,
    passwordInput: string
  ): { ok: boolean; error?: string; manager?: Manager } => {
    const identifier = identifierInput.trim().toLowerCase();
    const pass = passwordInput.trim();
    if (!identifier) {
      return { ok: false, error: 'Enter your Manager Username, Email, or Manager ID.' };
    }

    const matched = rawManagers.find(
      (m) =>
        m.username.toLowerCase() === identifier ||
        m.email.toLowerCase() === identifier ||
        m.code.toLowerCase() === identifier ||
        m.mobile.toLowerCase() === identifier
    );

    if (!matched) {
      return { ok: false, error: 'No manager found with that Username, Email, or Manager ID.' };
    }
    if (!matched.active) {
      return {
        ok: false,
        error: `Manager account "${matched.name}" (${matched.code}) is Inactive. Contact your Owner / Admin.`,
      };
    }

    const mgrCompany = companies.find((c) => c.id === matched.companyId);
    if (mgrCompany && !mgrCompany.active) {
      return {
        ok: false,
        error: `Company "${mgrCompany.name}" is currently Inactive. Please contact Admin.`,
      };
    }

    const expectedPass = matched.password || 'manager@2026';
    if (pass !== expectedPass) {
      return { ok: false, error: 'Invalid manager password (Default demo: manager@2026).' };
    }

    if (mgrCompany && !mgrCompany.setActive) {
      setCompanies((prev) => prev.map((c) => ({ ...c, setActive: c.id === mgrCompany.id })));
    }

    const firstAllowedModule: MainModuleId = matched.permissions.farmerOnboard
      ? 'farmer_onboard'
      : matched.permissions.milkCollection
        ? 'manager_collection'
        : matched.permissions.rateSheet
          ? 'milk_rate_sheet'
          : matched.permissions.farmerHistory
            ? 'farmer_history'
            : 'my_profile';

    const session: AuthSession = {
      role: 'manager',
      email: matched.email || matched.username,
      displayName: matched.name,
      managerId: matched.id,
      companyId: matched.companyId,
    };
    setAuthSession(session);
    setRoleViewState('manager');
    setSelectedBranchId(matched.branchId || 'ALL');
    openModule(firstAllowedModule);
    notify(
      `Welcome, ${matched.name}`,
      `${matched.designation} • ${mgrCompany?.name || activeCompany.name}`
    );
    return { ok: true, manager: matched };
  };

  const logoutUser = () => {
    setAuthSession(null);
    notify('Signed Out', 'You have safely exited your session.', 'info');
  };

  const updateBusiness = (patch: Partial<BusinessProfile>) => {
    setCompanies((prev) =>
      prev.map((c) => (c.id === activeCompanyId ? { ...c, ...patch } : c))
    );
    logAudit('Business Setup', 'Updated Profile', `Updated ${Object.keys(patch).join(', ')}`);
    notify('Business Profile Saved', 'Your dairy settings have been updated.');
  };

  const addCompany = (
    c: Omit<Company, 'id' | 'code' | 'setActive' | 'createdDate'>,
    setAsActiveNow = false
  ): Company => {
    const id = `comp-${Date.now()}`;
    const code = `CMP-${101 + companies.length}`;
    const canSetActive = setAsActiveNow && c.active;
    const newCompany: Company = {
      ...c,
      id,
      code,
      setActive: canSetActive,
      createdDate: TODAY,
    };

    const defaultBranch: Branch = {
      id: `br-${Date.now()}`,
      companyId: id,
      name: `${c.city.split(',')[0] || c.name} Main Center`,
      code: `${(c.logoText || 'HQ').slice(0, 3).toUpperCase()}-01`,
      city: c.city.split(',')[0] || c.city || 'HQ',
      manager: 'Pending Assignment',
      phone: c.phone,
      rawCowMilkL: 0,
      rawBuffaloMilkL: 0,
      processedMilkL: 0,
      active: c.active,
    };

    setCompanies((prev) => {
      const updated = canSetActive ? prev.map((item) => ({ ...item, setActive: false })) : prev;
      return [newCompany, ...updated];
    });
    setBranches((prev) => [...prev, defaultBranch]);

    if (canSetActive) {
      setSelectedBranchId(roleView === 'manager' || roleView === 'user' ? defaultBranch.id : 'ALL');
    }

    logAudit('Company Onboard', 'Onboarded Company', `${newCompany.name} (${code}) • Status: ${c.active ? 'Active' : 'Inactive'}`);
    notify(
      canSetActive ? 'Company Onboarded & Set Active' : 'Company Onboarded',
      canSetActive
        ? `${newCompany.name} (${code}) is now the active company for the entire system.`
        : `${newCompany.name} (${code}) added with default branch ${defaultBranch.code}.`
    );
    return newCompany;
  };

  const updateCompany = (id: string, patch: Partial<Company>) => {
    const existing = companies.find((c) => c.id === id);
    if (!existing) return;
    if (existing.setActive && patch.active === false) {
      notify(
        'Cannot Deactivate Set Active Company',
        'Switch Set Active to another Active company first before marking this company Inactive.',
        'warning'
      );
      return;
    }
    setCompanies((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    logAudit('Company Onboard', 'Updated Company', `${existing.name} (${existing.code})`);
    notify('Company Updated', `${patch.name || existing.name} details saved.`);
  };

  const toggleCompanyActiveStatus = (id: string) => {
    const target = companies.find((c) => c.id === id);
    if (!target) return;
    if (target.setActive && target.active) {
      notify(
        'Cannot Deactivate Current System Company',
        `${target.name} is currently Set Active. Please Set Active another company first.`,
        'warning'
      );
      return;
    }
    const nextActive = !target.active;
    setCompanies((prev) => prev.map((c) => (c.id === id ? { ...c, active: nextActive } : c)));
    logAudit('Company Onboard', nextActive ? 'Activated Company' : 'Deactivated Company', `${target.name} (${target.code})`);
    notify(
      nextActive ? 'Company Activated' : 'Company Marked Inactive',
      `${target.name} is now ${nextActive ? 'Active' : 'Inactive'}.`,
      nextActive ? 'success' : 'info'
    );
  };

  const setActiveCompany = (id: string): boolean => {
    const target = companies.find((c) => c.id === id);
    if (!target) return false;
    if (!target.active) {
      notify(
        'Company is Inactive',
        `Please mark "${target.name}" as Active first before setting it as the active system company.`,
        'warning'
      );
      return false;
    }
    if (target.setActive) return true;

    setCompanies((prev) => prev.map((c) => ({ ...c, setActive: c.id === id })));
    const nextCompanyBranches = rawBranches.filter((b) => (b.companyId || 'comp-1') === id);
    if (roleView === 'manager' || roleView === 'user') {
      setSelectedBranchId(nextCompanyBranches[0]?.id || 'ALL');
    } else {
      setSelectedBranchId('ALL');
    }
    logAudit('Company Onboard', 'Switched Active System Company', `System now running for ${target.name} (${target.code})`);
    notify(
      'Active System Company Changed',
      `Entire ERP system is now running for ${target.name} (${target.code}).`
    );
    return true;
  };

  const addManager = (m: Omit<Manager, 'id' | 'code' | 'companyId' | 'joinedDate'>): Manager => {
    const code = `MGR-${101 + managers.length}`;
    const newManager: Manager = {
      ...m,
      id: `mgr-${Date.now()}`,
      code,
      companyId: activeCompanyId,
      joinedDate: TODAY,
    };
    setRawManagers((prev) => [newManager, ...prev]);
    logAudit('Manager Onboard', 'Onboarded Manager', `${newManager.name} (${code}) for ${activeCompany.name}`);
    notify('Manager Onboarded', `${newManager.name} (${code}) assigned to ${activeCompany.name}.`);
    return newManager;
  };

  const updateManager = (id: string, patch: Partial<Manager>) => {
    const existing = rawManagers.find((m) => m.id === id);
    setRawManagers((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
    if (existing) {
      logAudit('Manager Onboard', 'Updated Manager', `${existing.name} (${existing.code})`);
    }
    notify('Manager Updated', 'Manager details & permissions saved.');
  };

  const deleteManager = (id: string) => {
    const target = rawManagers.find((m) => m.id === id);
    setRawManagers((prev) => prev.filter((m) => m.id !== id));
    if (target) {
      logAudit('Manager Onboard', 'Removed Manager', `${target.name} (${target.code})`);
      notify('Manager Removed', `${target.name} removed from ${activeCompany.name}.`, 'info');
    }
  };

  const addBranch = (b: Omit<Branch, 'id'>) => {
    const newBranch: Branch = { ...b, companyId: b.companyId || activeCompanyId, id: `br-${Date.now()}` };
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
    const baseCfg = rateConfigs.find((r) => r.milkType === milkType) || rateConfigs[0];
    const cfg = getEffectiveMilkRateConfig(baseCfg, priceVersions, TODAY);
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
      companyId: sheet.companyId || activeCompanyId,
      id,
      updatedAt: TODAY,
    };
    setSavedRateSheets((prev) => {
      const exists = prev.some((s) => s.id === id);
      const updated = exists ? prev.map((s) => (s.id === id ? saved : s)) : [saved, ...prev];
      if (saved.active) {
        return updated.map((s) =>
          (s.companyId || 'comp-1') === activeCompanyId && s.id !== saved.id
            ? { ...s, active: false }
            : s
        );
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
      const companyRemaining = remaining.filter((s) => (s.companyId || 'comp-1') === activeCompanyId);
      if (target?.active && companyRemaining.length > 0 && !companyRemaining.some((s) => s.active)) {
        const firstId = companyRemaining[0].id;
        return remaining.map((s) => (s.id === firstId ? { ...s, active: true } : s));
      }
      return remaining;
    });
    if (target) notify('Rate Sheet Deleted', `"${target.name}" removed.`, 'info');
  };

  const activateRateSheet = (id: string) => {
    const target = savedRateSheets.find((s) => s.id === id);
    if (!target || target.active) return;
    setSavedRateSheets((prev) =>
      prev.map((s) =>
        (s.companyId || 'comp-1') === activeCompanyId ? { ...s, active: s.id === id } : s
      )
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
      companyId: f.companyId || activeCompanyId,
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
    logAudit('Farmers', 'Updated Farmer Master', `Farmer ${id}: updated ${Object.keys(patch).join(', ')}`);
    notify('Farmer Updated', 'Farmer record updated successfully (historical entries preserved).');
  };

  const deleteFarmer = (id: string) => {
    const target = farmers.find((f) => f.id === id);
    if (!target) return;
    if (hasFarmerHistoricalTransactions(id, collections, farmerLedgerEntries, farmerPurchases)) {
      setFarmers((prev) => prev.map((f) => (f.id === id ? { ...f, active: false } : f)));
      logAudit(
        'Farmers',
        'Archived Farmer (Protected)',
        `${target.name} (${target.code}) has historical records — deactivated instead of deleting.`
      );
      notify(
        'Farmer Archived (Safe Mode)',
        `${target.name} has historical milk/khata transactions and was deactivated to protect accounting records.`,
        'warning'
      );
      return;
    }
    setFarmers((prev) => prev.filter((f) => f.id !== id));
    logAudit('Farmers', 'Removed Farmer', `${target.name} (${target.code})`);
    notify('Farmer Removed', `${target.name} removed from directory.`, 'info');
  };

  const addCollection = (input: {
    farmerId: string;
    milkType: 'Cow' | 'Buffalo';
    shift: 'Morning' | 'Evening';
    date?: string;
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
    const collectionDate = input.date || TODAY;
    const time = new Date().toTimeString().slice(0, 5);

    const newCol: MilkCollection = {
      id: `col-${Date.now()}`,
      companyId: activeCompanyId,
      receiptNo,
      date: collectionDate,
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
        date: collectionDate,
        time,
        dateTime: `${collectionDate} ${time}`,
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
        companyId: activeCompanyId,
        dateTime: `${collectionDate} ${time}`,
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
    const newPur: MilkPurchase = { ...p, companyId: p.companyId || activeCompanyId, id: `pur-${Date.now()}`, invoiceNo };
    setPurchases((prev) => [newPur, ...prev]);
    setStockMovements((prev) => [
      {
        id: `sm-${Date.now()}`,
        companyId: activeCompanyId,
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
    setCustomers((prev) => [{ ...c, companyId: c.companyId || activeCompanyId, id: `c-${Date.now()}`, code }, ...prev]);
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
          companyId: activeCompanyId,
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
    setDeliveries((prev) => [{ ...d, companyId: d.companyId || activeCompanyId, id: `del-${Date.now()}` }, ...prev]);
    notify('Delivery Scheduled', `${d.customerName} added to ${d.route}`);
  };

  const addProduct = (p: Omit<DairyProduct, 'id'>) => {
    setProducts((prev) => [{ ...p, companyId: p.companyId || activeCompanyId, id: `p-${Date.now()}` }, ...prev]);
    notify('Product Added', `${p.name} added to catalog.`);
  };

  const updateProduct = (id: string, patch: Partial<DairyProduct>) => {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const updated = { ...p, ...patch };
        if (patch.status !== 'Inactive') {
          updated.status = updated.stockQty <= updated.minStockAlert ? 'Low Stock' : 'Active';
        }
        return updated;
      })
    );
    logAudit('Inventory', 'Updated Product Master', `Product ${id}: updated ${Object.keys(patch).join(', ')}`);
    notify('Product Updated', 'Product details updated (historical invoices & khata unchanged).');
  };

  const deleteProduct = (id: string) => {
    const target = products.find((p) => p.id === id);
    if (!target) return;
    if (hasProductHistoricalTransactions(id, farmerPurchases, posInvoices)) {
      setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, status: 'Inactive' } : p)));
      logAudit(
        'Inventory',
        'Archived Product (Protected)',
        `${target.name} (${target.sku}) has past sales/purchases — deactivated instead of deleting.`
      );
      notify(
        'Product Archived (Safe Mode)',
        `${target.name} has historical transactions and was marked Inactive to preserve past records.`,
        'warning'
      );
      return;
    }
    setProducts((prev) => prev.filter((p) => p.id !== id));
    logAudit('Inventory', 'Deleted Product', `${target.name} (${target.sku})`);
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
        companyId: activeCompanyId,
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
    const newBatch: ProcessingBatch = { ...b, companyId: b.companyId || activeCompanyId, id: `pb-${Date.now()}`, batchNo };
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
        companyId: activeCompanyId,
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
        companyId: activeCompanyId,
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
    const prefix = centralSettings.invoice.invoicePrefix || 'INV-';
    const invoiceNo = `${prefix}${4404 + posInvoices.length}`;
    const dateTime = `${TODAY} ${new Date().toTimeString().slice(0, 5)}`;
    const newInv: PosInvoice = { ...inv, companyId: inv.companyId || activeCompanyId, id: `inv-${Date.now()}`, invoiceNo, dateTime };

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
      companyId: activeCompanyId,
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
    const newPay: PaymentTransaction = { ...p, companyId: p.companyId || activeCompanyId, id: `pay-${Date.now()}`, voucherNo };
    setPayments((prev) => [newPay, ...prev]);

    if (p.partyType === 'Farmer') {
      const farmer = farmers.find((f) => f.id === p.partyId);
      const nowTime = new Date().toTimeString().slice(0, 5);
      const prevBal = computeFarmerSignedBalance(p.partyId, farmerLedgerEntries, farmerPurchases);
      const receiptNo = `${centralSettings.invoice.receiptPrefix || 'PAY-'}${5001 + farmerPayments.length}`;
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
      description: `${newPurchase.productName} (${qty} ${input.unit} × ₹${unitPrice.toFixed(2)}${conversionNote})${deductedFromBalance ? '' : ` [${input.paymentType} — No Milk Balance Deduction]`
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
      `${purchaseNo} — ${farmer.name} purchased ${qty} ${input.unit} ${newPurchase.productName} (₹${totalAmount.toFixed(2)}, ${input.paymentType})${linkedProduct && baseQtyToAdd && baseUnitToAdd ? ` • Stock +${baseQtyToAdd} ${baseUnitToAdd}` : ''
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

    if (centralSettings.khata.requireRefForUpiBank && input.method !== 'Cash' && !input.reference.trim()) {
      notify(
        'Transaction Reference Required',
        `Central Khata Settings require a UTR/UPI reference for ${input.method} payments.`,
        'error'
      );
      return { ok: false, error: 'Reference required by Khata settings' };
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
    const receiptNo = `${centralSettings.invoice.receiptPrefix || 'PAY-'}${5001 + farmerPayments.length}`;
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
      notify('Authorization Required', 'Only Super Admin, Admin, or authorized Managers can reverse financial entries.', 'error');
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
    setProductCategories(INITIAL_PRODUCT_CATEGORIES);
    setMasterUnits(INITIAL_UNITS);
    setSuppliers(INITIAL_SUPPLIERS);
    setPaymentMethods(INITIAL_PAYMENT_METHODS);
    setPriceVersions(INITIAL_PRICE_VERSIONS);
    setCentralSettings(INITIAL_CENTRAL_SETTINGS);
    setCentralRoleMatrices(DEFAULT_CENTRAL_ROLE_MATRICES);
    setBackupHistory(INITIAL_BACKUP_HISTORY);
    notify('Demo Data Restored', 'Farmer financial ledger & settings reset to initial sample records.', 'info');
  };

  // --- Central Settings & Master Data Synchronization Actions ---

  const guardSettingsPermission = (allowed: boolean, label: string): boolean => {
    if (!allowed || effectiveCentralPermissions.readOnly) {
      notify('Permission Denied', `Your active role (${activeCentralRole}) cannot modify ${label}.`, 'error');
      return false;
    }
    return true;
  };

  const addProductCategory = (c: Omit<MasterProductCategory, 'id' | 'createdAt'>): LedgerActionResult => {
    if (!guardSettingsPermission(effectiveCentralPermissions.canManageProductsAndPrices, 'Product Categories')) {
      return { ok: false, error: 'Permission denied' };
    }
    if (productCategories.some((x) => x.name.trim().toLowerCase() === c.name.trim().toLowerCase())) {
      notify('Duplicate Category', `Category "${c.name}" already exists.`, 'error');
      return { ok: false, error: 'Duplicate category' };
    }
    const created: MasterProductCategory = {
      ...c,
      id: `cat-${Date.now()}`,
      createdAt: TODAY,
    };
    setProductCategories((prev) => [created, ...prev]);
    logAudit('Central Settings', 'Added Product Category', `${created.name} (${created.code}) • GST ${created.defaultGstPct}%`);
    notify('Category Added', `"${created.name}" is now available across all forms.`);
    return { ok: true };
  };

  const updateProductCategory = (id: string, patch: Partial<MasterProductCategory>): LedgerActionResult => {
    if (!guardSettingsPermission(effectiveCentralPermissions.canManageProductsAndPrices, 'Product Categories')) {
      return { ok: false, error: 'Permission denied' };
    }
    setProductCategories((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    logAudit('Central Settings', 'Updated Product Category', `Category ${id}: ${JSON.stringify(patch)}`);
    notify('Category Updated', 'Product category master synchronized.');
    return { ok: true };
  };

  const addMasterUnit = (u: Omit<MasterUnit, 'id' | 'createdAt'>): LedgerActionResult => {
    if (!guardSettingsPermission(effectiveCentralPermissions.canManageSettings, 'Units')) {
      return { ok: false, error: 'Permission denied' };
    }
    if (masterUnits.some((x) => x.name.trim().toLowerCase() === u.name.trim().toLowerCase())) {
      notify('Duplicate Unit', `Unit "${u.name}" already exists.`, 'error');
      return { ok: false, error: 'Duplicate unit' };
    }
    const created: MasterUnit = { ...u, id: `unit-${Date.now()}`, createdAt: TODAY };
    setMasterUnits((prev) => [created, ...prev]);
    logAudit('Central Settings', 'Added Measurement Unit', `${created.name} (${created.shortCode})`);
    notify('Unit Added', `"${created.name}" is now available in Product & Purchase forms.`);
    return { ok: true };
  };

  const updateMasterUnit = (id: string, patch: Partial<MasterUnit>): LedgerActionResult => {
    if (!guardSettingsPermission(effectiveCentralPermissions.canManageSettings, 'Units')) {
      return { ok: false, error: 'Permission denied' };
    }
    setMasterUnits((prev) => prev.map((u) => (u.id === id ? { ...u, ...patch } : u)));
    logAudit('Central Settings', 'Updated Measurement Unit', `Unit ${id}: ${JSON.stringify(patch)}`);
    notify('Unit Updated', 'Unit settings synchronized.');
    return { ok: true };
  };

  const addSupplier = (s: Omit<Supplier, 'id' | 'code' | 'createdAt' | 'updatedAt'>): LedgerActionResult => {
    if (!guardSettingsPermission(effectiveCentralPermissions.canManageSuppliers, 'Suppliers')) {
      return { ok: false, error: 'Permission denied' };
    }
    if (suppliers.some((x) => x.name.trim().toLowerCase() === s.name.trim().toLowerCase())) {
      notify('Duplicate Supplier', `Supplier "${s.name}" already exists.`, 'error');
      return { ok: false, error: 'Duplicate supplier' };
    }
    const code = `SUP-${101 + suppliers.length}`;
    const created: Supplier = {
      ...s,
      id: `sup-${Date.now()}`,
      code,
      createdAt: TODAY,
      updatedAt: TODAY,
    };
    setSuppliers((prev) => [created, ...prev]);
    logAudit('Central Settings', 'Added Supplier', `${created.name} (${created.code})`);
    notify('Supplier Added', `${created.name} (${created.code}) is now available for milk purchases.`);
    return { ok: true };
  };

  const updateSupplier = (id: string, patch: Partial<Supplier>): LedgerActionResult => {
    if (!guardSettingsPermission(effectiveCentralPermissions.canManageSuppliers, 'Suppliers')) {
      return { ok: false, error: 'Permission denied' };
    }
    setSuppliers((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...patch, updatedAt: TODAY } : s))
    );
    logAudit('Central Settings', 'Updated Supplier', `Supplier ${id}: ${Object.keys(patch).join(', ')}`);
    notify('Supplier Updated', 'Supplier master updated (past purchase invoices unchanged).');
    return { ok: true };
  };

  const archiveSupplier = (id: string): LedgerActionResult => {
    if (!guardSettingsPermission(effectiveCentralPermissions.canManageSuppliers, 'Suppliers')) {
      return { ok: false, error: 'Permission denied' };
    }
    const sup = suppliers.find((s) => s.id === id);
    if (!sup) return { ok: false, error: 'Not found' };
    if (hasSupplierHistoricalTransactions(sup.name, purchases)) {
      setSuppliers((prev) =>
        prev.map((s) => (s.id === id ? { ...s, active: false, updatedAt: TODAY } : s))
      );
      logAudit('Central Settings', 'Archived Supplier (Protected)', `${sup.name} deactivated to protect past purchase records.`);
      notify('Supplier Archived', `${sup.name} deactivated; historical purchase invoices remain intact.`, 'warning');
      return { ok: true };
    }
    setSuppliers((prev) => prev.filter((s) => s.id !== id));
    logAudit('Central Settings', 'Removed Supplier', `${sup.name} (${sup.code})`);
    notify('Supplier Removed', `${sup.name} removed.`, 'info');
    return { ok: true };
  };

  const addPaymentMethod = (pm: Omit<PaymentMethodConfig, 'id'>): LedgerActionResult => {
    if (!guardSettingsPermission(effectiveCentralPermissions.canManageSettings, 'Payment Methods')) {
      return { ok: false, error: 'Permission denied' };
    }
    const created: PaymentMethodConfig = { ...pm, id: `pm-${Date.now()}` };
    setPaymentMethods((prev) => [...prev, created]);
    logAudit('Central Settings', 'Added Payment Method', `${created.name} (${created.code})`);
    notify('Payment Method Added', `"${created.name}" enabled.`);
    return { ok: true };
  };

  const updatePaymentMethod = (id: string, patch: Partial<PaymentMethodConfig>): LedgerActionResult => {
    if (!guardSettingsPermission(effectiveCentralPermissions.canManageSettings, 'Payment Methods')) {
      return { ok: false, error: 'Permission denied' };
    }
    setPaymentMethods((prev) => prev.map((pm) => (pm.id === id ? { ...pm, ...patch } : pm)));
    logAudit('Central Settings', 'Updated Payment Method', `Method ${id}: ${JSON.stringify(patch)}`);
    notify('Payment Method Updated', 'Payment rules updated.');
    return { ok: true };
  };

  const scheduleProductPriceVersion = (input: {
    productId: string;
    newPrice: number;
    effectiveDate: string;
    reason: string;
  }): LedgerActionResult => {
    if (!guardSettingsPermission(effectiveCentralPermissions.canManageProductsAndPrices, 'Product Prices')) {
      return { ok: false, error: 'Permission denied' };
    }
    const prod = products.find((p) => p.id === input.productId);
    if (!prod || input.newPrice <= 0 || !input.reason.trim()) {
      notify('Invalid Price Update', 'Valid product, positive price, and update reason are required.', 'error');
      return { ok: false, error: 'Invalid input' };
    }
    const nowTime = new Date().toTimeString().slice(0, 5);
    const actor = getActorName();
    const version: PriceVersionRecord = {
      id: `pv-${Date.now()}`,
      entityType: 'Product',
      entityId: prod.id,
      entityName: prod.name,
      previousPrice: prod.sellingPrice,
      newPrice: roundCurrency(input.newPrice),
      effectiveDate: input.effectiveDate || TODAY,
      createdAt: `${TODAY} ${nowTime}`,
      updatedBy: actor,
      reason: input.reason.trim(),
    };
    setPriceVersions((prev) => [version, ...prev]);

    // Update live sellingPrice only if effective date is today or earlier; historical invoices/purchases keep their own snapshot!
    if (version.effectiveDate <= TODAY) {
      setProducts((prev) =>
        prev.map((p) => (p.id === prod.id ? { ...p, sellingPrice: version.newPrice } : p))
      );
    }

    logAudit(
      'Price Versioning',
      version.effectiveDate > TODAY ? 'Scheduled Future Product Price' : 'Updated Product Price',
      `${prod.name}: ₹${prod.sellingPrice} → ₹${version.newPrice} (Effective ${version.effectiveDate}) • Reason: ${version.reason}`
    );
    notify(
      version.effectiveDate > TODAY ? 'Future Price Scheduled' : 'Product Price Updated',
      `${prod.name}: ₹${prod.sellingPrice} → ₹${version.newPrice} (Effective ${version.effectiveDate}). Past transactions remain unchanged.`
    );
    return { ok: true };
  };

  const scheduleMilkRateVersion = (input: {
    milkType: 'Cow' | 'Buffalo';
    newBaseRate: number;
    effectiveDate: string;
    reason: string;
    configPatch?: Partial<MilkRateConfig>;
  }): LedgerActionResult => {
    if (!guardSettingsPermission(effectiveCentralPermissions.canManageMilkRates, 'Milk Rates')) {
      return { ok: false, error: 'Permission denied' };
    }
    const current = rateConfigs.find((r) => r.milkType === input.milkType) || rateConfigs[0];
    if (!current || input.newBaseRate <= 0 || !input.reason.trim()) {
      notify('Invalid Rate Update', 'Valid base rate and reason are required.', 'error');
      return { ok: false, error: 'Invalid input' };
    }
    const nowTime = new Date().toTimeString().slice(0, 5);
    const actor = getActorName();
    const version: PriceVersionRecord = {
      id: `pv-rate-${Date.now()}`,
      entityType: 'MilkRate',
      entityId: input.milkType,
      entityName: `${input.milkType} Milk Base Rate`,
      previousPrice: current.baseRate,
      newPrice: roundCurrency(input.newBaseRate),
      effectiveDate: input.effectiveDate || TODAY,
      createdAt: `${TODAY} ${nowTime}`,
      updatedBy: actor,
      reason: input.reason.trim(),
      rateConfigPatch: input.configPatch,
    };
    setPriceVersions((prev) => [version, ...prev]);

    if (version.effectiveDate <= TODAY) {
      const nextCfg: MilkRateConfig = {
        ...current,
        ...(input.configPatch || {}),
        baseRate: version.newPrice,
        effectiveDate: version.effectiveDate,
        updatedBy: actor,
      };
      updateRateConfig(nextCfg);
    } else {
      logAudit(
        'Milk Rate Versioning',
        'Scheduled Future Milk Rate',
        `${input.milkType}: Base ₹${current.baseRate} → ₹${version.newPrice} (Effective ${version.effectiveDate})`
      );
      notify(
        'Future Milk Rate Scheduled',
        `${input.milkType} rate ₹${version.newPrice}/L scheduled for ${version.effectiveDate}.`
      );
    }
    return { ok: true };
  };

  const getEffectivePriceForProduct = (productId: string, targetDate = TODAY): number => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return 0;
    return getEffectiveProductPrice(prod, priceVersions, targetDate).price;
  };

  const updateCentralSettings = (patch: {
    khata?: Partial<CentralSystemSettings['khata']>;
    inventory?: Partial<CentralSystemSettings['inventory']>;
    invoice?: Partial<CentralSystemSettings['invoice']>;
    tax?: Partial<CentralSystemSettings['tax']>;
    backup?: Partial<CentralSystemSettings['backup']>;
  }): LedgerActionResult => {
    if (!guardSettingsPermission(effectiveCentralPermissions.canManageSettings, 'System Settings')) {
      return { ok: false, error: 'Permission denied' };
    }
    setCentralSettings((prev) => ({
      khata: { ...prev.khata, ...(patch.khata || {}) },
      inventory: { ...prev.inventory, ...(patch.inventory || {}) },
      invoice: { ...prev.invoice, ...(patch.invoice || {}) },
      tax: { ...prev.tax, ...(patch.tax || {}) },
      backup: { ...prev.backup, ...(patch.backup || {}) },
    }));
    if (patch.tax?.gstNumber !== undefined) {
      setBusiness((b) => ({ ...b, gstNumber: patch.tax?.gstNumber || b.gstNumber }));
    }
    logAudit('Central Settings', 'Updated System Configuration', `Updated sections: ${Object.keys(patch).join(', ')}`);
    notify('Settings Saved', 'Central configuration synchronized across ERP modules.');
    return { ok: true };
  };

  const updateCentralRoleMatrix = (
    role: CentralRoleName,
    patch: Partial<CentralRolePermissionMatrix>
  ): LedgerActionResult => {
    if (!guardSettingsPermission(effectiveCentralPermissions.canManageSettings, 'Role Permissions')) {
      return { ok: false, error: 'Permission denied' };
    }
    if (role === 'Super Admin' && roleView !== 'superadmin') {
      notify('Restricted', 'Only Super Admin can alter Super Admin permissions.', 'error');
      return { ok: false, error: 'Restricted' };
    }
    setCentralRoleMatrices((prev) => ({
      ...prev,
      [role]: { ...prev[role], ...patch },
    }));
    logAudit('Permissions', 'Updated Role Matrix', `${role}: ${JSON.stringify(patch)}`);
    notify('Role Permissions Updated', `${role} permissions updated.`);
    return { ok: true };
  };

  const createBackupSnapshot = (
    trigger: 'Manual' | 'Automatic' | 'Pre-Restore Safety' = 'Manual',
    note = ''
  ): BackupSnapshotRecord => {
    const nowTime = new Date().toTimeString().slice(0, 5);
    const createdAt = `${TODAY} ${nowTime}`;
    const actor = getActorName();
    const snapshotData = {
      exportedAt: new Date().toISOString(),
      schemaVersion: 'central-settings-v1',
      business,
      branches,
      farmers,
      products,
      productCategories,
      masterUnits,
      suppliers,
      paymentMethods,
      priceVersions,
      centralSettings,
      centralRoleMatrices,
      rateConfigs,
      rateHistory,
      savedRateSheets,
      collections,
      purchases,
      posInvoices,
      payments,
      stockMovements,
      farmerPurchases,
      farmerPayments,
      farmerDeductions,
      farmerLedgerEntries,
      auditLogs,
    };

    const record: BackupSnapshotRecord = {
      id: `bkp-${Date.now()}`,
      backupNo: `BKP-${101 + backupHistory.length}`,
      createdAt,
      createdBy: trigger === 'Automatic' ? 'Auto Scheduler' : actor,
      trigger,
      note: note || `${trigger} full database snapshot`,
      recordCounts: {
        farmers: farmers.length,
        products: products.length,
        collections: collections.length,
        ledgerEntries: farmerLedgerEntries.length,
        purchases: farmerPurchases.length,
        payments: farmerPayments.length,
        suppliers: suppliers.length,
      },
      payloadJson: JSON.stringify(snapshotData),
    };

    setBackupHistory((prev) =>
      [record, ...prev].slice(0, Math.max(3, centralSettings.backup.maxRetainedBackups))
    );
    if (trigger === 'Automatic') {
      setCentralSettings((prev) => ({
        ...prev,
        backup: { ...prev.backup, lastAutoBackupAt: createdAt },
      }));
    }
    logAudit(
      'Backup & Recovery',
      `${trigger} Backup Created`,
      `${record.backupNo} (${record.recordCounts.ledgerEntries} ledger txns, ${record.recordCounts.farmers} farmers, ${record.recordCounts.products} products)`
    );
    if (trigger === 'Manual') {
      notify('Backup Snapshot Created', `${record.backupNo} saved to Backup History.`);
    }
    return record;
  };

  const restoreFromBackupSnapshot = (backupIdOrJson: string): LedgerActionResult => {
    if (!guardSettingsPermission(effectiveCentralPermissions.canManageBackups, 'Backup & Restore')) {
      return { ok: false, error: 'Permission denied' };
    }
    const existingRecord = backupHistory.find((b) => b.id === backupIdOrJson);
    const rawJson = existingRecord ? existingRecord.payloadJson : backupIdOrJson;
    const validation = parseAndValidateBackupPayload(rawJson);
    if (!validation.ok) {
      notify('Restore Failed', validation.error, 'error');
      return { ok: false, error: validation.error };
    }

    // Create pre-restore safety snapshot first
    createBackupSnapshot(
      'Pre-Restore Safety',
      existingRecord ? `Auto safety before restoring ${existingRecord.backupNo}` : 'Auto safety before JSON file restore'
    );

    const d = validation.data;
    if (d.business && typeof d.business === 'object') setBusiness(d.business as BusinessProfile);
    if (Array.isArray(d.branches)) setBranches(d.branches as Branch[]);
    if (Array.isArray(d.farmers)) setFarmers(d.farmers as Farmer[]);
    if (Array.isArray(d.products)) setProducts(d.products as DairyProduct[]);
    if (Array.isArray(d.productCategories)) setProductCategories(d.productCategories as MasterProductCategory[]);
    if (Array.isArray(d.masterUnits)) setMasterUnits(d.masterUnits as MasterUnit[]);
    if (Array.isArray(d.suppliers)) setSuppliers(d.suppliers as Supplier[]);
    if (Array.isArray(d.paymentMethods)) setPaymentMethods(d.paymentMethods as PaymentMethodConfig[]);
    if (Array.isArray(d.priceVersions)) setPriceVersions(d.priceVersions as PriceVersionRecord[]);
    if (d.centralSettings && typeof d.centralSettings === 'object') {
      setCentralSettings(d.centralSettings as CentralSystemSettings);
    }
    if (d.centralRoleMatrices && typeof d.centralRoleMatrices === 'object') {
      setCentralRoleMatrices(d.centralRoleMatrices as Record<CentralRoleName, CentralRolePermissionMatrix>);
    }
    if (Array.isArray(d.rateConfigs)) setRateConfigs(d.rateConfigs as MilkRateConfig[]);
    if (Array.isArray(d.rateHistory)) setRateHistory(d.rateHistory as RateHistoryItem[]);
    if (Array.isArray(d.savedRateSheets)) setSavedRateSheets(d.savedRateSheets as SavedRateSheet[]);
    if (Array.isArray(d.collections)) setCollections(d.collections as MilkCollection[]);
    if (Array.isArray(d.purchases)) setPurchases(d.purchases as MilkPurchase[]);
    if (Array.isArray(d.posInvoices)) setPosInvoices(d.posInvoices as PosInvoice[]);
    if (Array.isArray(d.payments)) setPayments(d.payments as PaymentTransaction[]);
    if (Array.isArray(d.stockMovements)) setStockMovements(d.stockMovements as StockMovement[]);
    if (Array.isArray(d.farmerPurchases)) setFarmerPurchases(d.farmerPurchases as FarmerPurchase[]);
    if (Array.isArray(d.farmerPayments)) setFarmerPayments(d.farmerPayments as FarmerPaymentRecord[]);
    if (Array.isArray(d.farmerDeductions)) setFarmerDeductions(d.farmerDeductions as FarmerDeduction[]);
    if (Array.isArray(d.farmerLedgerEntries)) setFarmerLedgerEntries(d.farmerLedgerEntries as FarmerLedgerEntry[]);
    if (Array.isArray(d.customFarmerProducts)) setCustomFarmerProducts(d.customFarmerProducts as CustomProductConfig[]);

    logAudit(
      'Backup & Recovery',
      'Database Restored',
      existingRecord ? `Restored from ${existingRecord.backupNo}` : 'Restored from uploaded JSON backup'
    );
    notify('Backup Restored Successfully', 'All master data & historical ledger records restored.');
    return { ok: true };
  };

  const addExpense = (e: Omit<ExpenseRecord, 'id' | 'receiptNo'>) => {
    const receiptNo = `EXP-${105 + expenses.length}`;
    setExpenses((prev) => [{ ...e, companyId: e.companyId || activeCompanyId, id: `exp-${Date.now()}`, receiptNo }, ...prev]);
    notify('Expense Recorded', `${e.category}: ₹${e.amount.toLocaleString('en-IN')}`);
  };

  const addEmployee = (e: Omit<Employee, 'id' | 'empCode'>) => {
    const empCode = `EMP-0${employees.length + 1}`;
    setEmployees((prev) => [{ ...e, companyId: e.companyId || activeCompanyId, id: `emp-${Date.now()}`, empCode }, ...prev]);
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

  const persistPlans = (nextPlans: SubscriptionPlanConfig[]) => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem('dairy_erp_subscription_plans', JSON.stringify(nextPlans));
    } catch {
      // ignore storage errors
    }
  };

  const updatePlanConfig = (plan: SubscriptionPlanConfig) => {
    const existing = plans.find((p) => p.id === plan.id);
    const trimmedName = plan.name.trim() || existing?.name || 'Custom Plan';
    const sanitized: SubscriptionPlanConfig = {
      ...plan,
      name: trimmedName,
      monthlyPrice: Math.max(0, Number(plan.monthlyPrice) || 0),
      yearlyPrice: Math.max(0, Number(plan.yearlyPrice) || 0),
      maxBranches: Math.max(1, Math.round(Number(plan.maxBranches) || 1)),
      maxUsers: Math.max(1, Math.round(Number(plan.maxUsers) || 1)),
      maxFarmers: Math.max(1, Math.round(Number(plan.maxFarmers) || 1)),
      features: plan.features.map((f) => f.trim()).filter(Boolean),
    };

    const nextPlans = plans.map((p) => (p.id === sanitized.id ? sanitized : p));
    setPlans(nextPlans);
    persistPlans(nextPlans);

    if (existing) {
      if (existing.name !== sanitized.name) {
        setCompanies((prev) =>
          prev.map((c) => (c.plan === existing.name ? { ...c, plan: sanitized.name } : c))
        );
      }
      setTenants((prev) =>
        prev.map((t) =>
          t.plan === existing.name
            ? { ...t, plan: sanitized.name, monthlyRevenueFee: sanitized.monthlyPrice }
            : t
        )
      );
    }

    logAudit('Company Onboard', 'Updated Plan Settings', `${sanitized.name} • ₹${sanitized.monthlyPrice}/mo`);
    notify('Plan Settings Saved', `${sanitized.name} plan configuration updated.`);
  };

  const addPlanConfig = (plan: Omit<SubscriptionPlanConfig, 'id'>): SubscriptionPlanConfig => {
    const trimmedName = plan.name.trim() || `Plan ${plans.length + 1}`;
    const newPlan: SubscriptionPlanConfig = {
      ...plan,
      id: `plan-${Date.now()}`,
      name: trimmedName,
      monthlyPrice: Math.max(0, Number(plan.monthlyPrice) || 0),
      yearlyPrice: Math.max(0, Number(plan.yearlyPrice) || 0),
      maxBranches: Math.max(1, Math.round(Number(plan.maxBranches) || 1)),
      maxUsers: Math.max(1, Math.round(Number(plan.maxUsers) || 1)),
      maxFarmers: Math.max(1, Math.round(Number(plan.maxFarmers) || 1)),
      features: plan.features.map((f) => f.trim()).filter(Boolean),
    };
    const nextPlans = [...plans, newPlan];
    setPlans(nextPlans);
    persistPlans(nextPlans);
    logAudit('Company Onboard', 'Created Subscription Plan', `${newPlan.name} • ₹${newPlan.monthlyPrice}/mo`);
    notify('New Plan Created', `${newPlan.name} added to Company Onboard plans.`);
    return newPlan;
  };

  const deletePlanConfig = (id: string) => {
    const target = plans.find((p) => p.id === id);
    if (!target) return;
    if (plans.length <= 1) {
      notify('Cannot Delete Last Plan', 'At least one subscription plan must remain configured.', 'warning');
      return;
    }
    const inUseByCompany = companies.some((c) => c.plan === target.name);
    if (inUseByCompany) {
      notify(
        'Plan In Use',
        `"${target.name}" is assigned to one or more companies. Switch their plan before deleting.`,
        'warning'
      );
      return;
    }
    const nextPlans = plans.filter((p) => p.id !== id);
    setPlans(nextPlans);
    persistPlans(nextPlans);
    logAudit('Company Onboard', 'Deleted Subscription Plan', target.name);
    notify('Plan Deleted', `${target.name} removed from plans.`, 'info');
  };

  const resetPlansToDefault = () => {
    setPlans(INITIAL_PLANS);
    persistPlans(INITIAL_PLANS);
    logAudit('Company Onboard', 'Reset Plan Settings', 'Restored default subscription plans');
    notify('Default Plans Restored', 'All default plans and pricing have been restored.', 'info');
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
        authSession,
        loggedInManager,
        userActionPermissions,
        toggleUserActionPermission,
        setUserActionPermissionsBatch,
        loginUser,
        loginManager,
        logoutUser,
        companies,
        activeCompany,
        activeCompanyId,
        addCompany,
        updateCompany,
        toggleCompanyActiveStatus,
        setActiveCompany,
        managers,
        allManagers: rawManagers,
        addManager,
        updateManager,
        deleteManager,
        business,
        updateBusiness,
        branches,
        allBranches: rawBranches,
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
        addPlanConfig,
        deletePlanConfig,
        resetPlansToDefault,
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
        productCategories,
        addProductCategory,
        updateProductCategory,
        masterUnits,
        addMasterUnit,
        updateMasterUnit,
        suppliers,
        addSupplier,
        updateSupplier,
        archiveSupplier,
        paymentMethods,
        addPaymentMethod,
        updatePaymentMethod,
        priceVersions,
        scheduleProductPriceVersion,
        scheduleMilkRateVersion,
        getEffectivePriceForProduct,
        centralSettings,
        updateCentralSettings,
        centralRoleMatrices,
        activeCentralRole,
        effectiveCentralPermissions,
        viewerReadOnlyMode,
        setViewerReadOnlyMode,
        updateCentralRoleMatrix,
        backupHistory,
        createBackupSnapshot,
        restoreFromBackupSnapshot,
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
