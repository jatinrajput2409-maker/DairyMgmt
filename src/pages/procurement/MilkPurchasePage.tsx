import React, { useState } from 'react';
import { Plus, Printer } from 'lucide-react';
import { useDairy } from '../../context/DairyContext';
import { Badge, Card, DataTable, Modal, PrintPreviewHeader, formatINR } from '../../components/ui/Common';
import type { MilkPurchase, MilkType } from '../../types/erp';
import { TODAY } from '../../data/mockData';

export const MilkPurchasePage: React.FC = () => {
  const { purchases, addPurchase, branches, selectedBranchId, suppliers } = useDairy();
  const [modalOpen, setModalOpen] = useState(false);
  const [invoiceModal, setInvoiceModal] = useState<MilkPurchase | null>(null);
  const activeSuppliers = suppliers.filter((s) => s.active);

  const [form, setForm] = useState({
    date: TODAY,
    supplierName: activeSuppliers[0]?.name || '',
    supplierType: 'Chilling Center' as MilkPurchase['supplierType'],
    milkType: 'Buffalo' as MilkType,
    quantityL: 250,
    fat: 6.5,
    snf: 8.9,
    ratePerL: 64,
    paidAmount: 16000,
    notes: '',
  });

  const filtered = purchases.filter((p) => selectedBranchId === 'ALL' || p.branchId === selectedBranchId);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const totalAmount = Number((form.quantityL * form.ratePerL).toFixed(2));
    const paymentStatus: MilkPurchase['paymentStatus'] =
      form.paidAmount >= totalAmount ? 'Paid' : form.paidAmount > 0 ? 'Partial' : 'Pending';

    addPurchase({
      ...form,
      totalAmount,
      paymentStatus,
      branchId: selectedBranchId === 'ALL' ? branches[0]?.id || 'br-1' : selectedBranchId,
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Bulk Milk Purchases ({filtered.length})</span>
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800"
        >
          <Plus className="h-4 w-4" />
          New Milk Purchase
        </button>
      </div>

      <Card>
        <DataTable
          data={filtered}
          searchKeys={(p) => `${p.invoiceNo} ${p.supplierName} ${p.supplierType} ${p.milkType}`}
          searchPlaceholder="Search invoice, supplier, or milk type..."
          exportConfig={{
            filename: 'milk-purchases',
            title: 'Bulk Milk Purchases',
            headers: ['Invoice', 'Date', 'Supplier', 'Type', 'Qty (L)', 'FAT/SNF', 'Rate', 'Total', 'Status'],
            getRows: (rows) =>
              rows.map((r) => [r.invoiceNo, r.date, r.supplierName, r.milkType, r.quantityL, `${r.fat}/${r.snf}`, r.ratePerL, r.totalAmount, r.paymentStatus]),
          }}
          columns={[
            {
              key: 'inv',
              label: 'Invoice',
              render: (p) => <span className="font-mono text-xs font-bold text-green-700 dark:text-emerald-400">{p.invoiceNo}</span>,
            },
            {
              key: 'supplier',
              label: 'Supplier',
              render: (p) => (
                <div>
                  <p className="font-semibold">{p.supplierName}</p>
                  <p className="text-xs text-slate-400">
                    {p.supplierType} • {p.date}
                  </p>
                </div>
              ),
            },
            {
              key: 'milk',
              label: 'Milk & Quality',
              render: (p) => (
                <div className="text-xs">
                  <Badge variant="blue">{p.milkType}</Badge>
                  <span className="ml-2 text-slate-500">
                    FAT {p.fat}% / SNF {p.snf}%
                  </span>
                </div>
              ),
            },
            {
              key: 'qty',
              label: 'Qty (L)',
              align: 'right',
              render: (p) => <span className="font-bold">{p.quantityL} L</span>,
            },
            {
              key: 'total',
              label: 'Total Amount',
              align: 'right',
              render: (p) => <span className="font-bold">{formatINR(p.totalAmount)}</span>,
            },
            {
              key: 'status',
              label: 'Payment',
              render: (p) => (
                <Badge variant={p.paymentStatus === 'Paid' ? 'green' : p.paymentStatus === 'Partial' ? 'amber' : 'red'}>
                  {p.paymentStatus}
                </Badge>
              ),
            },
            {
              key: 'act',
              label: 'Invoice',
              align: 'right',
              render: (p) => (
                <button
                  onClick={() => setInvoiceModal(p)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Printer className="h-4 w-4" />
                </button>
              ),
            },
          ]}
        />
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Record Bulk Milk Purchase">
        <form onSubmit={handleCreate} className="grid gap-3.5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-slate-500">Supplier / Chilling Center *</label>
            <div className="mt-1 grid gap-2 sm:grid-cols-2">
              <select
                value={activeSuppliers.some((s) => s.name === form.supplierName) ? form.supplierName : '__CUSTOM__'}
                onChange={(e) => {
                  const sup = activeSuppliers.find((s) => s.name === e.target.value);
                  if (sup) {
                    setForm({
                      ...form,
                      supplierName: sup.name,
                      supplierType:
                        sup.supplierType === 'Feed & Input Vendor'
                          ? 'Chilling Center'
                          : sup.supplierType,
                    });
                  } else {
                    setForm({ ...form, supplierName: '' });
                  }
                }}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                {activeSuppliers.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.code} — {s.name}
                  </option>
                ))}
                <option value="__CUSTOM__">Custom Supplier Name...</option>
              </select>
              <input
                required
                value={form.supplierName}
                onChange={(e) => setForm({ ...form, supplierName: e.target.value })}
                placeholder="Supplier Name"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Supplier Type</label>
            <select
              value={form.supplierType}
              onChange={(e) => setForm({ ...form, supplierType: e.target.value as MilkPurchase['supplierType'] })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option>Chilling Center</option>
              <option>Dairy Co-op</option>
              <option>Farmer Group</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Milk Type</label>
            <select
              value={form.milkType}
              onChange={(e) => setForm({ ...form, milkType: e.target.value as MilkType })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option>Buffalo</option>
              <option>Cow</option>
              <option>Mixed</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Quantity (L)</label>
            <input
              type="number"
              required
              value={form.quantityL}
              onChange={(e) => setForm({ ...form, quantityL: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Purchase Rate (₹/L)</label>
            <input
              type="number"
              step="0.5"
              required
              value={form.ratePerL}
              onChange={(e) => setForm({ ...form, ratePerL: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">FAT %</label>
            <input
              type="number"
              step="0.1"
              value={form.fat}
              onChange={(e) => setForm({ ...form, fat: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Paid Now (₹)</label>
            <input
              type="number"
              value={form.paidAmount}
              onChange={(e) => setForm({ ...form, paidAmount: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div className="sm:col-span-2 flex items-center justify-between rounded-xl bg-emerald-50 p-3 text-xs dark:bg-emerald-950/60">
            <span>Calculated Invoice Total:</span>
            <strong className="text-base text-green-800 dark:text-emerald-300">
              {formatINR(form.quantityL * form.ratePerL)}
            </strong>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold">
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-green-700 px-5 py-2 text-xs font-semibold text-white hover:bg-green-800">
              Save Purchase
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={!!invoiceModal} onClose={() => setInvoiceModal(null)} title="Purchase Invoice">
        {invoiceModal && (
          <div className="space-y-4 text-xs">
            <PrintPreviewHeader title={`Purchase Invoice ${invoiceModal.invoiceNo}`} />
            <div className="rounded-xl border border-slate-200 p-4 space-y-2 dark:border-slate-700">
              <div className="flex justify-between">
                <strong>{invoiceModal.supplierName}</strong>
                <span className="font-mono">{invoiceModal.invoiceNo}</span>
              </div>
              <p className="text-slate-500">
                Date: {invoiceModal.date} • Type: {invoiceModal.milkType} Milk
              </p>
              <div className="border-t border-slate-100 pt-2 flex justify-between dark:border-slate-800">
                <span>
                  {invoiceModal.quantityL} L @ {formatINR(invoiceModal.ratePerL)}/L (FAT {invoiceModal.fat}%)
                </span>
                <strong>{formatINR(invoiceModal.totalAmount)}</strong>
              </div>
              <div className="flex justify-between text-emerald-700">
                <span>Paid</span>
                <span>{formatINR(invoiceModal.paidAmount)}</span>
              </div>
              <div className="flex justify-between text-amber-600 font-bold">
                <span>Balance Due</span>
                <span>{formatINR(Math.max(0, invoiceModal.totalAmount - invoiceModal.paidAmount))}</span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
