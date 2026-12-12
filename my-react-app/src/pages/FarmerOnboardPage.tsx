import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Edit3,
  RotateCcw,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useDairy } from '../context/DairyContext';
import {
  Badge,
  Card,
  DataTable,
  Modal,
  formatINR,
} from '../components/ui/Common';
import type { Farmer, MilkType, Shift } from '../types/erp';

export const FarmerOnboardPage: React.FC = () => {
  const {
    farmers,
    branches,
    selectedBranchId,
    addFarmer,
    updateFarmer,
    deleteFarmer,
  } = useDairy();

  const defaultBranchId =
    selectedBranchId !== 'ALL' ? selectedBranchId : branches[0]?.id || 'br-1';

  const [viewMode, setViewMode] = useState<'list' | 'form'>('list');
  const [editingFarmer, setEditingFarmer] = useState<Farmer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Farmer | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');

  const [form, setForm] = useState({
    name: '',
    mobile: '',
    village: '',
    category: 'Medium' as Farmer['category'],
    milkTypes: ['Cow'] as MilkType[],
    shifts: ['Morning', 'Evening'] as Shift[],
    bankAccount: '',
    ifsc: '',
    aadharLast4: '',
    customRatePerLitre: '',
    branchId: defaultBranchId,
    active: true,
  });

  const nextCode = `FRM-${101 + farmers.length}`;

  const filteredFarmers = useMemo(() => {
    return farmers.filter((f) => {
      if (selectedBranchId !== 'ALL' && f.branchId !== selectedBranchId) return false;
      if (categoryFilter !== 'ALL' && f.category !== categoryFilter) return false;
      if (statusFilter === 'ACTIVE' && !f.active) return false;
      if (statusFilter === 'INACTIVE' && f.active) return false;
      return true;
    });
  }, [farmers, selectedBranchId, categoryFilter, statusFilter]);

  const toggleMilkType = (mt: MilkType) => {
    setForm((prev) => {
      const exists = prev.milkTypes.includes(mt);
      if (exists && prev.milkTypes.length === 1) return prev;
      return {
        ...prev,
        milkTypes: exists
          ? prev.milkTypes.filter((x) => x !== mt)
          : [...prev.milkTypes, mt],
      };
    });
  };

  const toggleShift = (sh: Shift) => {
    setForm((prev) => {
      const exists = prev.shifts.includes(sh);
      if (exists && prev.shifts.length === 1) return prev;
      return {
        ...prev,
        shifts: exists
          ? prev.shifts.filter((x) => x !== sh)
          : [...prev.shifts, sh],
      };
    });
  };

  const resetForm = () => {
    setForm({
      name: '',
      mobile: '',
      village: '',
      category: 'Medium',
      milkTypes: ['Cow'],
      shifts: ['Morning', 'Evening'],
      bankAccount: '',
      ifsc: '',
      aadharLast4: '',
      customRatePerLitre: '',
      branchId: defaultBranchId,
      active: true,
    });
  };

  const openAddPage = () => {
    setEditingFarmer(null);
    resetForm();
    setViewMode('form');
  };

  const openEditPage = (f: Farmer) => {
    setEditingFarmer(f);
    setForm({
      name: f.name,
      mobile: f.mobile,
      village: f.village,
      category: f.category,
      milkTypes: f.milkTypes,
      shifts: f.shifts || ['Morning', 'Evening'],
      bankAccount: f.bankAccount,
      ifsc: f.ifsc,
      aadharLast4: f.aadharMasked ? f.aadharMasked.slice(-4) : '',
      customRatePerLitre: f.customRatePerLitre ? String(f.customRatePerLitre) : '',
      branchId: f.branchId,
      active: f.active,
    });
    setViewMode('form');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name.trim(),
      mobile: form.mobile.trim(),
      village: form.village.trim(),
      category: form.category,
      milkTypes: form.milkTypes,
      shifts: form.shifts,
      bankAccount: form.bankAccount.trim() || 'XXXX-XXXX-0000',
      ifsc: form.ifsc.trim().toUpperCase() || 'SBIN0001001',
      aadharMasked: form.aadharLast4.trim()
        ? `XXXX-XXXX-${form.aadharLast4.trim().slice(-4)}`
        : undefined,
      customRatePerLitre: form.customRatePerLitre
        ? Number(form.customRatePerLitre)
        : undefined,
      active: form.active,
      branchId: form.branchId,
    };

    if (editingFarmer) {
      updateFarmer(editingFarmer.id, payload);
    } else {
      addFarmer(payload);
    }
    setEditingFarmer(null);
    resetForm();
    setViewMode('list');
  };

  // Dedicated Add / Edit Farmer Page
  if (viewMode === 'form') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setViewMode('list');
                setEditingFarmer(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Farmers
            </button>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {editingFarmer ? `Edit Farmer (${editingFarmer.code})` : 'Add New Farmer'}
            </h2>
          </div>
          <Badge variant="green">
            {editingFarmer ? `ID: ${editingFarmer.code}` : `New ID: ${nextCode}`}
          </Badge>
        </div>

        <Card>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Section 1: Basic Info */}
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-green-700 dark:text-emerald-400">
                1. Basic Details
              </p>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Farmer Full Name *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Sureshbhai Patel"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Mobile Number *
                  </label>
                  <input
                    required
                    type="tel"
                    value={form.mobile}
                    onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                    placeholder="10-digit mobile"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Village / Address *
                  </label>
                  <input
                    required
                    value={form.village}
                    onChange={(e) => setForm({ ...form, village: e.target.value })}
                    placeholder="e.g. Anand / Boriavi"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Farmer Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as Farmer['category'] })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="Small">Small</option>
                    <option value="Medium">Medium</option>
                    <option value="Commercial">Commercial</option>
                    <option value="Co-op Member">Co-op Member</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3 text-xs dark:bg-slate-800/70">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Milk Type:
                  </span>
                  {(['Cow', 'Buffalo'] as MilkType[]).map((mt) => (
                    <label key={mt} className="inline-flex cursor-pointer items-center gap-1.5 font-medium">
                      <input
                        type="checkbox"
                        checked={form.milkTypes.includes(mt)}
                        onChange={() => toggleMilkType(mt)}
                      />
                      {mt} Milk
                    </label>
                  ))}
                  <span className="ml-2 font-semibold text-slate-600 dark:text-slate-300">
                    Shift:
                  </span>
                  {(['Morning', 'Evening'] as Shift[]).map((sh) => (
                    <label key={sh} className="inline-flex cursor-pointer items-center gap-1.5 font-medium">
                      <input
                        type="checkbox"
                        checked={form.shifts.includes(sh)}
                        onChange={() => toggleShift(sh)}
                      />
                      {sh}
                    </label>
                  ))}
                </div>
                <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-green-700 dark:text-emerald-400">
                  <input
                    type="checkbox"
                    checked={form.active}
                    onChange={(e) => setForm({ ...form, active: e.target.checked })}
                  />
                  Active Supplier
                </label>
              </div>
            </div>

            {/* Section 2: Bank & Rate Details */}
            <div className="space-y-3 border-t border-slate-100 pt-5 dark:border-slate-800">
              <p className="text-xs font-bold uppercase tracking-wider text-green-700 dark:text-emerald-400">
                2. Bank & Rate Details
              </p>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Bank Account No.
                  </label>
                  <input
                    value={form.bankAccount}
                    onChange={(e) => setForm({ ...form, bankAccount: e.target.value })}
                    placeholder="XXXX-XXXX-4821"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    IFSC Code
                  </label>
                  <input
                    value={form.ifsc}
                    onChange={(e) => setForm({ ...form, ifsc: e.target.value })}
                    placeholder="SBIN0001420"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm uppercase dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Aadhar Last 4 Digits
                  </label>
                  <input
                    maxLength={4}
                    value={form.aadharLast4}
                    onChange={(e) => setForm({ ...form, aadharLast4: e.target.value })}
                    placeholder="e.g. 9102"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Fixed Rate ₹/L (Optional)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={form.customRatePerLitre}
                    onChange={(e) => setForm({ ...form, customRatePerLitre: e.target.value })}
                    placeholder="Auto FAT/LR"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Branch
                  </label>
                  <select
                    value={form.branchId}
                    onChange={(e) => setForm({ ...form, branchId: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-6 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-green-800"
              >
                <CheckCircle2 className="h-4 w-4" />
                {editingFarmer ? 'Update Farmer' : `Save Farmer (${nextCode})`}
              </button>
            </div>
          </form>
        </Card>
      </div>
    );
  }

  // Main Farmers List Table View
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Onboarded Farmers
          </h2>
          <Badge variant="green">{filteredFarmers.length} Total</Badge>
        </div>

        <button
          type="button"
          onClick={openAddPage}
          className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-green-800"
        >
          <UserPlus className="h-4 w-4" />
          Add Farmer
        </button>
      </div>

      <Card>
        <DataTable
          data={filteredFarmers}
          searchKeys={(f) => `${f.code} ${f.name} ${f.mobile} ${f.village} ${f.category}`}
          searchPlaceholder="Search farmer ID, name, mobile, or village..."
          exportConfig={{
            filename: 'onboarded-farmers',
            title: 'Onboarded Farmers',
            headers: ['Farmer ID', 'Name', 'Mobile', 'Village', 'Category', 'Milk Type', 'Bank Account', 'IFSC', 'Status'],
            getRows: (rows) =>
              rows.map((r) => [
                r.code,
                r.name,
                r.mobile,
                r.village,
                r.category,
                r.milkTypes.join('/'),
                r.bankAccount,
                r.ifsc,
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
                <span className="font-mono text-xs font-bold text-green-700 dark:text-emerald-400">
                  {f.code}
                </span>
              ),
            },
            {
              key: 'name',
              label: 'Farmer Name',
              render: (f) => (
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{f.name}</p>
                  <p className="text-xs text-slate-500">{f.mobile}</p>
                </div>
              ),
            },
            {
              key: 'village',
              label: 'Village',
              render: (f) => <span className="text-xs font-medium">{f.village}</span>,
            },
            {
              key: 'category',
              label: 'Category',
              render: (f) => <span className="text-xs">{f.category}</span>,
            },
            {
              key: 'milk',
              label: 'Milk / Shift',
              render: (f) => (
                <div className="space-y-1">
                  <div className="flex flex-wrap gap-1">
                    {f.milkTypes.map((m) => (
                      <Badge key={m} variant={m === 'Buffalo' ? 'blue' : 'green'}>
                        {m}
                      </Badge>
                    ))}
                  </div>
                  <p className="text-[11px] text-slate-400">
                    {(f.shifts || ['Morning', 'Evening']).join(' & ')}
                  </p>
                </div>
              ),
            },
            {
              key: 'bank',
              label: 'Bank / IFSC',
              render: (f) => (
                <div className="text-xs">
                  <p className="font-mono">{f.bankAccount}</p>
                  <p className="text-[11px] text-slate-400">{f.ifsc}</p>
                </div>
              ),
            },
            {
              key: 'rate',
              label: 'Rate',
              render: (f) =>
                f.customRatePerLitre ? (
                  <span className="text-xs font-bold text-amber-600">
                    {formatINR(f.customRatePerLitre)}/L
                  </span>
                ) : (
                  <span className="text-xs text-slate-500">Auto FAT/LR</span>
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
              key: 'action',
              label: 'Action',
              align: 'right',
              render: (f) => (
                <div className="flex items-center justify-end gap-1">
                  <button
                    type="button"
                    onClick={() => openEditPage(f)}
                    title="Edit Farmer"
                    aria-label="Edit Farmer"
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-green-600 hover:bg-green-50 hover:text-green-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(f)}
                    title="Delete Farmer"
                    aria-label="Delete Farmer"
                    className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ),
            },
          ]}
        />
      </Card>

      {/* Delete Confirmation Modal */}
      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete Farmer"
        maxWidth="max-w-sm"
      >
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-sm text-slate-700 dark:text-slate-200">
              Remove <strong>{deleteTarget.name}</strong> ({deleteTarget.code}) from farmers list?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteFarmer(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
