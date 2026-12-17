import React, { useMemo, useRef, useState } from 'react';
import {
  Archive,
  BookOpen,
  Calculator,
  CheckCircle2,
  CreditCard,
  Database,
  Download,
  Eye,
  FileText,
  History,
  Layers,
  Lock,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Ruler,
  Save,
  Search,
  Shield,
  ShieldCheck,
  Tag,
  Truck,
  Upload,
  Users,
} from 'lucide-react';
import { useDairy } from '../context/DairyContext';
import { Badge, Modal, formatINR } from '../components/ui/Common';
import type {
  CentralRoleName,
  CentralRolePermissionMatrix,
  DairyProduct,
  Farmer,
  MilkRateConfig,
  PaymentMethodScope,
  Supplier,
} from '../types/erp';
import { IN_45_DAYS, TODAY } from '../data/mockData';
import {
  getAffectedSectionsForMasterChange,
  getEffectiveProductPrice,
  getPriceVersionStatus,
} from '../utils/centralSettings';
import {
  SafeEditConfirmationModal,
  type SafeEditConfirmState,
} from '../components/manager/CentralSettingsModals';

type SettingsSectionId =
  | 'products_prices'
  | 'categories'
  | 'units'
  | 'farmers'
  | 'milk_rates'
  | 'suppliers'
  | 'payment_methods'
  | 'khata'
  | 'inventory'
  | 'invoice_tax'
  | 'permissions'
  | 'backup'
  | 'audit';

interface SectionDef {
  id: SettingsSectionId;
  label: string;
  keywords: string;
  icon: React.ReactNode;
}

const SECTIONS: SectionDef[] = [
  { id: 'products_prices', label: 'Products & Price Versions', keywords: 'product price version schedule khal feed rate history', icon: <Package className="h-4 w-4" /> },
  { id: 'categories', label: 'Product Categories', keywords: 'category dairy feed fodder supplements gst', icon: <Tag className="h-4 w-4" /> },
  { id: 'units', label: 'Unit Management', keywords: 'unit kg bag litre packet bottle cup', icon: <Ruler className="h-4 w-4" /> },
  { id: 'farmers', label: 'Farmer Management', keywords: 'farmer profile custom rate bank archive deactivate', icon: <Users className="h-4 w-4" /> },
  { id: 'milk_rates', label: 'Cow & Buffalo Milk Rates', keywords: 'milk rate cow buffalo fat snf formula effective date', icon: <Calculator className="h-4 w-4" /> },
  { id: 'suppliers', label: 'Supplier Management', keywords: 'supplier chilling center co-op vendor gst', icon: <Truck className="h-4 w-4" /> },
  { id: 'payment_methods', label: 'Payment Methods', keywords: 'payment cash upi bank transfer credit khata deduct', icon: <CreditCard className="h-4 w-4" /> },
  { id: 'khata', label: 'Khata & Ledger Settings', keywords: 'khata ledger advance reference settlement cycle backdated', icon: <BookOpen className="h-4 w-4" /> },
  { id: 'inventory', label: 'Inventory Settings', keywords: 'inventory stock block low stock alert custom product', icon: <Layers className="h-4 w-4" /> },
  { id: 'invoice_tax', label: 'Invoice, GST & Tax', keywords: 'invoice prefix receipt thermal a4 gst tax gstin', icon: <FileText className="h-4 w-4" /> },
  { id: 'permissions', label: 'User Roles & Permissions', keywords: 'role permission super admin staff viewer readonly', icon: <Shield className="h-4 w-4" /> },
  { id: 'backup', label: 'Backup & Restore', keywords: 'backup restore recovery schedule json export', icon: <Database className="h-4 w-4" /> },
  { id: 'audit', label: 'History & Audit Logs', keywords: 'audit log history change trail', icon: <History className="h-4 w-4" /> },
];

