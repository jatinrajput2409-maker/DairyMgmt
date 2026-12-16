import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Edit3,
  Radio,
  RotateCcw,
  Trash2,
  UserCheck,
  UserCog,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { useDairy } from '../context/DairyContext';
import { Badge, Card, DataTable, Modal, StatCard, formatINR } from '../components/ui/Common';
import type { Manager } from '../types/erp';

const DESIGNATIONS: Manager['designation'][] = [
  'Center Manager',
  'Branch Manager',
  'Collection Manager',
  'Plant Manager',
  'Operations Manager',
];

export const ManagerOnboardPage: React.FC = () => {
  const {
    activeCompany,
    managers,
    branches,
    selectedBranchId,
    addManager,
    updateManager,
    deleteManager,
    openModule,
  } = useDairy();

  const defaultBranchId =
    selectedBranchId !== 'ALL' && branches.some((b) => b.id === selectedBranchId)
      ? selectedBranchId
      : branches[0]?.id || '';

  const [viewMode, setViewMode] = useState<'list' | 'form'>('list');
  const [editingManager, setEditingManager] = useState<Manager | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Manager | null>(null);
  const [branchFilter, setBranchFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');

  const activeBranchFilter = useMemo(
    () => (branchFilter === 'ALL' || branches.some((b) => b.id === branchFilter) ? branchFilter : 'ALL'),
    [branchFilter, branches]
  );

  const [form, setForm] = useState({
    name: '',
    mobile: '',
    email: '',
    branchId: defaultBranchId,
    designation: 'Center Manager' as Manager['designation'],
    shiftAccess: 'Both' as Manager['shiftAccess'],
    salaryMonthly: 32000,
    aadharLast4: '',
    username: '',
    active: true,
    permissions: {
      farmerOnboard: true,
      milkCollection: true,
      rateSheet: true,
      farmerHistory: true,
    },
  });

  const nextCode = `MGR-${101 + managers.length}`;

  const branchNameById = useMemo(() => {
    const map: Record<string, string> = {};
    branches.forEach((b) => {
      map[b.id] = b.name;
    });
    return map;
  }, [branches]);

  const filteredManagers = useMemo(() => {
    return managers.filter((m) => {
      if (selectedBranchId !== 'ALL' && m.branchId !== selectedBranchId) return false;
      if (activeBranchFilter !== 'ALL' && m.branchId !== activeBranchFilter) return false;
      if (statusFilter === 'ACTIVE' && !m.active) return false;
      if (statusFilter === 'INACTIVE' && m.active) return false;
      return true;
    });
  }, [managers, selectedBranchId, activeBranchFilter, statusFilter]);

  const activeManagersCount = useMemo(() => managers.filter((m) => m.active).length, [managers]);
  const coveredBranchesCount = useMemo(
    () => new Set(managers.filter((m) => m.active).map((m) => m.branchId)).size,
    [managers]
  );
  const totalPayroll = useMemo(
    () => managers.filter((m) => m.active).reduce((s, m) => s + m.salaryMonthly, 0),
    [managers]
  );

  const resetForm = () => {
    setForm({
      name: '',
      mobile: '',
      email: '',
      branchId: defaultBranchId,
      designation: 'Center Manager',
      shiftAccess: 'Both',
      salaryMonthly: 32000,
      aadharLast4: '',
      username: '',
      active: true,
      permissions: {
        farmerOnboard: true,
        milkCollection: true,
        rateSheet: true,
        farmerHistory: true,
      },
    });
  };

  const openAddForm = () => {
    setEditingManager(null);
    resetForm();
    setViewMode('form');
  };

  const openEditForm = (m: Manager) => {
    setEditingManager(m);
    setForm({
      name: m.name,
      mobile: m.mobile,
      email: m.email,
      branchId: m.branchId || defaultBranchId,
      designation: m.designation,
      shiftAccess: m.shiftAccess,
      salaryMonthly: m.salaryMonthly,
      aadharLast4: m.aadharMasked ? m.aadharMasked.slice(-4) : '',
      username: m.username,
      active: m.active,
      permissions: { ...m.permissions },
    });
    setViewMode('form');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = form.name.trim();
    const autoUsername =
      form.username.trim() ||
      trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '');

    const payload = {
      name: trimmedName,
      mobile: form.mobile.trim(),
      email: form.email.trim(),
      branchId: form.branchId || defaultBranchId,
      designation: form.designation,
      shiftAccess: form.shiftAccess,
      salaryMonthly: Number(form.salaryMonthly) || 0,
      aadharMasked: form.aadharLast4.trim()
        ? `XXXX-XXXX-${form.aadharLast4.trim().slice(-4)}`
        : undefined,
      username: autoUsername,
      active: form.active,
      permissions: form.permissions,
    };

    if (editingManager) {
      updateManager(editingManager.id, payload);
    } else {
      addManager(payload);
    }

    setEditingManager(null);
    resetForm();
    setViewMode('list');
  };

  if (viewMode === 'form') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setViewMode('list');
                setEditingManager(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Managers
            </button>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {editingManager ? `Edit Manager (${editingManager.code})` : `Onboard Manager — ${activeCompany.name}`}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="blue">{activeCompany.code}</Badge>
            <Badge variant="green">
              {editingManager ? `ID: ${editingManager.code}` : `New ID: ${nextCode}`}
            </Badge>
          </div>
        </div>

        <Card>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-green-700 dark:text-emerald-400">
                1. Manager Profile & Branch Assignment ({activeCompany.name})
              </p>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Full Name *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Vikram Desai"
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
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="manager@dairy.in"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Designation
                  </label>
                  <select
                    value={form.designation}
                    onChange={(e) =>
                      setForm({ ...form, designation: e.target.value as Manager['designation'] })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    {DESIGNATIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Assigned Branch *
                  </label>
                  <select
                    required
                    value={form.branchId}
                    onChange={(e) => setForm({ ...form, branchId: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Shift Access
                  </label>
                  <select
                    value={form.shiftAccess}
                    onChange={(e) =>
                      setForm({ ...form, shiftAccess: e.target.value as Manager['shiftAccess'] })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="Both">Morning & Evening</option>
                    <option value="Morning">Morning Only</option>
                    <option value="Evening">Evening Only</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Monthly Salary (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.salaryMonthly}
                    onChange={(e) => setForm({ ...form, salaryMonthly: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Login Username / ID
                  </label>
                  <input
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                    placeholder="Auto from name"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Aadhar Last 4 Digits
                  </label>
                  <input
                    maxLength={4}
                    value={form.aadharLast4}
                    onChange={(e) => setForm({ ...form, aadharLast4: e.target.value })}
                    placeholder="e.g. 4521"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3 border-t border-slate-100 pt-5 dark:border-slate-800">
              <p className="text-xs font-bold uppercase tracking-wider text-green-700 dark:text-emerald-400">
                2. Manager Panel Permissions & Status
              </p>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3 text-xs dark:bg-slate-800/70">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Allowed Modules:
                  </span>
                  {(
                    [
                      ['farmerOnboard', 'Farmer Onboard'],
                      ['milkCollection', 'Milk Collection'],
                      ['rateSheet', 'Milk Rate Sheet'],
                      ['farmerHistory', 'Farmer History'],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="inline-flex cursor-pointer items-center gap-1.5 font-medium">
                      <input
                        type="checkbox"
                        checked={form.permissions[key]}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            permissions: { ...form.permissions, [key]: e.target.checked },
                          })
                        }
                      />
                      {label}
                    </label>
                  ))}
                </div>

                <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-green-700 dark:text-emerald-400">
                  <input
                    type="checkbox"
                    checked={form.active}
                    onChange={(e) => setForm({ ...form, active: e.target.checked })}
                  />
                  Active Manager
                </label>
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
                {editingManager ? 'Update Manager' : `Onboard Manager (${nextCode})`}
              </button>
            </div>
          </form>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Active Company Scope Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 via-white to-green-50 p-4 shadow-xs dark:border-emerald-800/70 dark:from-emerald-950/50 dark:via-slate-900 dark:to-slate-900">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-700 text-xs font-extrabold text-white">
            {activeCompany.logoText}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-green-700 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                <Radio className="h-3 w-3 animate-pulse" />
                Set Active Company
              </span>
              <span className="font-mono text-xs font-bold text-green-800 dark:text-emerald-300">
                {activeCompany.code}
              </span>
            </div>
            <p className="mt-0.5 truncate text-sm font-bold text-slate-900 dark:text-white">
              Onboarding & Managing Team for: {activeCompany.name}
            </p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              {activeCompany.city} • {branches.length} Branch(es) available for assignment
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openModule('company_onboard', 'companies')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-green-600 hover:text-green-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Building2 className="h-4 w-4" />
            Switch Company
          </button>
          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-green-800"
          >
            <UserPlus className="h-4 w-4" />
            Onboard Manager
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Managers"
          value={managers.length}
          subtext={activeCompany.name}
          icon={<UserCog className="h-5 w-5" />}
        />
        <StatCard
          label="Active Managers"
          value={activeManagersCount}
          accent="emerald"
          icon={<UserCheck className="h-5 w-5" />}
        />
        <StatCard
          label="Branches Covered"
          value={`${coveredBranchesCount} / ${branches.length}`}
          accent="sky"
          icon={<Building2 className="h-5 w-5" />}
        />
        <StatCard
          label="Monthly Manager Payroll"
          value={formatINR(totalPayroll)}
          accent="amber"
          icon={<Wallet className="h-5 w-5" />}
        />
      </div>

      <Card title={`Onboarded Managers (${activeCompany.name})`}>
        <DataTable
          data={filteredManagers}
          searchKeys={(m) =>
            `${m.code} ${m.name} ${m.mobile} ${m.email} ${m.designation} ${m.username} ${branchNameById[m.branchId] || ''}`
          }
          searchPlaceholder="Search manager ID, name, mobile, username, or branch..."
          exportConfig={{
            filename: `${activeCompany.code.toLowerCase()}-managers`,
            title: `Onboarded Managers — ${activeCompany.name}`,
            headers: ['Code', 'Name', 'Mobile', 'Designation', 'Branch', 'Shift', 'Salary', 'Status'],
            getRows: (rows) =>
              rows.map((r) => [
                r.code,
                r.name,
                r.mobile,
                r.designation,
                branchNameById[r.branchId] || r.branchId,
                r.shiftAccess,
                r.salaryMonthly,
                r.active ? 'Active' : 'Inactive',
              ]),
          }}
          filterSlot={
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={activeBranchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="ALL">All Branches ({branches.length})</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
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
              label: 'Manager ID',
              render: (m) => (
                <span className="font-mono text-xs font-bold text-green-700 dark:text-emerald-400">
                  {m.code}
                </span>
              ),
            },
            {
              key: 'name',
              label: 'Manager',
              render: (m) => (
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{m.name}</p>
                  <p className="text-xs text-slate-500">
                    {m.mobile} {m.email ? `• ${m.email}` : ''}
                  </p>
                </div>
              ),
            },
            {
              key: 'role',
              label: 'Designation & Login',
              render: (m) => (
                <div className="space-y-1 text-xs">
                  <Badge variant="green">{m.designation}</Badge>
                  <p className="font-mono text-[11px] text-slate-400">@{m.username}</p>
                </div>
              ),
            },
            {
              key: 'branch',
              label: 'Branch & Shift',
              render: (m) => (
                <div className="text-xs">
                  <p className="font-medium text-slate-800 dark:text-slate-200">
                    {branchNameById[m.branchId] || 'Main Branch'}
                  </p>
                  <p className="text-[11px] text-slate-400">Shift: {m.shiftAccess}</p>
                </div>
              ),
            },
            {
              key: 'perms',
              label: 'Module Access',
              render: (m) => (
                <div className="flex flex-wrap gap-1">
                  {m.permissions.farmerOnboard && <Badge variant="blue">Farmers</Badge>}
                  {m.permissions.milkCollection && <Badge variant="green">Collection</Badge>}
                  {m.permissions.rateSheet && <Badge variant="amber">Rate Sheet</Badge>}
                  {m.permissions.farmerHistory && <Badge variant="slate">History</Badge>}
                </div>
              ),
            },
            {
              key: 'sal',
              label: 'Salary',
              align: 'right',
              render: (m) => <span className="font-bold">{formatINR(m.salaryMonthly)}</span>,
            },
            {
              key: 'status',
              label: 'Status',
              render: (m) => (
                <button
                  type="button"
                  onClick={() => updateManager(m.id, { active: !m.active })}
                  title={m.active ? 'Click to Deactivate Manager' : 'Click to Activate Manager'}
                  className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-semibold transition-all ${
                    m.active
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'border-slate-200 bg-slate-100 text-slate-600 hover:border-green-500 hover:bg-green-50 hover:text-green-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  <span
                    className={`inline-flex h-4 w-7 items-center rounded-full p-0.5 transition-colors ${
                      m.active ? 'justify-end bg-green-600' : 'justify-start bg-slate-300 dark:bg-slate-600'
                    }`}
                  >
                    <span className="h-3 w-3 rounded-full bg-white shadow-xs" />
                  </span>
                  <span>{m.active ? 'Active' : 'Inactive'}</span>
                </button>
              ),
            },
            {
              key: 'action',
              label: 'Action',
              align: 'right',
              render: (m) => (
                <div className="flex items-center justify-end gap-1">
                  <button
                    type="button"
                    onClick={() => openEditForm(m)}
                    title="Edit Manager"
                    aria-label="Edit Manager"
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-green-600 hover:bg-green-50 hover:text-green-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(m)}
                    title="Delete Manager"
                    aria-label="Delete Manager"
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

      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Remove Manager"
        maxWidth="max-w-sm"
      >
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-sm text-slate-700 dark:text-slate-200">
              Remove <strong>{deleteTarget.name}</strong> ({deleteTarget.code}) from{' '}
              <strong>{activeCompany.name}</strong>?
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
                  deleteManager(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
              >
                Yes, Remove
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
