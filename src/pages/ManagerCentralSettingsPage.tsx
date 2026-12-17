import React, { useMemo, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  CreditCard,
  Eye,
  FileText,
  Package,
  Pencil,
  Plus,
  Ruler,
  Save,
  Search,
  ShieldCheck,
  Tag,
  Truck,
} from 'lucide-react';
import { useDairy } from '../context/DairyContext';
import { Badge, Modal, formatINR } from '../components/ui/Common';
import type {
  DairyProduct,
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
  | 'suppliers'
  | 'payment_methods'
  | 'invoice_tax';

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
  { id: 'suppliers', label: 'Supplier Management', keywords: 'supplier chilling center co-op vendor gst', icon: <Truck className="h-4 w-4" /> },
  { id: 'payment_methods', label: 'Payment Methods', keywords: 'payment cash upi bank transfer credit khata deduct', icon: <CreditCard className="h-4 w-4" /> },
  { id: 'invoice_tax', label: 'Invoice, GST & Tax', keywords: 'invoice prefix receipt thermal a4 gst tax gstin', icon: <FileText className="h-4 w-4" /> },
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
    suppliers,
    addSupplier,
    updateSupplier,
    archiveSupplier,
    paymentMethods,
    addPaymentMethod,
    updatePaymentMethod,
    priceVersions,
    scheduleProductPriceVersion,
    centralSettings,
    updateCentralSettings,
    activeCentralRole,
    effectiveCentralPermissions,
    setViewerReadOnlyMode,
    branches,
    selectedBranchId,
  } = useDairy();

  const [activeSection, setActiveSection] = useState<SettingsSectionId>('products_prices');
  const [settingsSearch, setSettingsSearch] = useState('');
  const [confirmState, setConfirmState] = useState<SafeEditConfirmState | null>(null);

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

  // --- 10. System Settings Drafts ---
  const [invoiceDraft, setInvoiceDraft] = useState(() => centralSettings.invoice);
  const [taxDraft, setTaxDraft] = useState(() => centralSettings.tax);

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
          label="Active Suppliers"
          value={`${suppliers.filter((s) => s.active).length}`}
          subtext={`${paymentMethods.filter((m) => m.active).length} active payment methods`}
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
          label="Invoice & Tax Prefix"
          value={centralSettings.invoice.invoicePrefix}
          subtext={`Feed GST ${centralSettings.tax.defaultFeedGstPct}% • Dairy ${centralSettings.tax.defaultDairyGstPct}%`}
          accent="green"
          icon={<FileText className="h-5 w-5" />}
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
