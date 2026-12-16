import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AppNotification,
  AuditLog,
  Branch,
  BusinessProfile,
  Company,
  Customer,
  DairyProduct,
  DeliveryRecord,
  Employee,
  ExpenseRecord,
  Farmer,
  Language,
  MainModuleId,
  Manager,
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
  INITIAL_COLLECTIONS,
  INITIAL_COMPANIES,
  INITIAL_CUSTOMERS,
  INITIAL_DELIVERIES,
  INITIAL_EMPLOYEES,
  INITIAL_EXPENSES,
  INITIAL_FARMERS,
  INITIAL_MANAGERS,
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

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  type: 'success' | 'error' | 'info' | 'warning';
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
    company_onboard: 'companies',
    manager_onboard: 'managers',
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
    else if (mod === 'company_onboard') setCurrentPageState('company_onboard');
    else if (mod === 'manager_onboard') setCurrentPageState('manager_onboard');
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

  const [companies, setCompanies] = useState<Company[]>(INITIAL_COMPANIES);
  const [rawManagers, setRawManagers] = useState<Manager[]>(INITIAL_MANAGERS);
  const [rawBranches, setBranches] = useState<Branch[]>(INITIAL_BRANCHES);
  const [rawFarmers, setFarmers] = useState<Farmer[]>(INITIAL_FARMERS);
  const [rateConfigs, setRateConfigs] = useState<MilkRateConfig[]>(INITIAL_RATE_CONFIGS);
  const [rateHistory, setRateHistory] = useState<RateHistoryItem[]>(INITIAL_RATE_HISTORY);
  const [rawCollections, setCollections] = useState<MilkCollection[]>(INITIAL_COLLECTIONS);
  const [rawPurchases, setPurchases] = useState<MilkPurchase[]>(INITIAL_PURCHASES);
  const [rawCustomers, setCustomers] = useState<Customer[]>(INITIAL_CUSTOMERS);
  const [rawDeliveries, setDeliveries] = useState<DeliveryRecord[]>(INITIAL_DELIVERIES);
  const [rawProducts, setProducts] = useState<DairyProduct[]>(INITIAL_PRODUCTS);
  const [rawStockMovements, setStockMovements] = useState<StockMovement[]>(INITIAL_STOCK_MOVEMENTS);
  const [rawProcessingBatches, setProcessingBatches] = useState<ProcessingBatch[]>(INITIAL_PROCESSING_BATCHES);
  const [rawPosInvoices, setPosInvoices] = useState<PosInvoice[]>(INITIAL_POS_INVOICES);
  const [rawPayments, setPayments] = useState<PaymentTransaction[]>(INITIAL_PAYMENTS);
  const [rawExpenses, setExpenses] = useState<ExpenseRecord[]>(INITIAL_EXPENSES);
  const [rawEmployees, setEmployees] = useState<Employee[]>(INITIAL_EMPLOYEES);
  const [tenants, setTenants] = useState<TenantBusiness[]>(INITIAL_TENANTS);
  const [plans, setPlans] = useState<SubscriptionPlanConfig[]>(INITIAL_PLANS);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(INITIAL_AUDIT_LOGS);
  const [notifications, setNotifications] = useState<AppNotification[]>(INITIAL_NOTIFICATIONS);
  const [rateSheetOverrides, setRateSheetOverrides] = useState<Record<string, number>>({});
  const [rawSavedRateSheets, setSavedRateSheets] = useState<SavedRateSheet[]>(INITIAL_SAVED_RATE_SHEETS);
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

  const setRoleView = (role: UserRoleView) => {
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
    setCompanies((prev) => prev.map((c) => (c.id === activeCompanyId ? { ...c, email } : c)));
    setCurrentPage('dashboard');
    notify('Welcome to Smart Dairy ERP', `Signed in as ${email}`);
  };

  const logoutUser = () => {
    setIsAuthenticated(false);
    setCurrentPage('setup');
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
      companyId: activeCompanyId,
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
    setFarmers((prev) =>
      prev.map((f) =>
        f.id === farmer.id
          ? {
              ...f,
              totalSuppliedL: Number((f.totalSuppliedL + input.quantityL).toFixed(2)),
              pendingBalance: Number((f.pendingBalance + totalAmount).toFixed(2)),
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
    const amtDelta = nextTotal - existing.totalAmount;

    setCollections((prev) => prev.map((c) => (c.id === id ? updated : c)));
    setFarmers((prev) =>
      prev.map((f) =>
        f.id === existing.farmerId
          ? {
              ...f,
              totalSuppliedL: Math.max(0, Number((f.totalSuppliedL + qtyDelta).toFixed(2))),
              pendingBalance: Math.max(0, Number((f.pendingBalance + amtDelta).toFixed(2))),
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
    setFarmers((prev) =>
      prev.map((f) =>
        f.id === col.farmerId
          ? {
              ...f,
              totalSuppliedL: Math.max(0, Number((f.totalSuppliedL - col.quantityL).toFixed(2))),
              pendingBalance: Math.max(0, Number((f.pendingBalance - col.totalAmount).toFixed(2))),
            }
          : f
      )
    );
    logAudit('Milk Collection', 'Deleted Entry (Authorized)', `${col.receiptNo} removed`);
    notify('Collection Entry Deleted', `${col.receiptNo} reversed from farmer ledger.`, 'warning');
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
          const nextQty = Math.max(0, p.stockQty + input.changeQty);
          return {
            ...p,
            stockQty: nextQty,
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
    const invoiceNo = `INV-${4404 + posInvoices.length}`;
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

  const addPayment = (p: Omit<PaymentTransaction, 'id' | 'voucherNo'>) => {
    const voucherNo = `VCH-${705 + payments.length}`;
    const newPay: PaymentTransaction = { ...p, companyId: p.companyId || activeCompanyId, id: `pay-${Date.now()}`, voucherNo };
    setPayments((prev) => [newPay, ...prev]);

    if (p.partyType === 'Farmer') {
      setFarmers((prev) =>
        prev.map((f) =>
          f.id === p.partyId ? { ...f, pendingBalance: Math.max(0, Number((f.pendingBalance - p.amount).toFixed(2))) } : f
        )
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
        auditLogs,
        notifications,
        markAllNotificationsRead,
        toasts,
        notify,
        dismissToast,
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
