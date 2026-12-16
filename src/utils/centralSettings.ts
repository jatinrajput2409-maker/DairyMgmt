import type {
  CentralRoleName,
  CentralRolePermissionMatrix,
  DairyProduct,
  FarmerLedgerEntry,
  FarmerPurchase,
  MilkCollection,
  MilkPurchase,
  MilkRateConfig,
  PosInvoice,
  PriceVersionRecord,
  UserRoleView,
} from '../types/erp';

export const DEFAULT_CENTRAL_ROLE_MATRICES: Record<CentralRoleName, CentralRolePermissionMatrix> = {
  'Super Admin': {
    canViewSettings: true,
    canManageSettings: true,
    canManageProductsAndPrices: true,
    canManageMilkRates: true,
    canManageSuppliers: true,
    canManageFarmers: true,
    canManageKhataAndPayments: true,
    canReverseTransactions: true,
    canManageBackups: true,
    canExportReports: true,
    readOnly: false,
  },
  Admin: {
    canViewSettings: true,
    canManageSettings: true,
    canManageProductsAndPrices: true,
    canManageMilkRates: true,
    canManageSuppliers: true,
    canManageFarmers: true,
    canManageKhataAndPayments: true,
    canReverseTransactions: true,
    canManageBackups: true,
    canExportReports: true,
    readOnly: false,
  },
  Manager: {
    canViewSettings: true,
    canManageSettings: true,
    canManageProductsAndPrices: true,
    canManageMilkRates: true,
    canManageSuppliers: true,
    canManageFarmers: true,
    canManageKhataAndPayments: true,
    canReverseTransactions: true,
    canManageBackups: true,
    canExportReports: true,
    readOnly: false,
  },
  Staff: {
    canViewSettings: true,
    canManageSettings: false,
    canManageProductsAndPrices: false,
    canManageMilkRates: false,
    canManageSuppliers: false,
    canManageFarmers: false,
    canManageKhataAndPayments: true,
    canReverseTransactions: false,
    canManageBackups: false,
    canExportReports: true,
    readOnly: false,
  },
  Viewer: {
    canViewSettings: true,
    canManageSettings: false,
    canManageProductsAndPrices: false,
    canManageMilkRates: false,
    canManageSuppliers: false,
    canManageFarmers: false,
    canManageKhataAndPayments: false,
    canReverseTransactions: false,
    canManageBackups: false,
    canExportReports: true,
    readOnly: true,
  },
};

export const mapRoleViewToCentralRole = (
  roleView: UserRoleView,
  viewerMode = false
): CentralRoleName => {
  if (viewerMode) return 'Viewer';
  if (roleView === 'superadmin') return 'Super Admin';
  if (roleView === 'admin') return 'Admin';
  if (roleView === 'manager') return 'Manager';
  return 'Staff';
};

/**
 * Resolves the applicable selling price of a product for a specific transaction date.
 * Scheduled future versions (effectiveDate > targetDate) are NOT applied early.
 * Previously saved transactions remain untouched because they store their own snapshot unitPrice.
 */
export const getEffectiveProductPrice = (
  product: DairyProduct,
  priceVersions: PriceVersionRecord[],
  targetDate: string
): {
  price: number;
  version: PriceVersionRecord | null;
  upcomingVersion: PriceVersionRecord | null;
} => {
  const productVersions = priceVersions
    .filter((v) => v.entityType === 'Product' && v.entityId === product.id)
    .sort((a, b) => {
      const dateCmp = b.effectiveDate.localeCompare(a.effectiveDate);
      if (dateCmp !== 0) return dateCmp;
      return b.createdAt.localeCompare(a.createdAt);
    });

  const activeForDate = productVersions.find((v) => v.effectiveDate <= targetDate) || null;
  const upcomingVersion =
    [...productVersions]
      .filter((v) => v.effectiveDate > targetDate)
      .sort((a, b) => a.effectiveDate.localeCompare(b.effectiveDate))[0] || null;

  return {
    price: activeForDate ? activeForDate.newPrice : product.sellingPrice,
    version: activeForDate,
    upcomingVersion,
  };
};

export const getEffectiveMilkRateConfig = (
  baseConfig: MilkRateConfig,
  priceVersions: PriceVersionRecord[],
  targetDate: string
): MilkRateConfig => {
  const rateVersions = priceVersions
    .filter((v) => v.entityType === 'MilkRate' && v.entityId === baseConfig.milkType)
    .sort((a, b) => {
      const dateCmp = b.effectiveDate.localeCompare(a.effectiveDate);
      if (dateCmp !== 0) return dateCmp;
      return b.createdAt.localeCompare(a.createdAt);
    });

  const activeForDate = rateVersions.find((v) => v.effectiveDate <= targetDate);
  if (!activeForDate) return baseConfig;
  return {
    ...baseConfig,
    ...(activeForDate.rateConfigPatch || {}),
    baseRate: activeForDate.newPrice,
    effectiveDate: activeForDate.effectiveDate,
    updatedBy: activeForDate.updatedBy,
  };
};

