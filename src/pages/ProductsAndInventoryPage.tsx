import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Clock,
  Edit3,
  History,
  Package,
  Plus,
  Trash2,
} from 'lucide-react';
import { useDairy } from '../context/DairyContext';
import { Badge, Card, DataTable, Modal, StatCard, formatINR } from '../components/ui/Common';
import type { DairyProduct, ProductCategory, StockMovement } from '../types/erp';
import { IN_15_DAYS, TODAY } from '../data/mockData';

export const ProductsAndInventoryPage: React.FC = () => {
  const {
    products,
    branches,
    selectedBranchId,
    stockMovements,
    addProduct,
    updateProduct,
    deleteProduct,
    recordStockAdjustment,
  } = useDairy();

  const [tab, setTab] = useState<'catalog' | 'movements' | 'alerts'>('catalog');
  const [catFilter, setCatFilter] = useState<'ALL' | ProductCategory>('ALL');
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editing, setEditing] = useState<DairyProduct | null>(null);
  const [adjustModalOpen, setAdjustModalOpen] = useState(false);

  const [form, setForm] = useState({
    sku: '',
    barcode: '',
    name: '',
    category: 'Paneer' as ProductCategory,
    unit: 'Pack' as DairyProduct['unit'],
    packSize: '500 g',
    purchasePrice: 150,
    sellingPrice: 210,
    gstRate: 5,
    stockQty: 40,
    minStockAlert: 15,
    batchNo: 'B-NEW-01',
    expiryDate: IN_15_DAYS,
  });

  const [adjForm, setAdjForm] = useState({
    productId: products[0]?.id || '',
    reason: 'Wastage / Spoilage' as StockMovement['reason'],
    changeQty: -5,
    branchId: branches[0]?.id || 'br-1',
  });

  const filteredProducts = useMemo(
    () =>
      products.filter((p) => {
        if (selectedBranchId !== 'ALL' && p.branchId !== selectedBranchId) return false;
        if (catFilter !== 'ALL' && p.category !== catFilter) return false;
        return true;
      }),
    [products, selectedBranchId, catFilter]
  );

  const metrics = useMemo(() => {
    const activeBranches = branches.filter((b) => selectedBranchId === 'ALL' || b.id === selectedBranchId);
    const rawMilkTotal = activeBranches.reduce((s, b) => s + b.rawCowMilkL + b.rawBuffaloMilkL, 0);
    const processedMilkTotal = activeBranches.reduce((s, b) => s + b.processedMilkL, 0);
    const inventoryValuation = filteredProducts.reduce((s, p) => s + p.stockQty * p.purchasePrice, 0);
    const lowStock = filteredProducts.filter((p) => p.stockQty <= p.minStockAlert);
    const expiringSoon = filteredProducts.filter((p) => {
      const days = (new Date(p.expiryDate).getTime() - new Date(TODAY).getTime()) / 86400000;
      return days <= 5;
    });
    return { rawMilkTotal, processedMilkTotal, inventoryValuation, lowStock, expiringSoon };
  }, [branches, selectedBranchId, filteredProducts]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      sku: `DRY-${Math.floor(100 + Math.random() * 899)}`,
      barcode: `8901425${Math.floor(10000 + Math.random() * 89999)}`,
      name: '',
      category: 'Paneer',
      unit: 'Pack',
      packSize: '500 g',
      purchasePrice: 150,
      sellingPrice: 210,
      gstRate: 5,
      stockQty: 40,
      minStockAlert: 15,
      batchNo: 'B-2612',
      expiryDate: IN_15_DAYS,
    });
    setProductModalOpen(true);
  };

  const openEdit = (p: DairyProduct) => {
    setEditing(p);
    setForm({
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

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const branchId = selectedBranchId === 'ALL' ? branches[0]?.id || 'br-1' : selectedBranchId;
    const status: DairyProduct['status'] = form.stockQty <= form.minStockAlert ? 'Low Stock' : 'Active';
    if (editing) {
      updateProduct(editing.id, { ...form, status });
    } else {
      addProduct({ ...form, status, branchId, colorTag: 'emerald' });
    }
    setProductModalOpen(false);
  };

  const handleAdjustment = (e: React.FormEvent) => {
    e.preventDefault();
    const prod = products.find((p) => p.id === adjForm.productId);
    if (!prod) return;
    recordStockAdjustment({
      productId: prod.id,
      itemName: prod.name,
      itemType: 'Product',
      changeQty: adjForm.changeQty,
      unit: prod.unit,
      reason: adjForm.reason,
      branchId: adjForm.branchId,
    });
    setAdjustModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Products & Stock</span>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setAdjustModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            Adjust / Wastage / Transfer
          </button>
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800"
          >
            <Plus className="h-4 w-4" />
            Add Dairy Product
          </button>
        </div>
      </div>

      {/* Milk & Stock KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Raw Milk (Cow + Buf)"
          value={`${metrics.rawMilkTotal.toFixed(0)} L`}
          icon={<Package className="h-5 w-5" />}
        />
        <StatCard
          label="Ready Milk"
          value={`${metrics.processedMilkTotal.toFixed(0)} L`}
          accent="emerald"
          icon={<Package className="h-5 w-5" />}
        />
        <StatCard
          label="Stock Value"
          value={formatINR(metrics.inventoryValuation)}
          subtext={`${filteredProducts.length} items`}
          accent="sky"
          icon={<Package className="h-5 w-5" />}
        />
        <StatCard
          label="Low Stock / Expiring"
          value={`${metrics.lowStock.length} / ${metrics.expiringSoon.length}`}
          accent="rose"
          icon={<AlertTriangle className="h-5 w-5" />}
          onClick={() => setTab('alerts')}
        />
      </div>

      {/* Sub-tabs */}
      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
        {[
          { id: 'catalog', label: `All Products (${filteredProducts.length})` },
          { id: 'movements', label: `Stock History (${stockMovements.length})` },
          { id: 'alerts', label: `Alerts (${metrics.lowStock.length + metrics.expiringSoon.length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as typeof tab)}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold ${
              tab === t.id ? 'bg-green-700 text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'catalog' && (
        <Card>
          <DataTable
            data={filteredProducts}
            searchKeys={(p) => `${p.name} ${p.sku} ${p.barcode} ${p.category} ${p.batchNo}`}
            searchPlaceholder="Search SKU, barcode, product name, or batch..."
            exportConfig={{
              filename: 'dairy-inventory',
              title: 'Dairy Products & Inventory',
              headers: ['SKU', 'Name', 'Category', 'Batch', 'Expiry', 'Stock', 'Cost', 'Selling Price', 'GST%'],
              getRows: (rows) =>
                rows.map((r) => [r.sku, r.name, r.category, r.batchNo, r.expiryDate, r.stockQty, r.purchasePrice, r.sellingPrice, r.gstRate]),
            }}
            filterSlot={
              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value as 'ALL' | ProductCategory)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="ALL">All Categories</option>
                {(['Milk', 'Curd', 'Paneer', 'Ghee', 'Butter', 'Cheese', 'Buttermilk', 'Cream', 'Flavoured Milk', 'Cattle Feed', 'Animal Fodder', 'Supplements', 'Other'] as ProductCategory[]).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            }
            columns={[
              {
                key: 'name',
                label: 'Product & SKU',
                render: (p) => (
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{p.name}</p>
                    <p className="font-mono text-[11px] text-slate-400">
                      {p.sku} • Bar: {p.barcode}
                    </p>
                  </div>
                ),
              },
              {
                key: 'cat',
                label: 'Category',
                render: (p) => <Badge variant="green">{p.category}</Badge>,
              },
              {
                key: 'batch',
                label: 'Batch & Expiry',
                render: (p) => (
                  <div className="text-xs">
                    <span className="font-mono font-semibold">{p.batchNo}</span>
                    <p className="text-slate-400">Exp: {p.expiryDate}</p>
                  </div>
                ),
              },
              {
                key: 'price',
                label: 'Buy / Sell (GST)',
                align: 'right',
                render: (p) => (
                  <div className="text-xs">
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">{formatINR(p.sellingPrice)}</span>
                    <p className="text-slate-400">
                      Cost {formatINR(p.purchasePrice)} • {p.gstRate}%
                    </p>
                  </div>
                ),
              },
              {
                key: 'stock',
                label: 'Stock',
                align: 'right',
                render: (p) => (
                  <div>
                    <span className={`font-bold ${p.stockQty <= p.minStockAlert ? 'text-rose-600' : ''}`}>
                      {p.stockQty} {p.unit}
                    </span>
                    <p className="text-[11px] text-slate-400">Min: {p.minStockAlert}</p>
                  </div>
                ),
              },
              {
                key: 'status',
                label: 'Status',
                render: (p) => <Badge variant={p.status === 'Low Stock' ? 'red' : 'green'}>{p.status}</Badge>,
              },
              {
                key: 'act',
                label: 'Actions',
                align: 'right',
                render: (p) => (
                  <div className="flex justify-end gap-1">
                    <button onClick={() => openEdit(p)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button onClick={() => deleteProduct(p.id)} className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ),
              },
            ]}
          />
        </Card>
      )}

      {tab === 'movements' && (
        <Card title="Stock History" action={<History className="h-4 w-4 text-slate-400" />}>
          <DataTable
            data={stockMovements.filter((m) => selectedBranchId === 'ALL' || m.branchId === selectedBranchId)}
            searchKeys={(m) => `${m.itemName} ${m.reason} ${m.referenceNo} ${m.performedBy}`}
            searchPlaceholder="Search item, reason, or reference..."
            columns={[
              { key: 'dt', label: 'Date / Time', render: (m) => <span className="text-xs font-mono">{m.dateTime}</span> },
              {
                key: 'item',
                label: 'Item',
                render: (m) => (
                  <div>
                    <p className="font-semibold">{m.itemName}</p>
                    <p className="text-[11px] text-slate-400">{m.itemType}</p>
                  </div>
                ),
              },
              {
                key: 'qty',
                label: 'Change',
                align: 'right',
                render: (m) => (
                  <span className={`font-bold ${m.changeQty >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {m.changeQty >= 0 ? `+${m.changeQty}` : m.changeQty} {m.unit}
                  </span>
                ),
              },
              { key: 'reason', label: 'Reason', render: (m) => <Badge variant="blue">{m.reason}</Badge> },
              { key: 'ref', label: 'Reference', render: (m) => <span className="font-mono text-xs">{m.referenceNo}</span> },
              { key: 'by', label: 'By', render: (m) => <span className="text-xs text-slate-500">{m.performedBy}</span> },
            ]}
          />
        </Card>
      )}

      {tab === 'alerts' && (
        <div className="grid gap-6 md:grid-cols-2">
          <Card title="Low-Stock Products" subtitle="Reorder or schedule processing batch">
            <div className="space-y-2.5">
              {metrics.lowStock.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50/50 p-3 text-xs dark:border-rose-900 dark:bg-rose-950/30">
                  <div>
                    <p className="font-bold">{p.name}</p>
                    <p className="text-slate-500">Min required: {p.minStockAlert} {p.unit}</p>
                  </div>
                  <Badge variant="red">{p.stockQty} left</Badge>
                </div>
              ))}
            </div>
          </Card>

          <Card title="Expiring Batches (≤ 5 Days)" subtitle="Prioritize dispatch or conversion">
            <div className="space-y-2.5">
              {metrics.expiringSoon.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/50 p-3 text-xs dark:border-amber-900 dark:bg-amber-950/30">
                  <div>
                    <p className="font-bold">{p.name}</p>
                    <p className="text-slate-500">Batch: {p.batchNo} • Stock: {p.stockQty}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 font-bold text-amber-700 dark:text-amber-300">
                    <Clock className="h-3.5 w-3.5" />
                    {p.expiryDate}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* Add / Edit Product Modal */}
      <Modal open={productModalOpen} onClose={() => setProductModalOpen(false)} title={editing ? 'Edit Dairy Product' : 'Add Dairy Product'}>
        <form onSubmit={handleSaveProduct} className="grid gap-3.5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-slate-500">Product Name *</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Category</label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as ProductCategory })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              {(['Milk', 'Curd', 'Paneer', 'Ghee', 'Butter', 'Cheese', 'Buttermilk', 'Cream', 'Flavoured Milk', 'Other'] as ProductCategory[]).map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Unit / Pack Size</label>
            <input value={form.packSize} onChange={(e) => setForm({ ...form, packSize: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Purchase Price (₹)</label>
            <input type="number" value={form.purchasePrice} onChange={(e) => setForm({ ...form, purchasePrice: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Selling Price (₹)</label>
            <input type="number" value={form.sellingPrice} onChange={(e) => setForm({ ...form, sellingPrice: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Opening / Current Stock</label>
            <input type="number" value={form.stockQty} onChange={(e) => setForm({ ...form, stockQty: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">GST Rate (%)</label>
            <select value={form.gstRate} onChange={(e) => setForm({ ...form, gstRate: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              <option value={0}>0% (Fresh Milk)</option>
              <option value={5}>5% (Paneer / Curd)</option>
              <option value={12}>12% (Ghee / Butter / Cheese)</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Batch Number</label>
            <input value={form.batchNo} onChange={(e) => setForm({ ...form, batchNo: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Expiry Date</label>
            <input type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setProductModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold">Cancel</button>
            <button type="submit" className="rounded-xl bg-green-700 px-5 py-2 text-xs font-semibold text-white hover:bg-green-800">Save Product</button>
          </div>
        </form>
      </Modal>

      {/* Stock Adjustment / Wastage / Branch Transfer Modal */}
      <Modal open={adjustModalOpen} onClose={() => setAdjustModalOpen(false)} title="Stock Adjustment / Spoilage / Transfer" maxWidth="max-w-md">
        <form onSubmit={handleAdjustment} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-slate-500">Select Product</label>
            <select value={adjForm.productId} onChange={(e) => setAdjForm({ ...adjForm, productId: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (Curr: {p.stockQty})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Reason</label>
            <select value={adjForm.reason} onChange={(e) => setAdjForm({ ...adjForm, reason: e.target.value as StockMovement['reason'] })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              <option>Wastage / Spoilage</option>
              <option>Branch Transfer</option>
              <option>Physical Adjustment</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Quantity Change (+ to add, - to deduct)</label>
            <input type="number" value={adjForm.changeQty} onChange={(e) => setAdjForm({ ...adjForm, changeQty: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <button type="submit" className="w-full rounded-xl bg-green-700 py-2.5 text-xs font-semibold text-white hover:bg-green-800">
            Log Stock Movement
          </button>
        </form>
      </Modal>
    </div>
  );
};
