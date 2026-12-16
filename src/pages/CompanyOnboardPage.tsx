import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Edit3,
  Power,
  Radio,
  RotateCcw,
  UserCog,
} from 'lucide-react';
import { useDairy } from '../context/DairyContext';
import { Badge, Card, DataTable, StatCard } from '../components/ui/Common';
import type { BusinessProfile, Company } from '../types/erp';

export const CompanyOnboardPage: React.FC = () => {
  const {
    companies,
    activeCompany,
    allBranches,
    allManagers,
    addCompany,
    updateCompany,
    toggleCompanyActiveStatus,
    setActiveCompany,
    openModule,
  } = useDairy();

  const [viewMode, setViewMode] = useState<'list' | 'form'>('list');
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');

  const [form, setForm] = useState({
    name: '',
    ownerName: '',
    phone: '',
    email: '',
    city: '',
    address: '',
    gstNumber: '',
    businessType: 'Multi-Branch Dairy' as BusinessProfile['businessType'],
    plan: 'Professional' as BusinessProfile['plan'],
    logoText: '',
    active: true,
    setAsActiveNow: false,
  });

  const nextCode = `CMP-${101 + companies.length}`;

  const filteredCompanies = useMemo(() => {
    return companies.filter((c) => {
      if (statusFilter === 'ACTIVE' && !c.active) return false;
      if (statusFilter === 'INACTIVE' && c.active) return false;
      return true;
    });
  }, [companies, statusFilter]);

  const activeCount = useMemo(() => companies.filter((c) => c.active).length, [companies]);
  const inactiveCount = useMemo(() => companies.filter((c) => !c.active).length, [companies]);

  const getCompanyBranchCount = (companyId: string) =>
    allBranches.filter((b) => (b.companyId || 'comp-1') === companyId).length;

  const getCompanyManagerCount = (companyId: string) =>
    allManagers.filter((m) => m.companyId === companyId).length;

  const resetForm = () => {
    setForm({
      name: '',
      ownerName: '',
      phone: '',
      email: '',
      city: '',
      address: '',
      gstNumber: '',
      businessType: 'Multi-Branch Dairy',
      plan: 'Professional',
      logoText: '',
      active: true,
      setAsActiveNow: false,
    });
  };

  const openAddForm = () => {
    setEditingCompany(null);
    resetForm();
    setViewMode('form');
  };

  const openEditForm = (c: Company) => {
    setEditingCompany(c);
    setForm({
      name: c.name,
      ownerName: c.ownerName,
      phone: c.phone,
      email: c.email,
      city: c.city,
      address: c.address,
      gstNumber: c.gstNumber,
      businessType: c.businessType,
      plan: c.plan,
      logoText: c.logoText,
      active: c.active,
      setAsActiveNow: c.setActive,
    });
    setViewMode('form');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = form.name.trim();
    const monogram =
      form.logoText.trim().toUpperCase() ||
      trimmedName
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0] || '')
        .join('')
        .toUpperCase() ||
      'CO';

    const payload = {
      name: trimmedName,
      ownerName: form.ownerName.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      city: form.city.trim(),
      address: form.address.trim() || form.city.trim(),
      gstNumber: form.gstNumber.trim().toUpperCase(),
      businessType: form.businessType,
      plan: form.plan,
      logoText: monogram.slice(0, 3),
      active: form.active,
    };

    if (editingCompany) {
      updateCompany(editingCompany.id, payload);
      if (form.setAsActiveNow && payload.active && !editingCompany.setActive) {
        setActiveCompany(editingCompany.id);
      }
    } else {
      addCompany(payload, form.setAsActiveNow && payload.active);
    }

    setEditingCompany(null);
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
                setEditingCompany(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Companies
            </button>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {editingCompany ? `Edit Company (${editingCompany.code})` : 'Onboard New Company'}
            </h2>
          </div>
          <Badge variant="green">
            {editingCompany ? `ID: ${editingCompany.code}` : `New ID: ${nextCode}`}
          </Badge>
        </div>

        <Card>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-green-700 dark:text-emerald-400">
                1. Company Profile & Registration
              </p>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Company Name *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Saraswati Dairy Pvt. Ltd."
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Owner / Director Name *
                  </label>
                  <input
                    required
                    value={form.ownerName}
                    onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                    placeholder="e.g. Rameshwar Patel"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Phone Number *
                  </label>
                  <input
                    required
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+91 98250 00000"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Work Email *
                  </label>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="admin@companydairy.in"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    City & State *
                  </label>
                  <input
                    required
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="e.g. Anand, GJ"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    GSTIN
                  </label>
                  <input
                    value={form.gstNumber}
                    onChange={(e) => setForm({ ...form, gstNumber: e.target.value })}
                    placeholder="24AABCG8921K1Z5"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm uppercase outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Registered Address
                  </label>
                  <input
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="Plot / Dairy Complex / Street / Pin"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Logo Monogram (2-3 chars)
                  </label>
                  <input
                    maxLength={3}
                    value={form.logoText}
                    onChange={(e) => setForm({ ...form, logoText: e.target.value.toUpperCase() })}
                    placeholder="SD"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm uppercase outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3 border-t border-slate-100 pt-5 dark:border-slate-800">
              <p className="text-xs font-bold uppercase tracking-wider text-green-700 dark:text-emerald-400">
                2. Business Type, Plan & Dual Status Controls
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Business Type
                  </label>
                  <select
                    value={form.businessType}
                    onChange={(e) =>
                      setForm({ ...form, businessType: e.target.value as BusinessProfile['businessType'] })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option>Multi-Branch Dairy</option>
                    <option>Collection Center</option>
                    <option>Dairy Farm</option>
                    <option>Milk Processing</option>
                    <option>Dairy Shop</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Subscription Plan
                  </label>
                  <select
                    value={form.plan}
                    onChange={(e) => setForm({ ...form, plan: e.target.value as BusinessProfile['plan'] })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option>Free Trial</option>
                    <option>Basic</option>
                    <option>Professional</option>
                    <option>Enterprise</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-3 pt-2 sm:grid-cols-2">
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700 dark:bg-slate-800/70">
                  <input
                    type="checkbox"
                    checked={form.active}
                    disabled={!!editingCompany?.setActive}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        active: e.target.checked,
                        setAsActiveNow: e.target.checked ? form.setAsActiveNow : false,
                      })
                    }
                    className="mt-0.5"
                  />
                  <div className="text-xs">
                    <p className="font-bold text-slate-900 dark:text-white">
                      Status 1: Company Active
                    </p>
                    <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                      Enable or disable this company. Only Active companies can be selected as Set Active.
                    </p>
                  </div>
                </label>

                <label
                  className={`flex items-start gap-3 rounded-xl border p-3.5 ${
                    form.active
                      ? 'cursor-pointer border-emerald-200 bg-emerald-50/60 dark:border-emerald-800 dark:bg-emerald-950/30'
                      : 'cursor-not-allowed border-slate-200 bg-slate-100 opacity-60 dark:border-slate-800 dark:bg-slate-900'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={form.setAsActiveNow}
                    disabled={!form.active || !!editingCompany?.setActive}
                    onChange={(e) => setForm({ ...form, setAsActiveNow: e.target.checked })}
                    className="mt-0.5"
                  />
                  <div className="text-xs">
                    <p className="font-bold text-green-900 dark:text-emerald-300">
                      Status 2: Set Active for System
                    </p>
                    <p className="mt-0.5 text-slate-600 dark:text-slate-400">
                      Run the entire ERP (Manager Onboard, Farmers, Milk Collection, POS) for this company.
                    </p>
                  </div>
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
                {editingCompany ? 'Update Company' : `Save Company (${nextCode})`}
              </button>
            </div>
          </form>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Currently Set Active System Company Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 via-white to-green-50 p-4 shadow-xs dark:border-emerald-800/70 dark:from-emerald-950/50 dark:via-slate-900 dark:to-slate-900">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-green-700 text-sm font-extrabold text-white shadow-xs">
            {activeCompany.logoText}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-green-700 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                <Radio className="h-3 w-3 animate-pulse" />
                Set Active System Company
              </span>
              <span className="font-mono text-xs font-bold text-green-800 dark:text-emerald-300">
                {activeCompany.code}
              </span>
            </div>
            <p className="mt-1 truncate text-base font-bold text-slate-900 dark:text-white">
              {activeCompany.name}
            </p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              {activeCompany.ownerName} • {activeCompany.city} • {getCompanyBranchCount(activeCompany.id)} Branches •{' '}
              {getCompanyManagerCount(activeCompany.id)} Managers — Entire ERP is running for this company.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openModule('manager_onboard', 'managers')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-green-700 bg-white px-3.5 py-2 text-xs font-bold text-green-800 hover:bg-green-50 dark:border-emerald-700 dark:bg-slate-800 dark:text-emerald-300"
          >
            <UserCog className="h-4 w-4" />
            Onboard Manager ({getCompanyManagerCount(activeCompany.id)})
          </button>
          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-green-800"
          >
            <Building2 className="h-4 w-4" />
            Add Company
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Companies"
          value={companies.length}
          icon={<Building2 className="h-5 w-5" />}
        />
        <StatCard
          label="Active Companies"
          value={activeCount}
          accent="emerald"
          icon={<CheckCircle2 className="h-5 w-5" />}
        />
        <StatCard
          label="Inactive Companies"
          value={inactiveCount}
          accent="amber"
          icon={<Power className="h-5 w-5" />}
        />
        <StatCard
          label="Current Set Active"
          value={activeCompany.code}
          subtext={activeCompany.name}
          accent="sky"
          icon={<Radio className="h-5 w-5" />}
        />
      </div>

      <Card
        title="Onboarded Companies"
        subtitle="Manage Status 1 (Active / Inactive) and Status 2 (Set Active for entire ERP system)"
      >
        <DataTable
          data={filteredCompanies}
          searchKeys={(c) => `${c.code} ${c.name} ${c.ownerName} ${c.city} ${c.gstNumber}`}
          searchPlaceholder="Search company code, name, owner, city, or GST..."
          exportConfig={{
            filename: 'onboarded-companies',
            title: 'Onboarded Companies',
            headers: ['Code', 'Company Name', 'Owner', 'City', 'Type', 'Plan', 'Company Status', 'Set Active Status'],
            getRows: (rows) =>
              rows.map((r) => [
                r.code,
                r.name,
                r.ownerName,
                r.city,
                r.businessType,
                r.plan,
                r.active ? 'Active' : 'Inactive',
                r.setActive ? 'Set Active' : 'Standby',
              ]),
          }}
          filterSlot={
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="ALL">All Status ({companies.length})</option>
              <option value="ACTIVE">Active Only ({activeCount})</option>
              <option value="INACTIVE">Inactive Only ({inactiveCount})</option>
            </select>
          }
          columns={[
            {
              key: 'code',
              label: 'Company ID',
              render: (c) => (
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-green-100 text-[11px] font-extrabold text-green-800 dark:bg-emerald-950 dark:text-emerald-300">
                    {c.logoText}
                  </span>
                  <span className="font-mono text-xs font-bold text-green-700 dark:text-emerald-400">
                    {c.code}
                  </span>
                </div>
              ),
            },
            {
              key: 'name',
              label: 'Company & Owner',
              render: (c) => (
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{c.name}</p>
                  <p className="text-xs text-slate-500">
                    {c.ownerName} • {c.city}
                  </p>
                </div>
              ),
            },
            {
              key: 'type',
              label: 'Type / Plan',
              render: (c) => (
                <div className="space-y-1 text-xs">
                  <p className="font-medium">{c.businessType}</p>
                  <Badge variant="blue">{c.plan}</Badge>
                </div>
              ),
            },
            {
              key: 'counts',
              label: 'Branches / Managers',
              render: (c) => (
                <div className="text-xs">
                  <span className="font-semibold">{getCompanyBranchCount(c.id)}</span> Branches •{' '}
                  <span className="font-semibold text-green-700 dark:text-emerald-400">
                    {getCompanyManagerCount(c.id)}
                  </span>{' '}
                  Managers
                </div>
              ),
            },
            {
              key: 'status1',
              label: 'Active / Inactive',
              render: (c) => (
                <button
                  type="button"
                  onClick={() => toggleCompanyActiveStatus(c.id)}
                  title={
                    c.setActive
                      ? 'Currently Set Active in System — switch Set Active before deactivating'
                      : c.active
                        ? 'Click to mark Inactive'
                        : 'Click to mark Active'
                  }
                  className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-semibold transition-all ${
                    c.active
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'border-slate-200 bg-slate-100 text-slate-600 hover:border-green-500 hover:bg-green-50 hover:text-green-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  <span
                    className={`inline-flex h-4 w-7 items-center rounded-full p-0.5 transition-colors ${
                      c.active ? 'justify-end bg-green-600' : 'justify-start bg-slate-300 dark:bg-slate-600'
                    }`}
                  >
                    <span className="h-3 w-3 rounded-full bg-white shadow-xs" />
                  </span>
                  <span>{c.active ? 'Active' : 'Inactive'}</span>
                </button>
              ),
            },
            {
              key: 'status2',
              label: 'Set Active Status',
              render: (c) =>
                c.setActive ? (
                  <Badge variant="green">
                    <Radio className="h-3 w-3" />
                    Set Active (Running)
                  </Badge>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveCompany(c.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                      c.active
                        ? 'border border-green-600 bg-green-700 text-white shadow-xs hover:bg-green-800'
                        : 'border border-slate-200 bg-slate-100 text-slate-400 hover:border-amber-300 dark:border-slate-700 dark:bg-slate-800'
                    }`}
                  >
                    <Power className="h-3.5 w-3.5" />
                    {c.active ? 'Set Active' : 'Activate First'}
                  </button>
                ),
            },
            {
              key: 'action',
              label: 'Action',
              align: 'right',
              render: (c) => (
                <button
                  type="button"
                  onClick={() => openEditForm(c)}
                  title="Edit Company"
                  aria-label="Edit Company"
                  className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-green-600 hover:bg-green-50 hover:text-green-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  <Edit3 className="h-4 w-4" />
                </button>
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
};