// Card boxes removed in Settings & Control: sections render directly without card wrapper.
const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
}> = ({ children, className = '', title, subtitle, action }) => (
  <section className={`space-y-3 ${className}`}>
    {(title || action) && (
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">
        <div>
          {title && <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>}
          {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
        </div>
        {action && <div>{action}</div>}
      </div>
    )}
    <div>{children}</div>
  </section>
);

// Stat cards removed: summary shown as plain text items.
const StatCard: React.FC<{
  label: string;
  value: string | number;
  subtext?: string;
  icon?: React.ReactNode;
  accent?: string;
  trend?: string;
  trendPositive?: boolean;
  onClick?: () => void;
}> = ({ label, value, subtext, icon }) => (
  <div className="flex items-start gap-2.5 py-1">
    <div className="mt-0.5 text-green-700 dark:text-emerald-400">{icon}</div>
    <div>
      <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{label}</p>
      <p className="text-base font-bold text-slate-900 dark:text-white">{value}</p>
      {subtext && <p className="text-[11px] text-slate-400 dark:text-slate-500">{subtext}</p>}
    </div>
  </div>
);

export const ManagerCentralSettingsPage: React.FC = () => {
  const {
    products,
    addProduct,
    updateProduct,
    deleteProduct,
    productCategories,
    addProductCategory,
    updateProductCategory,
    masterUnits,
    addMasterUnit,
    updateMasterUnit,
    farmers,
    updateFarmer,
    deleteFarmer,
    rateConfigs,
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
    auditLogs,
    branches,
    selectedBranchId,
    notify,
  } = useDairy();

  const [activeSection, setActiveSection] = useState<SettingsSectionId>('products_prices');
  const [settingsSearch, setSettingsSearch] = useState('');
  const [confirmState, setConfirmState] = useState<SafeEditConfirmState | null>(null);
  const restoreFileRef = useRef<HTMLInputElement | null>(null);

  const isReadOnly = effectiveCentralPermissions.readOnly;

  const filteredSections = useMemo(() => {
    const q = settingsSearch.trim().toLowerCase();
    if (!q) return SECTIONS;
    return SECTIONS.filter(
      (s) => s.label.toLowerCase().includes(q) || s.keywords.toLowerCase().includes(q)
    );
  }, [settingsSearch]);

  // --- 1. Product & Price Versioning State ---
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<DairyProduct | null>(null);
  const [prodForm, setProdForm] = useState({
    sku: '',
    barcode: '',
    name: '',
    category: 'Cattle Feed',
    unit: 'Bag',
    packSize: '50 kg Bag',
    purchasePrice: 1200,
    sellingPrice: 1400,
    gstRate: 0,
    stockQty: 40,
    minStockAlert: centralSettings.inventory.defaultMinStockAlert,
    batchNo: 'B-NEW-01',
    expiryDate: IN_45_DAYS,
  });

  const [priceModalProduct, setPriceModalProduct] = useState<DairyProduct | null>(null);
  const [priceForm, setPriceForm] = useState({
    newPrice: '',
    effectiveDate: TODAY,
    reason: '',
  });

  const openAddProduct = () => {
    setEditingProduct(null);
    setProdForm({
      sku: `PRD-${Math.floor(100 + Math.random() * 899)}`,
      barcode: `8901425${Math.floor(10000 + Math.random() * 89999)}`,
      name: '',
      category: productCategories.find((c) => c.active)?.name || 'Cattle Feed',
      unit: masterUnits.find((u) => u.active)?.name || 'Bag',
      packSize: '50 kg',
      purchasePrice: 1200,
      sellingPrice: 1400,
      gstRate: centralSettings.tax.defaultFeedGstPct,
      stockQty: 40,
      minStockAlert: centralSettings.inventory.defaultMinStockAlert,
      batchNo: 'B-2612',
      expiryDate: IN_45_DAYS,
    });
    setProductModalOpen(true);
  };

  const openEditProduct = (p: DairyProduct) => {
    setEditingProduct(p);
    setProdForm({
      sku: p.sku,
      barcode: p.barcode,
      name: p.name,
      category: p.category,
      unit: p.unit,
      packSize: p.packSize,
      purchasePrice: p.purchasePrice,
      sellingPrice: p.sellingPrice,
      gstRate: p.gstRate,
      stockQty: p.stockQty,
      minStockAlert: p.minStockAlert,
      batchNo: p.batchNo,
      expiryDate: p.expiryDate,
    });
    setProductModalOpen(true);
  };

  const handleSaveProductForm = (e: React.FormEvent) => {
    e.preventDefault();
    const branchId = selectedBranchId === 'ALL' ? branches[0]?.id || 'br-1' : selectedBranchId;
    if (!editingProduct) {
      addProduct({
        ...prodForm,
        status: prodForm.stockQty <= prodForm.minStockAlert ? 'Low Stock' : 'Active',
        branchId,
        colorTag: 'emerald',
      });
      setProductModalOpen(false);
      return;
    }

    const changes: Array<{ label: string; previous: string; next: string }> = [];
    if (editingProduct.name !== prodForm.name) {
      changes.push({ label: 'Product Name', previous: editingProduct.name, next: prodForm.name });
    }
    if (editingProduct.category !== prodForm.category) {
      changes.push({ label: 'Category', previous: editingProduct.category, next: prodForm.category });
    }
    if (editingProduct.unit !== prodForm.unit) {
      changes.push({ label: 'Unit', previous: editingProduct.unit, next: prodForm.unit });
    }
    if (editingProduct.sellingPrice !== prodForm.sellingPrice) {
      changes.push({
        label: 'Selling Price',
        previous: formatINR(editingProduct.sellingPrice),
        next: formatINR(prodForm.sellingPrice),
      });
    }
    if (editingProduct.gstRate !== prodForm.gstRate) {
      changes.push({
        label: 'GST %',
        previous: `${editingProduct.gstRate}%`,
        next: `${prodForm.gstRate}%`,
      });
    }

    setConfirmState({
      title: `Confirm Product Update — ${editingProduct.sku}`,
      subtitle: 'Synchronize master product data across ERP forms',
      changes: changes.length > 0 ? changes : [{ label: 'Metadata', previous: 'Current', next: 'Updated' }],
      affectedSections: getAffectedSectionsForMasterChange('PRODUCT'),
      onConfirm: () => {
        if (editingProduct.sellingPrice !== prodForm.sellingPrice) {
          scheduleProductPriceVersion({
            productId: editingProduct.id,
            newPrice: prodForm.sellingPrice,
            effectiveDate: TODAY,
            reason: 'Updated via Central Product Management',
          });
        }
        updateProduct(editingProduct.id, prodForm);
        setProductModalOpen(false);
      },
    });
  };

  const openPriceVersionModal = (p: DairyProduct) => {
    setPriceModalProduct(p);
    setPriceForm({
      newPrice: String(p.sellingPrice),
      effectiveDate: TODAY,
      reason: '',
    });
  };

  const handleSavePriceVersion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!priceModalProduct) return;
    const nextPrice = parseFloat(priceForm.newPrice);
    if (Number.isNaN(nextPrice) || nextPrice <= 0 || !priceForm.reason.trim()) return;

    setConfirmState({
      title: `Confirm Price Version — ${priceModalProduct.name}`,
      subtitle:
        priceForm.effectiveDate > TODAY
          ? `Scheduled for future date ${priceForm.effectiveDate}`
          : `Immediate update effective ${priceForm.effectiveDate}`,
      changes: [
        {
          label: 'Selling Price',
          previous: formatINR(priceModalProduct.sellingPrice),
          next: formatINR(nextPrice),
        },
        { label: 'Effective Date', previous: TODAY, next: priceForm.effectiveDate },
        { label: 'Update Reason', previous: '—', next: priceForm.reason.trim() },
      ],
      affectedSections: getAffectedSectionsForMasterChange('PRODUCT_PRICE'),
      onConfirm: () => {
        scheduleProductPriceVersion({
          productId: priceModalProduct.id,
          newPrice: nextPrice,
          effectiveDate: priceForm.effectiveDate,
          reason: priceForm.reason,
        });
        setPriceModalProduct(null);
      },
    });
  };

  // --- 2. Categories State ---
  const [catForm, setCatForm] = useState({
    name: '',
    code: '',
    scope: 'Feed & Fodder' as 'Dairy' | 'Feed & Fodder' | 'Both',
    defaultGstPct: 0,
    description: '',
  });

  // --- 3. Units State ---
  const [unitForm, setUnitForm] = useState({
    name: '',
    shortCode: '',
    description: '',
  });

  // --- 4. Farmer Safe Edit State ---
  const [editingFarmer, setEditingFarmer] = useState<Farmer | null>(null);
  const [farmerDraft, setFarmerDraft] = useState({
    name: '',
    mobile: '',
    village: '',
    category: 'Medium' as Farmer['category'],
    customRatePerLitre: '',
    bankAccount: '',
    ifsc: '',
    active: true,
  });

  const openEditFarmer = (f: Farmer) => {
    setEditingFarmer(f);
    setFarmerDraft({
      name: f.name,
      mobile: f.mobile,
      village: f.village,
      category: f.category,
      customRatePerLitre: f.customRatePerLitre ? String(f.customRatePerLitre) : '',
      bankAccount: f.bankAccount,
      ifsc: f.ifsc,
      active: f.active,
    });
  };

  const handleSaveFarmerEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFarmer) return;
    setConfirmState({
      title: `Confirm Farmer Master Update — ${editingFarmer.code}`,
      changes: [
        { label: 'Name', previous: editingFarmer.name, next: farmerDraft.name },
        { label: 'Mobile / Village', previous: `${editingFarmer.mobile} (${editingFarmer.village})`, next: `${farmerDraft.mobile} (${farmerDraft.village})` },
        {
          label: 'Custom Rate',
          previous: editingFarmer.customRatePerLitre ? formatINR(editingFarmer.customRatePerLitre) : 'Sheet/Formula',
          next: farmerDraft.customRatePerLitre ? formatINR(Number(farmerDraft.customRatePerLitre)) : 'Sheet/Formula',
        },
      ],
      affectedSections: getAffectedSectionsForMasterChange('FARMER'),
      onConfirm: () => {
        updateFarmer(editingFarmer.id, {
          name: farmerDraft.name,
          mobile: farmerDraft.mobile,
          village: farmerDraft.village,
          category: farmerDraft.category,
          customRatePerLitre: farmerDraft.customRatePerLitre
            ? Number(farmerDraft.customRatePerLitre)
            : undefined,
          bankAccount: farmerDraft.bankAccount,
          ifsc: farmerDraft.ifsc.toUpperCase(),
          active: farmerDraft.active,
        });
        setEditingFarmer(null);
      },
    });
  };

  // --- 5. Cow & Buffalo Milk Rate State ---
  const [rateMilkType, setRateMilkType] = useState<'Cow' | 'Buffalo'>('Buffalo');
  const activeMilkCfg =
    rateConfigs.find((r) => r.milkType === rateMilkType) || rateConfigs[0];
  const [rateDraft, setRateDraft] = useState<MilkRateConfig>(() => activeMilkCfg);
  const [rateEffectiveDate, setRateEffectiveDate] = useState(TODAY);
  const [rateReason, setRateReason] = useState('');

  const switchRateType = (mt: 'Cow' | 'Buffalo') => {
    setRateMilkType(mt);
    const nextCfg = rateConfigs.find((r) => r.milkType === mt) || rateConfigs[0];
    setRateDraft(nextCfg);
    setRateEffectiveDate(TODAY);
    setRateReason('');
  };

  const handleSaveMilkRate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rateReason.trim()) {
      notify('Reason Required', 'Please provide an update reason for rate version history.', 'warning');
      return;
    }
    setConfirmState({
      title: `Confirm ${rateMilkType} Milk Rate Update`,
      subtitle:
        rateEffectiveDate > TODAY
          ? `Scheduled effective ${rateEffectiveDate}`
          : `Effective immediately (${rateEffectiveDate})`,
      changes: [
        {
          label: 'Base Rate (₹/L)',
          previous: formatINR(activeMilkCfg.baseRate),
          next: formatINR(rateDraft.baseRate),
        },
        {
          label: 'FAT / SNF Multipliers',
          previous: `${activeMilkCfg.fatMultiplier} / ${activeMilkCfg.snfMultiplier}`,
          next: `${rateDraft.fatMultiplier} / ${rateDraft.snfMultiplier}`,
        },
        { label: 'Effective Date', previous: activeMilkCfg.effectiveDate, next: rateEffectiveDate },
      ],
      affectedSections: getAffectedSectionsForMasterChange('MILK_RATE'),
      onConfirm: () => {
        scheduleMilkRateVersion({
          milkType: rateMilkType,
          newBaseRate: rateDraft.baseRate,
          effectiveDate: rateEffectiveDate,
          reason: rateReason,
          configPatch: {
            formulaType: rateDraft.formulaType,
            fatMultiplier: rateDraft.fatMultiplier,
            snfMultiplier: rateDraft.snfMultiplier,
            fatWeightPct: rateDraft.fatWeightPct,
            snfWeightPct: rateDraft.snfWeightPct,
            minFat: rateDraft.minFat,
            minSnf: rateDraft.minSnf,
            minLr: rateDraft.minLr,
            qtyBonusThresholdL: rateDraft.qtyBonusThresholdL,
            qtyBonusPerL: rateDraft.qtyBonusPerL,
          },
        });
        setRateReason('');
      },
    });
  };

  // --- 6. Supplier State ---
  const [supplierModalOpen, setSupplierModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [supForm, setSupForm] = useState({
    name: '',
    supplierType: 'Chilling Center' as Supplier['supplierType'],
    contactPerson: '',
    mobile: '',
    address: '',
    gstNumber: '',
    bankAccount: '',
    ifsc: '',
    paymentTermsDays: 15,
  });

  const openAddSupplier = () => {
    setEditingSupplier(null);
    setSupForm({
      name: '',
      supplierType: 'Chilling Center',
      contactPerson: '',
      mobile: '',
      address: '',
      gstNumber: '',
      bankAccount: '',
      ifsc: '',
      paymentTermsDays: 15,
    });
    setSupplierModalOpen(true);
  };

  const openEditSupplier = (s: Supplier) => {
    setEditingSupplier(s);
    setSupForm({
      name: s.name,
      supplierType: s.supplierType,
      contactPerson: s.contactPerson,
      mobile: s.mobile,
      address: s.address,
      gstNumber: s.gstNumber || '',
      bankAccount: s.bankAccount || '',
      ifsc: s.ifsc || '',
      paymentTermsDays: s.paymentTermsDays,
    });
    setSupplierModalOpen(true);
  };

  const handleSaveSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSupplier) {
      addSupplier({ ...supForm, active: true });
      setSupplierModalOpen(false);
      return;
    }
    setConfirmState({
      title: `Confirm Supplier Update — ${editingSupplier.code}`,
      changes: [
        { label: 'Supplier Name', previous: editingSupplier.name, next: supForm.name },
        { label: 'Contact / Mobile', previous: `${editingSupplier.contactPerson} (${editingSupplier.mobile})`, next: `${supForm.contactPerson} (${supForm.mobile})` },
      ],
      affectedSections: getAffectedSectionsForMasterChange('SUPPLIER'),
      onConfirm: () => {
        updateSupplier(editingSupplier.id, supForm);
        setSupplierModalOpen(false);
      },
    });
  };

  // --- 7. Payment Methods State ---
  const [pmForm, setPmForm] = useState({
    name: '',
    code: '',
    requiresReference: true,
    deductsFromMilkBalance: false,
    applicableTo: ['Farmer Payment', 'POS Billing'] as PaymentMethodScope[],
  });

  // --- 8-10. System Settings Drafts ---
  const [khataDraft, setKhataDraft] = useState(() => centralSettings.khata);
  const [inventoryDraft, setInventoryDraft] = useState(() => centralSettings.inventory);
  const [invoiceDraft, setInvoiceDraft] = useState(() => centralSettings.invoice);
  const [taxDraft, setTaxDraft] = useState(() => centralSettings.tax);

  // --- 12. Backup State ---
  const [backupNote, setBackupNote] = useState('');
  const [auditSearch, setAuditSearch] = useState('');

  const downloadBackupJsonFile = (payloadJson: string, backupNo: string) => {
    const blob = new Blob([payloadJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smart-dairy-erp-${backupNo.toLowerCase()}-${TODAY}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUploadBackupFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      setConfirmState({
        title: `Confirm Database Restore from "${file.name}"`,
        subtitle: 'Restoring from uploaded JSON snapshot',
        changes: [{ label: 'Source File', previous: 'Current Live State', next: file.name }],
        affectedSections: ['All Farmers, Khata Ledgers, Purchases, Payments, Products, Milk Rates & Settings'],
        confirmLabel: 'Restore Database Now',
        isRestoreWarning: true,
        onConfirm: () => {
          restoreFromBackupSnapshot(content);
        },
      });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const filteredAudits = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    if (!q) return auditLogs;
    return auditLogs.filter((a) =>
      `${a.module} ${a.action} ${a.details} ${a.actor} ${a.timestamp}`.toLowerCase().includes(q)
    );
  }, [auditLogs, auditSearch]);

  const upcomingPriceCount = useMemo(
    () => priceVersions.filter((v) => v.effectiveDate > TODAY).length,
    [priceVersions]
  );

  return (
    <div className="space-y-5">
      {/* Top Status & KPI Summary */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Active Products / Categories"
          value={`${products.filter((p) => p.status !== 'Inactive').length} / ${productCategories.filter((c) => c.active).length}`}
          subtext={`${upcomingPriceCount} scheduled price change(s)`}
          icon={<Package className="h-5 w-5" />}
        />
        <StatCard
          label="Suppliers & Farmers"
          value={`${suppliers.filter((s) => s.active).length} / ${farmers.filter((f) => f.active).length}`}
          subtext="Protected historical records"
          accent="emerald"
          icon={<Truck className="h-5 w-5" />}
        />
        <StatCard
          label="Active Role & Access"
          value={activeCentralRole}
          subtext={isReadOnly ? 'Read-Only Viewer Mode' : 'Full Authorized Control'}
          accent={isReadOnly ? 'amber' : 'sky'}
          icon={<ShieldCheck className="h-5 w-5" />}
        />
        <StatCard
          label="Backups & Audit Trail"
          value={`${backupHistory.length} / ${auditLogs.length}`}
          subtext={`Auto Backup: ${centralSettings.backup.autoBackupEnabled ? 'ON' : 'OFF'}`}
          accent="green"
          icon={<Database className="h-5 w-5" />}
        />
      </div>

      {isReadOnly && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
          <span className="inline-flex items-center gap-2">
            <Eye className="h-4 w-4" />
            Viewer Read-Only Mode is active — all edits, price updates, and restores are locked.
          </span>
          <button
            type="button"
            onClick={() => setViewerReadOnlyMode(false)}
            className="rounded-lg bg-amber-700 px-3 py-1 text-white hover:bg-amber-800"
          >
            Exit Viewer Mode
          </button>
        </div>
      )}

      {/* Control Center: Search + All Tabs In One Row */}
      <Card title="Control Center">
        <div className="space-y-3">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={settingsSearch}
              onChange={(e) => setSettingsSearch(e.target.value)}
              placeholder="Search settings..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs font-medium outline-none focus:border-green-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div className="flex flex-nowrap gap-1.5 overflow-x-auto pb-1.5 [scrollbar-width:thin]">
            {filteredSections.map((sec) => {
              const active = activeSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveSection(sec.id)}
                  className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition ${
                    active
                      ? 'bg-green-700 text-white shadow-xs dark:bg-emerald-700'
                      : 'bg-slate-50 text-slate-600 hover:bg-green-50 hover:text-green-800 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {sec.icon}
                  <span>{sec.label}</span>
                </button>
              );
            })}
            {filteredSections.length === 0 && (
              <p className="py-2 text-xs text-slate-400">No matching settings found.</p>
            )}
          </div>
        </div>
      </Card>

      {/* Active Settings Content */}
      <div className="space-y-5">
          {/* 1. PRODUCTS & PRICE VERSION MANAGEMENT */}
          {activeSection === 'products_prices' && (
            <div className="space-y-5">
              <Card
                title="Product Management & Effective Pricing"
                subtitle="Changes synchronize across Farmer Purchases, POS Billing & Stock. Old transactions stay historically locked."
                action={
                  <button
                    type="button"
                    disabled={isReadOnly || !effectiveCentralPermissions.canManageProductsAndPrices}
                    onClick={openAddProduct}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-green-800 disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Product
                  </button>
                }
              >
                <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-green-700 text-white dark:bg-emerald-800">
                      <tr>
                        <th className="px-3 py-2.5">SKU / Product</th>
                        <th className="px-3 py-2.5">Category / Unit</th>
                        <th className="px-3 py-2.5 text-right">Stock</th>
                        <th className="px-3 py-2.5 text-right">Effective Price</th>
                        <th className="px-3 py-2.5">Status</th>
                        <th className="px-3 py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
                      {products.map((p) => {
                        const eff = getEffectiveProductPrice(p, priceVersions, TODAY);
                        return (
                          <tr key={p.id} className="hover:bg-green-50/40 dark:hover:bg-slate-800/50">
                            <td className="px-3 py-2.5">
                              <p className="font-bold text-slate-900 dark:text-white">{p.name}</p>
                              <p className="font-mono text-[11px] text-slate-400">
                                {p.sku} • GST {p.gstRate}%
                              </p>
                            </td>
                            <td className="px-3 py-2.5">
                              <Badge variant="blue">{p.category}</Badge>
                              <span className="ml-1.5 text-slate-500">{p.unit}</span>
                            </td>
                            <td className="px-3 py-2.5 text-right font-semibold">
                              {p.stockQty} {p.unit}
                            </td>
                            <td className="px-3 py-2.5 text-right">
                              <p className="font-extrabold text-emerald-700 dark:text-emerald-400">
                                {formatINR(eff.price)}
                              </p>
                              {eff.upcomingVersion && (
                                <p className="text-[10px] font-semibold text-amber-600">
                                  Next: {formatINR(eff.upcomingVersion.newPrice)} on{' '}
                                  {eff.upcomingVersion.effectiveDate}
                                </p>
                              )}
                            </td>
                            <td className="px-3 py-2.5">
                              <Badge
                                variant={
                                  p.status === 'Inactive'
                                    ? 'slate'
                                    : p.status === 'Low Stock'
                                      ? 'amber'
                                      : 'green'
                                }
                              >
                                {p.status}
                              </Badge>
                            </td>
                            <td className="px-3 py-2.5 text-right">
                              <div className="flex justify-end gap-1">
                                <button
                                  type="button"
                                  disabled={isReadOnly || !effectiveCentralPermissions.canManageProductsAndPrices}
                                  onClick={() => openPriceVersionModal(p)}
                                  className="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-40 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                                >
                                  Update / Schedule Price
                                </button>
                                <button
                                  type="button"
                                  disabled={isReadOnly || !effectiveCentralPermissions.canManageProductsAndPrices}
                                  onClick={() => openEditProduct(p)}
                                  title="Edit Product"
                                  className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={isReadOnly || !effectiveCentralPermissions.canManageProductsAndPrices}
                                  onClick={() =>
                                    setConfirmState({
                                      title: `Archive / Remove Product — ${p.name}`,
                                      changes: [{ label: 'Status', previous: p.status, next: 'Inactive / Archived' }],
                                      affectedSections: getAffectedSectionsForMasterChange('PRODUCT'),
                                      confirmLabel: 'Proceed Safely',
                                      onConfirm: () => deleteProduct(p.id),
                                    })
                                  }
                                  title="Archive / Remove"
                                  className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-40 dark:border-rose-900"
                                >
                                  <Archive className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>

              {/* Price Version History Table */}
              <Card
                title="Price Change & Schedule History"
                subtitle="Complete version log with previous price, new price, effective date & reason"
              >
                <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      <tr>
                        <th className="px-3 py-2">Item / Rate</th>
                        <th className="px-3 py-2 text-right">Previous</th>
                        <th className="px-3 py-2 text-right">New Price</th>
                        <th className="px-3 py-2">Effective Date</th>
                        <th className="px-3 py-2">Status</th>
                        <th className="px-3 py-2">Updated By & Reason</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {priceVersions.map((v) => {
                        const status = getPriceVersionStatus(v, priceVersions, TODAY);
                        return (
                          <tr key={v.id}>
                            <td className="px-3 py-2">
                              <p className="font-semibold">{v.entityName}</p>
                              <span className="text-[10px] text-slate-400">{v.entityType}</span>
                            </td>
                            <td className="px-3 py-2 text-right text-slate-400 line-through">
                              {formatINR(v.previousPrice)}
                            </td>
                            <td className="px-3 py-2 text-right font-extrabold text-emerald-700 dark:text-emerald-400">
                              {formatINR(v.newPrice)}
                            </td>
                            <td className="px-3 py-2 font-mono">{v.effectiveDate}</td>
                            <td className="px-3 py-2">
                              <Badge
                                variant={
                                  status === 'Active'
                                    ? 'green'
                                    : status === 'Scheduled'
                                      ? 'amber'
                                      : 'slate'
                                }
                              >
                                {status}
                              </Badge>
                            </td>
                            <td className="px-3 py-2">
                              <p className="font-medium">{v.reason}</p>
                              <p className="text-[11px] text-slate-400">
                                {v.updatedBy} • {v.createdAt}
                              </p>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
          )}

          {/* 2. PRODUCT CATEGORIES */}
          {activeSection === 'categories' && (
            <Card
              title="Product Categories"
              subtitle="Adding or updating categories synchronizes immediately across Product, Inventory, POS & Purchase forms"
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!catForm.name.trim()) return;
                  setConfirmState({
                    title: `Add New Category "${catForm.name}"`,
                    changes: [{ label: 'Category', previous: 'New', next: `${catForm.name} (GST ${catForm.defaultGstPct}%)` }],
                    affectedSections: getAffectedSectionsForMasterChange('CATEGORY'),
                    onConfirm: () => {
                      addProductCategory({
                        name: catForm.name.trim(),
                        code: (catForm.code || catForm.name.slice(0, 3)).toUpperCase(),
                        scope: catForm.scope,
                        defaultGstPct: catForm.defaultGstPct,
                        description: catForm.description.trim(),
                        active: true,
                      });
                      setCatForm({ name: '', code: '', scope: 'Feed & Fodder', defaultGstPct: 0, description: '' });
                    },
                  });
                }}
                className="mb-4 grid gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 sm:grid-cols-5 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <input
                  required
                  disabled={isReadOnly}
                  placeholder="Category Name *"
                  value={catForm.name}
                  onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
                <input
                  disabled={isReadOnly}
                  placeholder="Code (e.g. SIL)"
                  value={catForm.code}
                  onChange={(e) => setCatForm({ ...catForm, code: e.target.value })}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs uppercase dark:border-slate-700 dark:bg-slate-900"
                />
                <select
                  disabled={isReadOnly}
                  value={catForm.scope}
                  onChange={(e) =>
                    setCatForm({ ...catForm, scope: e.target.value as typeof catForm.scope })
                  }
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="Dairy">Dairy</option>
                  <option value="Feed & Fodder">Feed & Fodder</option>
                  <option value="Both">Both</option>
                </select>
                <input
                  type="number"
                  min="0"
                  max="28"
                  disabled={isReadOnly}
                  placeholder="Default GST %"
                  value={catForm.defaultGstPct}
                  onChange={(e) => setCatForm({ ...catForm, defaultGstPct: Number(e.target.value) })}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
                <button
                  type="submit"
                  disabled={isReadOnly}
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-green-700 px-3 py-2 text-xs font-bold text-white hover:bg-green-800 disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Category
                </button>
              </form>

              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {productCategories.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 p-3 text-xs dark:border-slate-800"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-900 dark:text-white">{c.name}</span>
                        <Badge variant="slate">{c.code}</Badge>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {c.scope} • GST {c.defaultGstPct}%
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isReadOnly}
                      onClick={() => updateProductCategory(c.id, { active: !c.active })}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                        c.active
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                      }`}
                    >
                      {c.active ? 'Active' : 'Inactive'}
                    </button>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* 3. UNIT MANAGEMENT */}
          {activeSection === 'units' && (
            <Card
              title="Unit Management (Kg, Bag, Litre, Packet, etc.)"
              subtitle="Central unit definitions used in Product Catalog and Farmer Purchase forms"
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!unitForm.name.trim()) return;
                  addMasterUnit({
                    name: unitForm.name.trim(),
                    shortCode: (unitForm.shortCode || unitForm.name.slice(0, 3)).toUpperCase(),
                    description: unitForm.description.trim(),
                    active: true,
                  });
                  setUnitForm({ name: '', shortCode: '', description: '' });
                }}
                className="mb-4 grid gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <input
                  required
                  disabled={isReadOnly}
                  placeholder="Unit Name (e.g. Quintal) *"
                  value={unitForm.name}
                  onChange={(e) => setUnitForm({ ...unitForm, name: e.target.value })}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
                <input
                  disabled={isReadOnly}
                  placeholder="Short Code (QTL)"
                  value={unitForm.shortCode}
                  onChange={(e) => setUnitForm({ ...unitForm, shortCode: e.target.value })}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs uppercase dark:border-slate-700 dark:bg-slate-900"
                />
                <input
                  disabled={isReadOnly}
                  placeholder="Description"
                  value={unitForm.description}
                  onChange={(e) => setUnitForm({ ...unitForm, description: e.target.value })}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
                <button
                  type="submit"
                  disabled={isReadOnly}
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-green-700 px-3 py-2 text-xs font-bold text-white hover:bg-green-800 disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Unit
                </button>
              </form>

              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {masterUnits.map((u) => (
                  <div
                    key={u.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200/80 p-3 text-xs dark:border-slate-800"
                  >
                    <div>
                      <p className="font-bold">
                        {u.name} <span className="font-mono text-slate-400">({u.shortCode})</span>
                      </p>
                      <p className="text-[11px] text-slate-500">{u.description || 'Standard unit'}</p>
                    </div>
                    <button
                      type="button"
                      disabled={isReadOnly}
                      onClick={() => updateMasterUnit(u.id, { active: !u.active })}
                      className={`rounded-lg px-2 py-1 text-[11px] font-bold ${
                        u.active
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                      }`}
                    >
                      {u.active ? 'Active' : 'Off'}
                    </button>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* 4. FARMER MANAGEMENT (SAFE ARCHIVE / EDIT) */}
          {activeSection === 'farmers' && (
            <Card
              title="Central Farmer Master Control"
              subtitle="Edit profiles or safely archive farmers without ever deleting historical milk & khata records"
            >
              <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-green-700 text-white dark:bg-emerald-800">
                    <tr>
                      <th className="px-3 py-2.5">Code / Name</th>
                      <th className="px-3 py-2.5">Village / Mobile</th>
                      <th className="px-3 py-2.5 text-right">Custom Rate</th>
                      <th className="px-3 py-2.5 text-right">Pending Khata</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
                    {farmers.map((f) => (
                      <tr key={f.id}>
                        <td className="px-3 py-2.5">
                          <span className="font-mono font-bold text-green-700 dark:text-emerald-400">
                            {f.code}
                          </span>
                          <p className="font-semibold text-slate-900 dark:text-white">{f.name}</p>
                        </td>
                        <td className="px-3 py-2.5">
                          <p>{f.village}</p>
                          <p className="text-slate-400">{f.mobile}</p>
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold">
                          {f.customRatePerLitre ? `${formatINR(f.customRatePerLitre)}/L` : 'Rate Sheet'}
                        </td>
                        <td className="px-3 py-2.5 text-right font-bold text-amber-700 dark:text-amber-400">
                          {formatINR(f.pendingBalance)}
                        </td>
                        <td className="px-3 py-2.5">
                          <Badge variant={f.active ? 'green' : 'slate'}>
                            {f.active ? 'Active' : 'Archived'}
                          </Badge>
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <div className="flex justify-end gap-1">
                            <button
                              type="button"
                              disabled={isReadOnly || !effectiveCentralPermissions.canManageFarmers}
                              onClick={() => openEditFarmer(f)}
                              className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={isReadOnly || !effectiveCentralPermissions.canManageFarmers}
                              onClick={() =>
                                setConfirmState({
                                  title: `${f.active ? 'Archive' : 'Activate'} Farmer — ${f.name}`,
                                  changes: [
                                    {
                                      label: 'Farmer Status',
                                      previous: f.active ? 'Active' : 'Archived',
                                      next: f.active ? 'Archived (Safe)' : 'Active',
                                    },
                                  ],
                                  affectedSections: getAffectedSectionsForMasterChange('FARMER'),
                                  onConfirm: () => {
                                    if (f.active) deleteFarmer(f.id);
                                    else updateFarmer(f.id, { active: true });
                                  },
                                })
                              }
                              className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-40 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300"
                            >
                              {f.active ? 'Archive' : 'Restore'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {/* 5. COW & BUFFALO MILK RATE MANAGEMENT */}
          {activeSection === 'milk_rates' && (
            <Card
              title="Cow & Buffalo Milk Rate Management (With Effective Date)"
              subtitle="Updates apply to future milk collection calculations; past slips keep their saved rate & FAT/SNF snapshot"
              action={
                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
                  {(['Cow', 'Buffalo'] as const).map((mt) => (
                    <button
                      key={mt}
                      type="button"
                      onClick={() => switchRateType(mt)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                        rateMilkType === mt
                          ? 'bg-green-700 text-white'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {mt} Milk
                    </button>
                  ))}
                </div>
              }
            >
              <form onSubmit={handleSaveMilkRate} className="grid gap-3.5 sm:grid-cols-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Formula Mode
                  </label>
                  <select
                    disabled={isReadOnly}
                    value={rateDraft.formulaType}
                    onChange={(e) =>
                      setRateDraft({
                        ...rateDraft,
                        formulaType: e.target.value as MilkRateConfig['formulaType'],
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="FAT_SNF_MIX">FAT + SNF Weighted</option>
                    <option value="FAT_ONLY">FAT Only</option>
                    <option value="FLAT_PLUS_BONUS">Flat Base + Bonus</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Base Rate (₹/L) *
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    required
                    disabled={isReadOnly}
                    value={rateDraft.baseRate}
                    onChange={(e) => setRateDraft({ ...rateDraft, baseRate: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border-2 border-green-600 bg-white px-3 py-1.5 text-sm font-bold dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Effective Date *
                  </label>
                  <input
                    type="date"
                    required
                    disabled={isReadOnly}
                    value={rateEffectiveDate}
                    onChange={(e) => setRateEffectiveDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    FAT Multiplier
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    disabled={isReadOnly}
                    value={rateDraft.fatMultiplier}
                    onChange={(e) =>
                      setRateDraft({ ...rateDraft, fatMultiplier: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    SNF Multiplier
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    disabled={isReadOnly}
                    value={rateDraft.snfMultiplier}
                    onChange={(e) =>
                      setRateDraft({ ...rateDraft, snfMultiplier: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Min FAT % / Min LR
                  </label>
                  <div className="mt-1 grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      step="0.1"
                      disabled={isReadOnly}
                      value={rateDraft.minFat}
                      onChange={(e) => setRateDraft({ ...rateDraft, minFat: Number(e.target.value) })}
                      className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                    <input
                      type="number"
                      disabled={isReadOnly}
                      value={rateDraft.minLr}
                      onChange={(e) => setRateDraft({ ...rateDraft, minLr: Number(e.target.value) })}
                      className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Update Reason (for Price Version Audit) *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={isReadOnly}
                    value={rateReason}
                    onChange={(e) => setRateReason(e.target.value)}
                    placeholder="e.g. Summer procurement rate revision"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={isReadOnly || !effectiveCentralPermissions.canManageMilkRates}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-green-700 px-4 py-2 text-xs font-bold text-white hover:bg-green-800 disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Save / Schedule Rate
                  </button>
                </div>
              </form>
            </Card>
          )}

          {/* 6. SUPPLIER MANAGEMENT */}
          {activeSection === 'suppliers' && (
            <Card
              title="Supplier Management"
              subtitle="Central supplier directory synced with Bulk Milk Purchase & Accounts; past supplier bills stay intact"
              action={
                <button
                  type="button"
                  disabled={isReadOnly || !effectiveCentralPermissions.canManageSuppliers}
                  onClick={openAddSupplier}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-green-800 disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Supplier
                </button>
              }
            >
              <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-green-700 text-white dark:bg-emerald-800">
                    <tr>
                      <th className="px-3 py-2.5">Code / Supplier</th>
                      <th className="px-3 py-2.5">Type & Terms</th>
                      <th className="px-3 py-2.5">Contact & GST</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
                    {suppliers.map((s) => (
                      <tr key={s.id}>
                        <td className="px-3 py-2.5">
                          <span className="font-mono font-bold text-green-700 dark:text-emerald-400">
                            {s.code}
                          </span>
                          <p className="font-semibold">{s.name}</p>
                        </td>
                        <td className="px-3 py-2.5">
                          <Badge variant="blue">{s.supplierType}</Badge>
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            Terms: {s.paymentTermsDays} days
                          </p>
                        </td>
                        <td className="px-3 py-2.5">
                          <p>
                            {s.contactPerson} • {s.mobile}
                          </p>
                          <p className="font-mono text-[11px] text-slate-400">
                            GST: {s.gstNumber || 'N/A'}
                          </p>
                        </td>
                        <td className="px-3 py-2.5">
                          <Badge variant={s.active ? 'green' : 'slate'}>
                            {s.active ? 'Active' : 'Archived'}
                          </Badge>
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <div className="flex justify-end gap-1">
                            <button
                              type="button"
                              disabled={isReadOnly}
                              onClick={() => openEditSupplier(s)}
                              className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={isReadOnly}
                              onClick={() =>
                                setConfirmState({
                                  title: `Archive / Remove Supplier — ${s.name}`,
                                  changes: [{ label: 'Status', previous: 'Active', next: 'Archived / Removed' }],
                                  affectedSections: getAffectedSectionsForMasterChange('SUPPLIER'),
                                  onConfirm: () => archiveSupplier(s.id),
                                })
                              }
                              className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-40 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300"
                            >
                              Archive
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {/* 7. PAYMENT METHODS */}
          {activeSection === 'payment_methods' && (
            <Card
              title="Payment Methods Control"
              subtitle="Enable/disable payment channels and configure reference & milk-balance deduction rules"
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!pmForm.name.trim()) return;
                  addPaymentMethod({
                    name: pmForm.name.trim(),
                    code: (pmForm.code || pmForm.name.slice(0, 4)).toUpperCase(),
                    requiresReference: pmForm.requiresReference,
                    deductsFromMilkBalance: pmForm.deductsFromMilkBalance,
                    applicableTo: pmForm.applicableTo,
                    active: true,
                  });
                  setPmForm({
                    name: '',
                    code: '',
                    requiresReference: true,
                    deductsFromMilkBalance: false,
                    applicableTo: ['Farmer Payment', 'POS Billing'],
                  });
                }}
                className="mb-4 grid gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <input
                  required
                  disabled={isReadOnly}
                  placeholder="Method Name (e.g. Cheque) *"
                  value={pmForm.name}
                  onChange={(e) => setPmForm({ ...pmForm, name: e.target.value })}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
                <input
                  disabled={isReadOnly}
                  placeholder="Code (CHQ)"
                  value={pmForm.code}
                  onChange={(e) => setPmForm({ ...pmForm, code: e.target.value })}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs uppercase dark:border-slate-700 dark:bg-slate-900"
                />
                <label className="flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    disabled={isReadOnly}
                    checked={pmForm.requiresReference}
                    onChange={(e) => setPmForm({ ...pmForm, requiresReference: e.target.checked })}
                  />
                  Require Reference
                </label>
                <button
                  type="submit"
                  disabled={isReadOnly}
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-green-700 px-3 py-2 text-xs font-bold text-white hover:bg-green-800 disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Method
                </button>
              </form>

              <div className="space-y-2">
                {paymentMethods.map((pm) => (
                  <div
                    key={pm.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 p-3 text-xs dark:border-slate-800"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 dark:text-white">{pm.name}</span>
                        <Badge variant="slate">{pm.code}</Badge>
                        {pm.deductsFromMilkBalance && (
                          <Badge variant="amber">Deducts Milk Balance</Badge>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        Modules: {pm.applicableTo.join(', ')} • Ref Required:{' '}
                        {pm.requiresReference ? 'Yes' : 'No'}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isReadOnly}
                      onClick={() => updatePaymentMethod(pm.id, { active: !pm.active })}
                      className={`rounded-lg px-3 py-1 text-xs font-bold ${
                        pm.active
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                      }`}
                    >
                      {pm.active ? 'Enabled' : 'Disabled'}
                    </button>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* 8. KHATA & LEDGER SETTINGS */}
          {activeSection === 'khata' && (
            <Card
              title="Khata & Ledger Settings"
              subtitle="Controls validation & automation for Farmer Purchases, Payments & Ledger Balancing"
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setConfirmState({
                    title: 'Save Khata & Ledger Rules',
                    changes: [
                      {
                        label: 'Require Ref for UPI/Bank',
                        previous: String(centralSettings.khata.requireRefForUpiBank),
                        next: String(khataDraft.requireRefForUpiBank),
                      },
                      {
                        label: 'Settlement Cycle (Days)',
                        previous: String(centralSettings.khata.settlementCycleDays),
                        next: String(khataDraft.settlementCycleDays),
                      },
                    ],
                    affectedSections: getAffectedSectionsForMasterChange('KHATA'),
                    onConfirm: () => updateCentralSettings({ khata: khataDraft }),
                  });
                }}
                className="space-y-3 text-xs"
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    { key: 'allowNegativeAdvance' as const, label: 'Allow Negative Balance (Advance Receivable)' },
                    { key: 'requireRefForUpiBank' as const, label: 'Require UTR / Ref for UPI & Bank Transfers' },
                    { key: 'autoSyncMilkEarningsToKhata' as const, label: 'Auto-Credit Milk Collections to Khata Ledger' },
                    { key: 'allowBackdatedEntries' as const, label: 'Allow Backdated Purchase / Payment Dates' },
                  ].map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center justify-between rounded-xl border border-slate-200/80 p-3 dark:border-slate-800"
                    >
                      <span className="font-semibold">{item.label}</span>
                      <input
                        type="checkbox"
                        disabled={isReadOnly}
                        checked={khataDraft[item.key]}
                        onChange={(e) =>
                          setKhataDraft({ ...khataDraft, [item.key]: e.target.checked })
                        }
                      />
                    </label>
                  ))}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="font-semibold text-slate-600 dark:text-slate-300">
                      Default Farmer Purchase Payment Type
                    </label>
                    <select
                      disabled={isReadOnly}
                      value={khataDraft.defaultPurchasePaymentType}
                      onChange={(e) =>
                        setKhataDraft({
                          ...khataDraft,
                          defaultPurchasePaymentType: e.target.value as typeof khataDraft.defaultPurchasePaymentType,
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                    >
                      <option value="Deduct From Farmer Milk Balance">Deduct From Farmer Milk Balance</option>
                      <option value="Cash Payment">Cash Payment</option>
                      <option value="UPI Payment">UPI Payment</option>
                      <option value="Credit / Pending">Credit / Pending</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold text-slate-600 dark:text-slate-300">
                      Settlement Cycle (Days)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="60"
                      disabled={isReadOnly}
                      value={khataDraft.settlementCycleDays}
                      onChange={(e) =>
                        setKhataDraft({ ...khataDraft, settlementCycleDays: Number(e.target.value) })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isReadOnly}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-4 py-2 font-bold text-white hover:bg-green-800 disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Save Khata Settings
                  </button>
                </div>
              </form>
            </Card>
          )}

          {/* 9. INVENTORY SETTINGS */}
          {activeSection === 'inventory' && (
            <Card
              title="Inventory Settings"
              subtitle="Controls stock deduction enforcement, low-stock thresholds & reversal stock restoration"
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setConfirmState({
                    title: 'Save Inventory Settings',
                    changes: [
                      {
                        label: 'Block Zero-Stock Sales',
                        previous: String(centralSettings.inventory.blockSaleWhenOutOfStock),
                        next: String(inventoryDraft.blockSaleWhenOutOfStock),
                      },
                      {
                        label: 'Default Low Stock Alert',
                        previous: String(centralSettings.inventory.defaultMinStockAlert),
                        next: String(inventoryDraft.defaultMinStockAlert),
                      },
                    ],
                    affectedSections: getAffectedSectionsForMasterChange('INVENTORY'),
                    onConfirm: () => updateCentralSettings({ inventory: inventoryDraft }),
                  });
                }}
                className="space-y-3 text-xs"
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    { key: 'blockSaleWhenOutOfStock' as const, label: 'Block Farmer Purchase / Sale When Out of Stock' },
                    { key: 'autoLowStockAlerts' as const, label: 'Automatic Low-Stock Status Alerts' },
                    { key: 'allowCustomProductsInFarmerPurchase' as const, label: 'Allow Custom Products in Farmer Purchases' },
                    { key: 'autoRestoreStockOnReversal' as const, label: 'Auto-Restore Inventory Stock on Reversal' },
                  ].map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center justify-between rounded-xl border border-slate-200/80 p-3 dark:border-slate-800"
                    >
                      <span className="font-semibold">{item.label}</span>
                      <input
                        type="checkbox"
                        disabled={isReadOnly}
                        checked={inventoryDraft[item.key]}
                        onChange={(e) =>
                          setInventoryDraft({ ...inventoryDraft, [item.key]: e.target.checked })
                        }
                      />
                    </label>
                  ))}
                </div>
                <div className="max-w-xs">
                  <label className="font-semibold text-slate-600 dark:text-slate-300">
                    Default Min Stock Alert Threshold
                  </label>
                  <input
                    type="number"
                    min="0"
                    disabled={isReadOnly}
                    value={inventoryDraft.defaultMinStockAlert}
                    onChange={(e) =>
                      setInventoryDraft({
                        ...inventoryDraft,
                        defaultMinStockAlert: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isReadOnly}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-4 py-2 font-bold text-white hover:bg-green-800 disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Save Inventory Settings
                  </button>
                </div>
              </form>
            </Card>
          )}

          {/* 10. INVOICE, GST & TAX SETTINGS */}
          {activeSection === 'invoice_tax' && (
            <Card
              title="Invoice, Receipt, GST & Tax Settings"
              subtitle="Prefix formatting, GST rates & receipt printing rules for future invoices and receipts"
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setConfirmState({
                    title: 'Save Invoice & GST Settings',
                    changes: [
                      {
                        label: 'Invoice / Receipt Prefix',
                        previous: `${centralSettings.invoice.invoicePrefix} / ${centralSettings.invoice.receiptPrefix}`,
                        next: `${invoiceDraft.invoicePrefix} / ${invoiceDraft.receiptPrefix}`,
                      },
                      {
                        label: 'GST Enabled / Mode',
                        previous: `${centralSettings.tax.gstEnabled ? 'ON' : 'OFF'} (${centralSettings.tax.gstPricingMode})`,
                        next: `${taxDraft.gstEnabled ? 'ON' : 'OFF'} (${taxDraft.gstPricingMode})`,
                      },
                    ],
                    affectedSections: getAffectedSectionsForMasterChange('INVOICE_TAX'),
                    onConfirm: () =>
                      updateCentralSettings({ invoice: invoiceDraft, tax: taxDraft }),
                  });
                }}
                className="space-y-4 text-xs"
              >
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="font-semibold">POS Invoice Prefix</label>
                    <input
                      disabled={isReadOnly}
                      value={invoiceDraft.invoicePrefix}
                      onChange={(e) =>
                        setInvoiceDraft({ ...invoiceDraft, invoicePrefix: e.target.value })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono font-bold dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="font-semibold">Farmer Receipt Prefix</label>
                    <input
                      disabled={isReadOnly}
                      value={invoiceDraft.receiptPrefix}
                      onChange={(e) =>
                        setInvoiceDraft({ ...invoiceDraft, receiptPrefix: e.target.value })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono font-bold dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="font-semibold">Default Print Format</label>
                    <select
                      disabled={isReadOnly}
                      value={invoiceDraft.defaultPrintFormat}
                      onChange={(e) =>
                        setInvoiceDraft({
                          ...invoiceDraft,
                          defaultPrintFormat: e.target.value as 'thermal' | 'a4',
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold dark:border-slate-700 dark:bg-slate-800"
                    >
                      <option value="thermal">80mm Thermal</option>
                      <option value="a4">A4 Tax Invoice</option>
                    </select>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="font-semibold">GSTIN Number</label>
                    <input
                      disabled={isReadOnly}
                      value={taxDraft.gstNumber}
                      onChange={(e) => setTaxDraft({ ...taxDraft, gstNumber: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono uppercase dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="font-semibold">Default Dairy GST %</label>
                    <input
                      type="number"
                      min="0"
                      max="28"
                      disabled={isReadOnly}
                      value={taxDraft.defaultDairyGstPct}
                      onChange={(e) =>
                        setTaxDraft({ ...taxDraft, defaultDairyGstPct: Number(e.target.value) })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="font-semibold">Default Feed GST %</label>
                    <input
                      type="number"
                      min="0"
                      max="28"
                      disabled={isReadOnly}
                      value={taxDraft.defaultFeedGstPct}
                      onChange={(e) =>
                        setTaxDraft({ ...taxDraft, defaultFeedGstPct: Number(e.target.value) })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="flex items-center justify-between rounded-xl border border-slate-200/80 p-3 dark:border-slate-800">
                    <span className="font-semibold">Enable GST Calculations</span>
                    <input
                      type="checkbox"
                      disabled={isReadOnly}
                      checked={taxDraft.gstEnabled}
                      onChange={(e) => setTaxDraft({ ...taxDraft, gstEnabled: e.target.checked })}
                    />
                  </label>
                  <label className="flex items-center justify-between rounded-xl border border-slate-200/80 p-3 dark:border-slate-800">
                    <span className="font-semibold">Show Previous Balance on Farmer Receipt</span>
                    <input
                      type="checkbox"
                      disabled={isReadOnly}
                      checked={invoiceDraft.showPreviousBalanceOnReceipt}
                      onChange={(e) =>
                        setInvoiceDraft({
                          ...invoiceDraft,
                          showPreviousBalanceOnReceipt: e.target.checked,
                        })
                      }
                    />
                  </label>
                </div>

                <div>
                  <label className="font-semibold">Invoice / Receipt Footer Note</label>
                  <input
                    disabled={isReadOnly}
                    value={invoiceDraft.footerNote}
                    onChange={(e) => setInvoiceDraft({ ...invoiceDraft, footerNote: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isReadOnly}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-4 py-2 font-bold text-white hover:bg-green-800 disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Save Invoice & Tax Settings
                  </button>
                </div>
              </form>
            </Card>
          )}

          {/* 11. USER ROLES & PERMISSIONS */}
          {activeSection === 'permissions' && (
            <Card
              title="User Roles & Permissions Matrix"
              subtitle="Super Admin, Admin, Manager, Staff & Viewer (Read-only) access controls"
              action={
                <button
                  type="button"
                  onClick={() => setViewerReadOnlyMode(!viewerReadOnlyMode)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold ${
                    viewerReadOnlyMode
                      ? 'bg-amber-600 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  {viewerReadOnlyMode ? <Lock className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {viewerReadOnlyMode ? 'Viewer Read-Only Active' : 'Preview Viewer Read-Only'}
                </button>
              }
            >
              <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-green-700 text-white dark:bg-emerald-800">
                    <tr>
                      <th className="px-3 py-2.5">Permission</th>
                      {(['Super Admin', 'Admin', 'Manager', 'Staff', 'Viewer'] as CentralRoleName[]).map(
                        (r) => (
                          <th key={r} className="px-3 py-2.5 text-center">
                            {r}
                          </th>
                        )
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
                    {(
                      [
                        { key: 'canManageSettings', label: 'Manage Central Settings' },
                        { key: 'canManageProductsAndPrices', label: 'Edit Products & Prices' },
                        { key: 'canManageMilkRates', label: 'Edit Cow/Buffalo Milk Rates' },
                        { key: 'canManageSuppliers', label: 'Manage Suppliers' },
                        { key: 'canManageFarmers', label: 'Manage Farmer Profiles' },
                        { key: 'canManageKhataAndPayments', label: 'Add Purchases & Payments' },
                        { key: 'canReverseTransactions', label: 'Authorize Ledger Reversals' },
                        { key: 'canManageBackups', label: 'Backup & Restore DB' },
                        { key: 'readOnly', label: 'Strict Read-Only Mode' },
                      ] as Array<{ key: keyof CentralRolePermissionMatrix; label: string }>
                    ).map((row) => (
                      <tr key={row.key}>
                        <td className="px-3 py-2 font-semibold">{row.label}</td>
                        {(['Super Admin', 'Admin', 'Manager', 'Staff', 'Viewer'] as CentralRoleName[]).map(
                          (role) => {
                            const checked = centralRoleMatrices[role][row.key];
                            const disabled = isReadOnly || role === 'Super Admin' || role === 'Viewer';
                            return (
                              <td key={role} className="px-3 py-2 text-center">
                                <input
                                  type="checkbox"
                                  disabled={disabled}
                                  checked={checked}
                                  onChange={(e) =>
                                    updateCentralRoleMatrix(role, { [row.key]: e.target.checked })
                                  }
                                />
                              </td>
                            );
                          }
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {/* 12. BACKUP & RECOVERY */}
          {activeSection === 'backup' && (
            <div className="space-y-5">
              <Card
                title="Automatic & Manual Database Backups"
                subtitle="Full-ERP snapshot backups with safe restore confirmation and audit logging"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-800/40">
                    <p className="font-bold text-slate-800 dark:text-slate-100">
                      Automatic Backup Schedule
                    </p>
                    <label className="flex items-center justify-between">
                      <span>Enable Automatic Scheduled Backups</span>
                      <input
                        type="checkbox"
                        disabled={isReadOnly}
                        checked={centralSettings.backup.autoBackupEnabled}
                        onChange={(e) =>
                          updateCentralSettings({
                            backup: { autoBackupEnabled: e.target.checked },
                          })
                        }
                      />
                    </label>
                    <div className="flex items-center justify-between gap-2">
                      <span>Frequency (Hours)</span>
                      <select
                        disabled={isReadOnly}
                        value={centralSettings.backup.autoBackupFrequencyHours}
                        onChange={(e) =>
                          updateCentralSettings({
                            backup: { autoBackupFrequencyHours: Number(e.target.value) },
                          })
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 dark:border-slate-700 dark:bg-slate-900"
                      >
                        <option value={6}>Every 6 Hours</option>
                        <option value={12}>Every 12 Hours</option>
                        <option value={24}>Every 24 Hours (Daily)</option>
                      </select>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Last Auto Backup: {centralSettings.backup.lastAutoBackupAt || 'Pending'}
                    </p>
                  </div>

                  <div className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-800/40">
                    <p className="font-bold text-slate-800 dark:text-slate-100">
                      Manual Backup & JSON Restore
                    </p>
                    <input
                      type="text"
                      disabled={isReadOnly}
                      value={backupNote}
                      onChange={(e) => setBackupNote(e.target.value)}
                      placeholder="Backup note (e.g. Before monthly settlement)"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={isReadOnly || !effectiveCentralPermissions.canManageBackups}
                        onClick={() => {
                          createBackupSnapshot('Manual', backupNote);
                          setBackupNote('');
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-3.5 py-2 font-bold text-white hover:bg-green-800 disabled:opacity-50"
                      >
                        <Database className="h-3.5 w-3.5" />
                        Create Manual Backup
                      </button>
                      <input
                        ref={restoreFileRef}
                        type="file"
                        accept=".json"
                        onChange={handleUploadBackupFile}
                        className="hidden"
                      />
                      <button
                        type="button"
                        disabled={isReadOnly || !effectiveCentralPermissions.canManageBackups}
                        onClick={() => restoreFileRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        Restore From JSON File
                      </button>
                    </div>
                  </div>
                </div>
              </Card>

              <Card title={`Backup History (${backupHistory.length})`}>
                <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-green-700 text-white dark:bg-emerald-800">
                      <tr>
                        <th className="px-3 py-2.5">Backup ID</th>
                        <th className="px-3 py-2.5">Trigger & Note</th>
                        <th className="px-3 py-2.5">Records Included</th>
                        <th className="px-3 py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
                      {backupHistory.map((b) => (
                        <tr key={b.id}>
                          <td className="px-3 py-2.5">
                            <span className="font-mono font-bold text-green-700 dark:text-emerald-400">
                              {b.backupNo}
                            </span>
                            <p className="text-[11px] text-slate-400">
                              {b.createdAt} • {b.createdBy}
                            </p>
                          </td>
                          <td className="px-3 py-2.5">
                            <Badge variant={b.trigger === 'Automatic' ? 'blue' : b.trigger === 'Pre-Restore Safety' ? 'amber' : 'green'}>
                              {b.trigger}
                            </Badge>
                            <p className="mt-0.5 text-[11px] text-slate-500">{b.note}</p>
                          </td>
                          <td className="px-3 py-2.5 text-[11px] text-slate-500">
                            {b.recordCounts.farmers} farmers • {b.recordCounts.products} products •{' '}
                            {b.recordCounts.ledgerEntries} ledger txns
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <div className="flex justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => downloadBackupJsonFile(b.payloadJson, b.backupNo)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 font-semibold hover:bg-slate-100 dark:border-slate-700"
                              >
                                <Download className="h-3.5 w-3.5" />
                                JSON
                              </button>
                              <button
                                type="button"
                                disabled={isReadOnly || !effectiveCentralPermissions.canManageBackups}
                                onClick={() =>
                                  setConfirmState({
                                    title: `Restore Database from ${b.backupNo}`,
                                    subtitle: `Created ${b.createdAt} (${b.trigger})`,
                                    changes: [
                                      {
                                        label: 'Target Snapshot',
                                        previous: 'Current Live Data',
                                        next: `${b.backupNo} (${b.recordCounts.ledgerEntries} ledger entries)`,
                                      },
                                    ],
                                    affectedSections: [
                                      'Farmers, Collections, Khata Ledger, Feed Purchases, Payments, Products, Suppliers & Settings',
                                    ],
                                    confirmLabel: 'Confirm & Restore',
                                    isRestoreWarning: true,
                                    onConfirm: () => restoreFromBackupSnapshot(b.id),
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1 font-bold text-white hover:bg-amber-700 disabled:opacity-40"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Restore
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
          )}

          {/* 13. HISTORY & AUDIT LOGS */}
          {activeSection === 'audit' && (
            <Card
              title="Central History & Audit Logs"
              subtitle="Complete audit trail for Settings, Price Versioning, Backups, Restores, Farmers & Khata"
              action={
                <input
                  type="text"
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  placeholder="Filter audit logs..."
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              }
            >
              <div className="max-h-[520px] space-y-2 overflow-y-auto pr-1">
                {filteredAudits.map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="blue">{log.module}</Badge>
                        <span className="font-bold text-slate-900 dark:text-white">{log.action}</span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                        {log.details}
                      </p>
                    </div>
                    <div className="text-right text-[11px] text-slate-400">
                      <p className="font-semibold text-slate-600 dark:text-slate-300">{log.actor}</p>
                      <p>{log.timestamp}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
      </div>

      {/* Modals */}
      <SafeEditConfirmationModal
        pending={confirmState}
        onClose={() => setConfirmState(null)}
      />

      {/* Add / Edit Product Modal */}
      <Modal
        open={productModalOpen}
        onClose={() => setProductModalOpen(false)}
        title={editingProduct ? `Edit Product — ${editingProduct.sku}` : 'Add New Product'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveProductForm} className="grid gap-3 sm:grid-cols-2 text-xs">
          <div className="sm:col-span-2">
            <label className="font-semibold">Product Name *</label>
            <input
              required
              value={prodForm.name}
              onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="font-semibold">Category *</label>
            <select
              value={prodForm.category}
              onChange={(e) => setProdForm({ ...prodForm, category: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              {productCategories
                .filter((c) => c.active || c.name === prodForm.category)
                .map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="font-semibold">Unit *</label>
            <select
              value={prodForm.unit}
              onChange={(e) => setProdForm({ ...prodForm, unit: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              {masterUnits
                .filter((u) => u.active || u.name === prodForm.unit)
                .map((u) => (
                  <option key={u.id} value={u.name}>
                    {u.name}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="font-semibold">Purchase Price (₹)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={prodForm.purchasePrice}
              onChange={(e) => setProdForm({ ...prodForm, purchasePrice: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="font-semibold">Selling Price (₹) *</label>
            <input
              type="number"
              min="1"
              step="0.01"
              required
              value={prodForm.sellingPrice}
              onChange={(e) => setProdForm({ ...prodForm, sellingPrice: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="font-semibold">Stock Qty</label>
            <input
              type="number"
              min="0"
              value={prodForm.stockQty}
              onChange={(e) => setProdForm({ ...prodForm, stockQty: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="font-semibold">GST Rate %</label>
            <input
              type="number"
              min="0"
              max="28"
              value={prodForm.gstRate}
              onChange={(e) => setProdForm({ ...prodForm, gstRate: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setProductModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 font-semibold dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-green-700 px-4 py-2 font-bold text-white hover:bg-green-800"
            >
              {editingProduct ? 'Review & Save Changes' : 'Add Product'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Price Version Modal */}
      <Modal
        open={!!priceModalProduct}
        onClose={() => setPriceModalProduct(null)}
        title={priceModalProduct ? `Price Version — ${priceModalProduct.name}` : ''}
        subtitle="Schedule future price or update today's price without affecting historical invoices"
        maxWidth="max-w-md"
      >
        {priceModalProduct && (
          <form onSubmit={handleSavePriceVersion} className="space-y-3.5 text-xs">
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
              Current Price: <strong className="text-sm">{formatINR(priceModalProduct.sellingPrice)}</strong> /{' '}
              {priceModalProduct.unit}
            </div>
            <div>
              <label className="font-semibold">New Price (₹) *</label>
              <input
                type="number"
                required
                min="1"
                step="0.01"
                value={priceForm.newPrice}
                onChange={(e) => setPriceForm({ ...priceForm, newPrice: e.target.value })}
                className="mt-1 w-full rounded-xl border-2 border-green-600 px-3 py-2 text-base font-bold dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="font-semibold">Effective Date *</label>
              <input
                type="date"
                required
                value={priceForm.effectiveDate}
                onChange={(e) => setPriceForm({ ...priceForm, effectiveDate: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="font-semibold">Update Reason *</label>
              <input
                type="text"
                required
                value={priceForm.reason}
                onChange={(e) => setPriceForm({ ...priceForm, reason: e.target.value })}
                placeholder="e.g. Supplier rate revision from 20 Dec"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPriceModalProduct(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-semibold dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-4 py-2 font-bold text-white hover:bg-green-800"
              >
                <CheckCircle2 className="h-4 w-4" />
                Review Price Version
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Edit Farmer Modal */}
      <Modal
        open={!!editingFarmer}
        onClose={() => setEditingFarmer(null)}
        title={editingFarmer ? `Edit Farmer — ${editingFarmer.code}` : ''}
        maxWidth="max-w-lg"
      >
        {editingFarmer && (
          <form onSubmit={handleSaveFarmerEdit} className="grid gap-3 sm:grid-cols-2 text-xs">
            <div>
              <label className="font-semibold">Farmer Name *</label>
              <input
                required
                value={farmerDraft.name}
                onChange={(e) => setFarmerDraft({ ...farmerDraft, name: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="font-semibold">Mobile *</label>
              <input
                required
                value={farmerDraft.mobile}
                onChange={(e) => setFarmerDraft({ ...farmerDraft, mobile: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="font-semibold">Village *</label>
              <input
                required
                value={farmerDraft.village}
                onChange={(e) => setFarmerDraft({ ...farmerDraft, village: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="font-semibold">Custom Fixed Rate ₹/L</label>
              <input
                type="number"
                step="0.5"
                value={farmerDraft.customRatePerLitre}
                onChange={(e) =>
                  setFarmerDraft({ ...farmerDraft, customRatePerLitre: e.target.value })
                }
                placeholder="Blank = Rate Sheet"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="font-semibold">Bank Account</label>
              <input
                value={farmerDraft.bankAccount}
                onChange={(e) => setFarmerDraft({ ...farmerDraft, bankAccount: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="font-semibold">IFSC Code</label>
              <input
                value={farmerDraft.ifsc}
                onChange={(e) => setFarmerDraft({ ...farmerDraft, ifsc: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm uppercase dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingFarmer(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-semibold dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-green-700 px-4 py-2 font-bold text-white hover:bg-green-800"
              >
                Review & Save
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Add / Edit Supplier Modal */}
      <Modal
        open={supplierModalOpen}
        onClose={() => setSupplierModalOpen(false)}
        title={editingSupplier ? `Edit Supplier — ${editingSupplier.code}` : 'Add New Supplier'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveSupplier} className="grid gap-3 sm:grid-cols-2 text-xs">
          <div className="sm:col-span-2">
            <label className="font-semibold">Supplier Name *</label>
            <input
              required
              value={supForm.name}
              onChange={(e) => setSupForm({ ...supForm, name: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="font-semibold">Supplier Type</label>
            <select
              value={supForm.supplierType}
              onChange={(e) =>
                setSupForm({ ...supForm, supplierType: e.target.value as Supplier['supplierType'] })
              }
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="Chilling Center">Chilling Center</option>
              <option value="Dairy Co-op">Dairy Co-op</option>
              <option value="Farmer Group">Farmer Group</option>
              <option value="Feed & Input Vendor">Feed & Input Vendor</option>
            </select>
          </div>
          <div>
            <label className="font-semibold">Contact Person *</label>
            <input
              required
              value={supForm.contactPerson}
              onChange={(e) => setSupForm({ ...supForm, contactPerson: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="font-semibold">Mobile *</label>
            <input
              required
              value={supForm.mobile}
              onChange={(e) => setSupForm({ ...supForm, mobile: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="font-semibold">GST Number</label>
            <input
              value={supForm.gstNumber}
              onChange={(e) => setSupForm({ ...supForm, gstNumber: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm uppercase dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="font-semibold">Address *</label>
            <input
              required
              value={supForm.address}
              onChange={(e) => setSupForm({ ...supForm, address: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSupplierModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 font-semibold dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-green-700 px-4 py-2 font-bold text-white hover:bg-green-800"
            >
              {editingSupplier ? 'Review & Save' : 'Add Supplier'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