export const getPriceVersionStatus = (
  version: PriceVersionRecord,
  allVersions: PriceVersionRecord[],
  referenceDate: string
): 'Scheduled' | 'Active' | 'Superseded' => {
  if (version.effectiveDate > referenceDate) return 'Scheduled';

  const latestActive = allVersions
    .filter(
      (v) =>
        v.entityType === version.entityType &&
        v.entityId === version.entityId &&
        v.effectiveDate <= referenceDate
    )
    .sort((a, b) => {
      const dateCmp = b.effectiveDate.localeCompare(a.effectiveDate);
      if (dateCmp !== 0) return dateCmp;
      return b.createdAt.localeCompare(a.createdAt);
    })[0];

  return latestActive && latestActive.id === version.id ? 'Active' : 'Superseded';
};

export const hasFarmerHistoricalTransactions = (
  farmerId: string,
  collections: MilkCollection[],
  ledgerEntries: FarmerLedgerEntry[],
  purchases: FarmerPurchase[]
): boolean =>
  collections.some((c) => c.farmerId === farmerId) ||
  ledgerEntries.some((e) => e.farmerId === farmerId) ||
  purchases.some((p) => p.farmerId === farmerId);

export const hasProductHistoricalTransactions = (
  productId: string,
  purchases: FarmerPurchase[],
  posInvoices: PosInvoice[]
): boolean =>
  purchases.some((p) => p.productId === productId) ||
  posInvoices.some((inv) => inv.items.some((it) => it.productId === productId));

export const hasSupplierHistoricalTransactions = (
  supplierName: string,
  milkPurchases: MilkPurchase[]
): boolean =>
  milkPurchases.some(
    (mp) => mp.supplierName.trim().toLowerCase() === supplierName.trim().toLowerCase()
  );

export const getAffectedSectionsForMasterChange = (
  kind:
    | 'PRODUCT'
    | 'PRODUCT_PRICE'
    | 'CATEGORY'
    | 'UNIT'
    | 'FARMER'
    | 'MILK_RATE'
    | 'SUPPLIER'
    | 'PAYMENT_METHOD'
    | 'KHATA'
    | 'INVENTORY'
    | 'INVOICE_TAX'
    | 'PERMISSIONS'
): string[] => {
  switch (kind) {
    case 'PRODUCT':
    case 'PRODUCT_PRICE':
      return [
        'Farmer History → Add Farmer Purchase (future purchases)',
        'POS Billing product picker (future invoices)',
        'Products & Inventory catalog',
      ];
    case 'CATEGORY':
      return [
        'Product Management category dropdowns',
        'Products & Inventory filters',
        'POS Billing category tabs',
      ];
    case 'UNIT':
      return [
        'Product Management unit selectors',
        'Farmer Purchase unit options',
      ];
    case 'FARMER':
      return [
        'Manager Milk Collection farmer selector',
        'Manager Farmer History profile & directory',
        'Farmers List & Reports',
      ];
    case 'MILK_RATE':
      return [
        'Manager Milk Collection rate calculations (future entries)',
        'Milk Rate Engine & Rate Simulator',
      ];
    case 'SUPPLIER':
      return [
        'Bulk Milk Purchase supplier selector',
        'Accounting & Expenses supplier payouts',
      ];
    case 'PAYMENT_METHOD':
      return [
        'Farmer Payment modal methods',
        'Farmer Purchase payment options',
        'POS Billing & Accounting payment modes',
      ];
    case 'KHATA':
      return [
        'Farmer Khata Ledger validation & defaults',
        'Farmer Purchase & Payment modals',
      ];
    case 'INVENTORY':
      return [
        'Farmer Purchase stock enforcement & custom items',
        'POS Billing stock checks & low-stock alerts',
      ];
    case 'INVOICE_TAX':
      return [
        'POS Billing GST calculations & invoice prefixes',
        'Farmer Payment Receipts & print formatting',
      ];
    case 'PERMISSIONS':
      return [
        'Central Settings edit controls',
        'Farmer Ledger & Reversal authorization',
      ];
  }
};

export const parseAndValidateBackupPayload = (
  rawJson: string
): { ok: true; data: Record<string, unknown> } | { ok: false; error: string } => {
  try {
    const parsed = JSON.parse(rawJson) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'Backup file must be a valid JSON object.' };
    }
    const obj = parsed as Record<string, unknown>;
    const requiredArrays = ['farmers', 'products', 'collections', 'farmerLedgerEntries'];
    for (const key of requiredArrays) {
      if (!Array.isArray(obj[key])) {
        return { ok: false, error: `Invalid backup snapshot: missing "${key}" collection.` };
      }
    }
    return { ok: true, data: obj };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to parse backup JSON.',
    };
  }
};
