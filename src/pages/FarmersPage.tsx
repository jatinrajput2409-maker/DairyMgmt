import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  FileText,
  Plus,
  Trash2,
  Upload,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { useDairy } from '../context/DairyContext';
import { Badge, Card, DataTable, Modal, PrintPreviewHeader, formatINR } from '../components/ui/Common';
import type { Farmer, MilkType } from '../types/erp';
import { TODAY } from '../data/mockData';

export const FarmersPage: React.FC = () => {
  const {
    farmers,
    branches,
    selectedBranchId,
    collections,
    payments,
    addFarmer,
    updateFarmer,
    deleteFarmer,
    addPayment,
    notify,
  } = useDairy();

  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Farmer | null>(null);
  const [ledgerFarmer, setLedgerFarmer] = useState<Farmer | null>(null);
  const [payFarmer, setPayFarmer] = useState<Farmer | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMode, setPayMode] = useState<'Cash' | 'UPI' | 'Bank'>('Bank');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    name: '',
    mobile: '',
    village: '',
    category: 'Medium' as Farmer['category'],
    milkTypes: ['Cow'] as MilkType[],
    bankAccount: '',
    ifsc: '',
    aadharMasked: '',
    customRatePerLitre: '',
    active: true,
    branchId: branches[0]?.id || 'br-1',
  });

  const filteredFarmers = useMemo(() => {
    return farmers.filter((f) => {
      if (selectedBranchId !== 'ALL' && f.branchId !== selectedBranchId) return false;
      if (categoryFilter !== 'ALL' && f.category !== categoryFilter) return false;
      if (statusFilter === 'ACTIVE' && !f.active) return false;
      if (statusFilter === 'INACTIVE' && f.active) return false;
      return true;
    });
  }, [farmers, selectedBranchId, categoryFilter, statusFilter]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: '',
      mobile: '',
      village: '',
      category: 'Medium',
      milkTypes: ['Cow'],
      bankAccount: '',
      ifsc: '',
      aadharMasked: '',
      customRatePerLitre: '',
      active: true,
      branchId: selectedBranchId === 'ALL' ? branches[0]?.id || 'br-1' : selectedBranchId,
    });
    setFormOpen(true);
  };

  const openEdit = (f: Farmer) => {
    setEditing(f);
    setForm({
      name: f.name,
      mobile: f.mobile,
      village: f.village,
      category: f.category,
      milkTypes: f.milkTypes,
      bankAccount: f.bankAccount,
      ifsc: f.ifsc,
      aadharMasked: f.aadharMasked || '',
      customRatePerLitre: f.customRatePerLitre ? String(f.customRatePerLitre) : '',
      active: f.active,
      branchId: f.branchId,
    });
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name,
      mobile: form.mobile,
      village: form.village,
      category: form.category,
      milkTypes: form.milkTypes,
      bankAccount: form.bankAccount || 'XXXX-XXXX-0000',
      ifsc: form.ifsc.toUpperCase(),
      aadharMasked: form.aadharMasked ? `XXXX-XXXX-${form.aadharMasked.slice(-4)}` : undefined,
      customRatePerLitre: form.customRatePerLitre ? Number(form.customRatePerLitre) : undefined,
      active: form.active,
      branchId: form.branchId,
    };
    if (editing) {
      updateFarmer(editing.id, payload);
    } else {
      addFarmer(payload);
    }
    setFormOpen(false);
  };

  const handleCsvImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const lines = text.split(/\r?\n/).filter(Boolean).slice(1);
      let count = 0;
      lines.forEach((line) => {
        const [name, mobile, village] = line.split(',').map((s) => s.replace(/^"|"$/g, '').trim());
        if (name && mobile) {
          addFarmer({
            name,
            mobile,
            village: village || 'Local',
            category: 'Small',
            milkTypes: ['Cow'],
            bankAccount: 'XXXX-XXXX-1111',
            ifsc: 'SBIN0001001',
            active: true,
            branchId: branches[0]?.id || 'br-1',
          });
          count++;
        }
      });
      notify('Farmer CSV Imported', `${count} farmer(s) imported into directory.`, count > 0 ? 'success' : 'info');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSettlePayout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payFarmer) return;
    const amt = Number(payAmount);
    if (!amt || amt <= 0) return;
    addPayment({
      partyType: 'Farmer',
      partyId: payFarmer.id,
      partyName: payFarmer.name,
      date: TODAY,
      direction: 'Outflow',
      amount: amt,
      mode: payMode,
      paymentType: amt >= payFarmer.pendingBalance ? 'Settlement' : 'Partial',
      reference: `FRM-PAY-${Date.now().toString().slice(-4)}`,
      branchId: payFarmer.branchId,
    });
    setPayFarmer(null);
    setPayAmount('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Farmer Directory ({filteredFarmers.length})</span>
        <div className="flex flex-wrap items-center gap-2">
          <input ref={fileInputRef} type="file" accept=".csv" onChange={handleCsvImport} className="hidden" />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Upload className="h-3.5 w-3.5" />
            Import CSV
          </button>
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-green-800"
          >
            <UserPlus className="h-4 w-4" />
            Add Farmer
          </button>
        </div>
      </div>

      <Card>
        <DataTable
          data={filteredFarmers}
          searchKeys={(f) => `${f.code} ${f.name} ${f.mobile} ${f.village} ${f.category}`}
          searchPlaceholder="Search farmer ID, name, mobile, or village..."
          exportConfig={{
            filename: 'farmers-directory',
            title: 'Farmers Directory',
            headers: ['Code', 'Name', 'Mobile', 'Village', 'Category', 'Supplied (L)', 'Pending Payout (INR)', 'Status'],
            getRows: (rows) =>
              rows.map((r) => [
                r.code,
                r.name,
                r.mobile,
                r.village,
                r.category,
                r.totalSuppliedL,
                r.pendingBalance,
                r.active ? 'Active' : 'Inactive',
              ]),
          }}
          filterSlot={
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="ALL">All Categories</option>
                <option value="Commercial">Commercial</option>
                <option value="Co-op Member">Co-op Member</option>
                <option value="Medium">Medium</option>
                <option value="Small">Small</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="ALL">All Status</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>
          }
          columns={[
            {
              key: 'code',
              label: 'Farmer ID',
              render: (f) => (
                <div>
                  <span className="font-mono text-xs font-bold text-green-700 dark:text-emerald-400">{f.code}</span>
                  <p className="text-[11px] text-slate-400">{f.category}</p>
                </div>
              ),
            },
            {
              key: 'name',
              label: 'Farmer & Village',
              render: (f) => (
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{f.name}</p>
                  <p className="text-xs text-slate-500">
                    {f.mobile} • {f.village}
                  </p>
                </div>
              ),
            },
            {
              key: 'milk',
              label: 'Milk & Rate',
              render: (f) => (
                <div className="space-y-1">
                  <div className="flex gap-1">
                    {f.milkTypes.map((m) => (
                      <Badge key={m} variant={m === 'Buffalo' ? 'blue' : 'green'}>
                        {m}
                      </Badge>
                    ))}
                  </div>
                  {f.customRatePerLitre && (
                    <p className="text-[11px] font-medium text-amber-600">Fixed: {formatINR(f.customRatePerLitre)}/L</p>
                  )}
                </div>
              ),
            },
            {
              key: 'bank',
              label: 'Bank / KYC',
              render: (f) => (
                <div className="text-xs">
                  <p className="font-mono">{f.bankAccount}</p>
                  <p className="text-slate-400">IFSC: {f.ifsc}</p>
                </div>
              ),
            },
            {
              key: 'supplied',
              label: 'Total Supplied',
              align: 'right',
              render: (f) => <span className="font-semibold">{f.totalSuppliedL.toLocaleString('en-IN')} L</span>,
            },
            {
              key: 'pending',
              label: 'Pending Payout',
              align: 'right',
              render: (f) => (
                <span className={`font-bold ${f.pendingBalance > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600'}`}>
                  {formatINR(f.pendingBalance)}
                </span>
              ),
            },
            {
              key: 'status',
              label: 'Status',
              render: (f) => (
                <button
                  type="button"
                  onClick={() => updateFarmer(f.id, { active: !f.active })}
                  title={f.active ? 'Click to Deactivate Farmer' : 'Click to Activate Farmer'}
                  className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-semibold transition-all ${
                    f.active
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'border-slate-200 bg-slate-100 text-slate-600 hover:border-green-500 hover:bg-green-50 hover:text-green-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  <span
                    className={`inline-flex h-4 w-7 items-center rounded-full p-0.5 transition-colors ${
                      f.active ? 'justify-end bg-green-600' : 'justify-start bg-slate-300 dark:bg-slate-600'
                    }`}
                  >
                    <span className="h-3 w-3 rounded-full bg-white shadow-xs" />
                  </span>
                  <span>{f.active ? 'Active' : 'Inactive'}</span>
                </button>
              ),
            },
            {
              key: 'actions',
              label: 'Actions',
              align: 'right',
              render: (f) => (
                <div className="flex items-center justify-end gap-1">
                  <button
                    onClick={() => setLedgerFarmer(f)}
                    title="Ledger & Receipt"
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-green-700 dark:hover:bg-slate-800"
                  >
                    <FileText className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => {
                      setPayFarmer(f);
                      setPayAmount(String(f.pendingBalance || 1000));
                    }}
                    title="Pay Farmer"
                    className="rounded-lg p-1.5 text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950"
                  >
                    <Wallet className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => openEdit(f)}
                    title="Edit"
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => deleteFarmer(f.id)}
                    title="Delete"
                    className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ),
            },
          ]}
        />
      </Card>

      {/* Add / Edit Farmer Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit Farmer (${editing.code})` : 'Register New Farmer'}
        subtitle="Aadhar numbers are masked automatically for privacy compliance."
      >
        <form onSubmit={handleSave} className="grid gap-3.5 sm:grid-cols-2">
          <div>
            <label className="text-xs font-medium text-slate-500">Farmer Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Mobile Number *</label>
            <input
              required
              value={form.mobile}
              onChange={(e) => setForm({ ...form, mobile: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Village / Address *</label>
            <input
              required
              value={form.village}
              onChange={(e) => setForm({ ...form, village: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value as Farmer['category'] })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option>Small</option>
              <option>Medium</option>
              <option>Commercial</option>
              <option>Co-op Member</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Bank Account No.</label>
            <input
              value={form.bankAccount}
              onChange={(e) => setForm({ ...form, bankAccount: e.target.value })}
              placeholder="e.g. XXXX-XXXX-4821"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">IFSC Code</label>
            <input
              value={form.ifsc}
              onChange={(e) => setForm({ ...form, ifsc: e.target.value })}
              placeholder="SBIN0001420"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm uppercase dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Aadhar (Optional — Stored Masked)</label>
            <input
              value={form.aadharMasked}
              onChange={(e) => setForm({ ...form, aadharMasked: e.target.value })}
              placeholder="Last 4 digits only if needed"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Custom Fixed Rate ₹/L (Optional)</label>
            <input
              type="number"
              step="0.5"
              value={form.customRatePerLitre}
              onChange={(e) => setForm({ ...form, customRatePerLitre: e.target.value })}
              placeholder="Leave blank for FAT/SNF rate"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div className="sm:col-span-2 flex items-center justify-between rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
            <div className="flex items-center gap-3 text-xs font-medium">
              <span>Milk Supplied:</span>
              {(['Cow', 'Buffalo'] as MilkType[]).map((mt) => {
                const checked = form.milkTypes.includes(mt);
                return (
                  <label key={mt} className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setForm((prev) => ({
                          ...prev,
                          milkTypes: checked
                            ? prev.milkTypes.filter((x) => x !== mt)
                            : [...prev.milkTypes, mt],
                        }))
                      }
                    />
                    {mt}
                  </label>
                );
              })}
            </div>
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
              />
              Active Supplier
            </label>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-5 py-2 text-xs font-semibold text-white hover:bg-green-800"
            >
              <Plus className="h-4 w-4" />
              {editing ? 'Update Farmer' : 'Save Farmer'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Farmer Ledger & Receipt Modal */}
      <Modal
        open={!!ledgerFarmer}
        onClose={() => setLedgerFarmer(null)}
        title={ledgerFarmer ? `Farmer Ledger — ${ledgerFarmer.name} (${ledgerFarmer.code})` : ''}
        maxWidth="max-w-2xl"
      >
        {ledgerFarmer && (
          <div className="space-y-4">
            <PrintPreviewHeader title="Farmer Supply & Payment Statement" />
            <div className="grid grid-cols-3 gap-3 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800">
              <div>
                <p className="text-slate-400">Village / Mobile</p>
                <p className="font-semibold">
                  {ledgerFarmer.village} • {ledgerFarmer.mobile}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Total Milk Supplied</p>
                <p className="font-bold text-green-700 dark:text-emerald-400">{ledgerFarmer.totalSuppliedL} L</p>
              </div>
              <div>
                <p className="text-slate-400">Pending Balance</p>
                <p className="font-bold text-amber-600">{formatINR(ledgerFarmer.pendingBalance)}</p>
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-xs font-bold uppercase text-slate-400">Collection History</h4>
              <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-xs">
                  <thead className="bg-green-700 text-white dark:bg-emerald-800 dark:text-white">
                    <tr>
                      <th className="px-3 py-2 text-left">Receipt</th>
                      <th className="px-3 py-2 text-left">Date / Shift</th>
                      <th className="px-3 py-2 text-right">Qty</th>
                      <th className="px-3 py-2 text-right">FAT/SNF</th>
                      <th className="px-3 py-2 text-right">Credit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {collections
                      .filter((c) => c.farmerId === ledgerFarmer.id)
                      .map((c) => (
                        <tr key={c.id}>
                          <td className="px-3 py-2 font-mono">{c.receiptNo}</td>
                          <td className="px-3 py-2">
                            {c.date} ({c.shift})
                          </td>
                          <td className="px-3 py-2 text-right">{c.quantityL} L</td>
                          <td className="px-3 py-2 text-right">
                            {c.fat}% / {c.snf}%
                          </td>
                          <td className="px-3 py-2 text-right font-semibold text-emerald-700">
                            {formatINR(c.totalAmount)}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-xs font-bold uppercase text-slate-400">Payment Payouts</h4>
              <div className="space-y-1.5">
                {payments
                  .filter((p) => p.partyType === 'Farmer' && p.partyId === ledgerFarmer.id)
                  .map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-xs dark:border-slate-800"
                    >
                      <span>
                        <strong className="font-mono">{p.voucherNo}</strong> • {p.date} • {p.mode} ({p.paymentType})
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white">- {formatINR(p.amount)}</span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Quick Farmer Payout Modal */}
      <Modal
        open={!!payFarmer}
        onClose={() => setPayFarmer(null)}
        title={payFarmer ? `Record Farmer Payment — ${payFarmer.name}` : ''}
        maxWidth="max-w-md"
      >
        {payFarmer && (
          <form onSubmit={handleSettlePayout} className="space-y-4">
            <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
              Pending Farmer Balance: <strong>{formatINR(payFarmer.pendingBalance)}</strong>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Payout Amount (₹)</label>
              <input
                type="number"
                required
                min="1"
                step="0.01"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Payment Mode</label>
              <select
                value={payMode}
                onChange={(e) => setPayMode(e.target.value as 'Cash' | 'UPI' | 'Bank')}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="Bank">Bank Transfer (NEFT/IMPS)</option>
                <option value="UPI">UPI</option>
                <option value="Cash">Cash</option>
              </select>
            </div>
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-green-700 py-2.5 text-xs font-semibold text-white hover:bg-green-800"
            >
              <CheckCircle2 className="h-4 w-4" />
              Confirm Payment & Generate Voucher
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
};
