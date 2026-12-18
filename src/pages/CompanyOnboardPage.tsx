import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  Edit3,
  Plus,
  Power,
  Radio,
  RotateCcw,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import { useDairy } from '../context/DairyContext';
import { Badge, Card, DataTable, formatINR } from '../components/ui/Common';
import type { BusinessProfile, Company, SubscriptionPlanConfig } from '../types/erp';

interface PlanDraft {
  id?: string;
  name: string;
  monthlyPrice: string;
  yearlyPrice: string;
  maxBranches: string;
  maxUsers: string;
  maxFarmers: string;
  features: string[];
}

const createEmptyPlanDraft = (): PlanDraft => ({
  name: '',
  monthlyPrice: '1499',
  yearlyPrice: '14990',
  maxBranches: '3',
  maxUsers: '10',
  maxFarmers: '500',
  features: ['Milk Collection Desk', 'POS Thermal Billing'],
});

export const CompanyOnboardPage: React.FC<{ activeTab?: 'companies' | 'settings' }> = ({
  activeTab = 'companies',
}) => {
  const {
    companies,
    allBranches,
    allManagers,
    plans,
    addCompany,
    updateCompany,
    toggleCompanyActiveStatus,
    setActiveCompany,
    updatePlanConfig,
    addPlanConfig,
    deletePlanConfig,
    resetPlansToDefault,
    openModule,
  } = useDairy();

  const [viewMode, setViewMode] = useState<'list' | 'form'>('list');
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [planDraft, setPlanDraft] = useState<PlanDraft>(createEmptyPlanDraft);
  const [newFeatureText, setNewFeatureText] = useState('');
  const [planFormError, setPlanFormError] = useState('');

  const defaultPlanName = plans[2]?.name || plans[0]?.name || 'Professional';

  const [form, setForm] = useState({
    name: '',
    ownerName: '',
    phone: '',
    email: '',
    city: '',
    address: '',
    gstNumber: '',
    businessType: 'Multi-Branch Dairy' as BusinessProfile['businessType'],
    plan: defaultPlanName as BusinessProfile['plan'],
    logoText: '',
    active: true,
    setAsActiveNow: false,
  });

  const nextCode = `CMP-${101 + companies.length}`;

  const openEditPlanModal = (plan: SubscriptionPlanConfig) => {
    setPlanFormError('');
    setNewFeatureText('');
    setPlanDraft({
      id: plan.id,
      name: plan.name,
      monthlyPrice: String(plan.monthlyPrice),
      yearlyPrice: String(plan.yearlyPrice),
      maxBranches: String(plan.maxBranches),
      maxUsers: String(plan.maxUsers),
      maxFarmers: String(plan.maxFarmers),
      features: plan.features.length > 0 ? [...plan.features] : [''],
    });
    setPlanModalOpen(true);
  };

  const openNewPlanModal = () => {
    setPlanFormError('');
    setNewFeatureText('');
    setPlanDraft(createEmptyPlanDraft());
    setPlanModalOpen(true);
  };

  const handleAddFeatureToDraft = () => {
    const trimmed = newFeatureText.trim();
    if (!trimmed) return;
    setPlanDraft((prev) => ({
      ...prev,
      features: [...prev.features.filter((f) => f.trim().length > 0), trimmed],
    }));
    setNewFeatureText('');
  };

  const handleSavePlanModal = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = planDraft.name.trim();
    if (!trimmedName) {
      setPlanFormError('Plan name is required.');
      return;
    }
    const duplicateName = plans.some(
      (p) => p.name.trim().toLowerCase() === trimmedName.toLowerCase() && p.id !== planDraft.id
    );
    if (duplicateName) {
      setPlanFormError(`A plan named "${trimmedName}" already exists.`);
      return;
    }

    const monthlyPrice = Number(planDraft.monthlyPrice);
    const yearlyPrice = Number(planDraft.yearlyPrice);
    const maxBranches = Number(planDraft.maxBranches);
    const maxUsers = Number(planDraft.maxUsers);
    const maxFarmers = Number(planDraft.maxFarmers);

    if (
      Number.isNaN(monthlyPrice) ||
      monthlyPrice < 0 ||
      Number.isNaN(yearlyPrice) ||
      yearlyPrice < 0
    ) {
      setPlanFormError('Monthly and Yearly prices cannot be negative.');
      return;
    }
    if (maxBranches < 1 || maxUsers < 1 || maxFarmers < 1) {
      setPlanFormError('Branch, User, and Farmer limits must be at least 1.');
      return;
    }

    const pendingFeature = newFeatureText.trim();
    const cleanedFeatures = [
      ...planDraft.features.map((f) => f.trim()).filter(Boolean),
      ...(pendingFeature ? [pendingFeature] : []),
    ];

    const payload = {
      name: trimmedName,
      monthlyPrice,
      yearlyPrice,
      maxBranches: Math.round(maxBranches),
      maxUsers: Math.round(maxUsers),
      maxFarmers: Math.round(maxFarmers),
      features: cleanedFeatures,
    };

    if (planDraft.id) {
      updatePlanConfig({ id: planDraft.id, ...payload });
    } else {
      addPlanConfig(payload);
    }

    setPlanModalOpen(false);
    setNewFeatureText('');
    setPlanFormError('');
  };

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
      plan: defaultPlanName,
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

  const selectedPlanConfig = plans.find((p) => p.name === form.plan);

  if (activeTab === 'settings') {
    return (
      <div className="space-y-5">
        <Card
          title="Plan & Pricing Settings"
          subtitle="Create, edit, or customize subscription plans, pricing, limits, and features for onboarded companies."
          action={
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                    billingCycle === 'monthly' ? 'bg-green-700 text-white' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('yearly')}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                    billingCycle === 'yearly' ? 'bg-green-700 text-white' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Yearly
                </button>
              </div>
              <button
                type="button"
                onClick={resetPlansToDefault}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Defaults
              </button>
              <button
                type="button"
                onClick={openNewPlanModal}
                className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-green-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Plan
              </button>
            </div>
          }
        >
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {plans.map((p) => {
              const price = billingCycle === 'monthly' ? p.monthlyPrice : p.yearlyPrice;
              const companyCount = companies.filter((c) => c.plan === p.name).length;

              return (
                <div
                  key={p.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs transition-all dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">{p.name}</h3>
                        <p className="text-[11px] text-slate-400">
                          {companyCount} {companyCount === 1 ? 'Company' : 'Companies'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditPlanModal(p)}
                          title={`Edit ${p.name}`}
                          aria-label={`Edit ${p.name}`}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-green-600 hover:bg-green-50 hover:text-green-700 dark:border-slate-700 dark:text-slate-300"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        {plans.length > 1 && (
                          <button
                            type="button"
                            onClick={() => deletePlanConfig(p.id)}
                            title={`Delete ${p.name}`}
                            aria-label={`Delete ${p.name}`}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:text-slate-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div>
                      <div>
                        <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
                          {formatINR(price)}
                        </span>
                        <span className="text-xs text-slate-400">
                          {' '}
                          / {billingCycle === 'monthly' ? 'mo' : 'yr'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {billingCycle === 'monthly'
                          ? `Yearly: ${formatINR(p.yearlyPrice)}/yr`
                          : `Monthly: ${formatINR(p.monthlyPrice)}/mo`}
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center text-[11px] dark:bg-slate-800">
                      <div>
                        <p className="text-slate-400">Branches</p>
                        <p className="mt-0.5 font-bold text-slate-900 dark:text-white">{p.maxBranches}</p>
                      </div>
                      <div>
                        <p className="text-slate-400">Users</p>
                        <p className="mt-0.5 font-bold text-slate-900 dark:text-white">{p.maxUsers}</p>
                      </div>
                      <div>
                        <p className="text-slate-400">Farmers</p>
                        <p className="mt-0.5 font-bold text-slate-900 dark:text-white">{p.maxFarmers}</p>
                      </div>
                    </div>

                    <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                      {p.features.map((f, idx) => (
                        <li key={`${p.id}-feat-${idx}`} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-green-600" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {planModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
            <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {planDraft.id ? `Edit Plan — ${planDraft.name || 'Subscription Plan'}` : 'Create Custom Plan'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Customize plan name, pricing, limits, and included features.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPlanModalOpen(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSavePlanModal} className="mt-4 space-y-4">
                {planFormError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
                    {planFormError}
                  </div>
                )}

                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">Plan Name *</label>
                  <input
                    required
                    value={planDraft.name}
                    onChange={(e) => setPlanDraft({ ...planDraft, name: e.target.value })}
                    placeholder="e.g. Gold Dairy Plan"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      Monthly Price (₹) *
                    </label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={planDraft.monthlyPrice}
                      onChange={(e) => setPlanDraft({ ...planDraft, monthlyPrice: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        Yearly Price (₹) *
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setPlanDraft((prev) => ({
                            ...prev,
                            yearlyPrice: String(Math.max(0, (Number(prev.monthlyPrice) || 0) * 10)),
                          }))
                        }
                        className="text-[11px] font-semibold text-green-700 hover:underline dark:text-emerald-400"
                      >
                        Auto (10× mo)
                      </button>
                    </div>
                    <input
                      type="number"
                      min={0}
                      required
                      value={planDraft.yearlyPrice}
                      onChange={(e) => setPlanDraft({ ...planDraft, yearlyPrice: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      Max Branches *
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={planDraft.maxBranches}
                      onChange={(e) => setPlanDraft({ ...planDraft, maxBranches: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-300">Max Users *</label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={planDraft.maxUsers}
                      onChange={(e) => setPlanDraft({ ...planDraft, maxUsers: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      Max Farmers *
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={planDraft.maxFarmers}
                      onChange={(e) => setPlanDraft({ ...planDraft, maxFarmers: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                </div>

                <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Included Features
                  </label>
                  <div className="space-y-2">
                    {planDraft.features.map((feat, index) => (
                      <div key={`draft-feat-${index}`} className="flex items-center gap-2">
                        <input
                          value={feat}
                          onChange={(e) => {
                            const updated = [...planDraft.features];
                            updated[index] = e.target.value;
                            setPlanDraft({ ...planDraft, features: updated });
                          }}
                          placeholder="Feature description"
                          className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setPlanDraft({
                              ...planDraft,
                              features: planDraft.features.filter((_, idx) => idx !== index),
                            })
                          }
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:border-rose-300 hover:text-rose-600 dark:border-slate-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      value={newFeatureText}
                      onChange={(e) => setNewFeatureText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddFeatureToDraft();
                        }
                      }}
                      placeholder="Add new feature (e.g. WhatsApp Billing)"
                      className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                    />
                    <button
                      type="button"
                      onClick={handleAddFeatureToDraft}
                      className="inline-flex items-center gap-1 rounded-xl border border-green-600 px-3 py-1.5 text-xs font-semibold text-green-700 hover:bg-green-50 dark:border-emerald-600 dark:text-emerald-400"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setPlanModalOpen(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-green-800"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {planDraft.id ? 'Save Plan Changes' : 'Create Plan'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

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
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      Subscription Plan
                    </label>
                    <button
                      type="button"
                      onClick={() => openModule('company_onboard', 'settings')}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-green-700 hover:underline dark:text-emerald-400"
                    >
                      <Settings className="h-3 w-3" />
                      Edit Plans & Pricing
                    </button>
                  </div>
                  <select
                    value={form.plan}
                    onChange={(e) => setForm({ ...form, plan: e.target.value as BusinessProfile['plan'] })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    {plans.map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name} ({formatINR(p.monthlyPrice)}/mo • {formatINR(p.yearlyPrice)}/yr)
                      </option>
                    ))}
                    {!plans.some((p) => p.name === form.plan) && (
                      <option value={form.plan}>{form.plan}</option>
                    )}
                  </select>
                  {selectedPlanConfig && (
                    <p className="mt-1 text-[11px] text-slate-500">
                      Includes up to {selectedPlanConfig.maxBranches} Branches, {selectedPlanConfig.maxUsers} Users,{' '}
                      {selectedPlanConfig.maxFarmers} Farmers
                    </p>
                  )}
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
      <Card>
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
          rightSlot={
            <button
              type="button"
              onClick={openAddForm}
              className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-green-800"
            >
              <Building2 className="h-4 w-4" />
              Add Company
            </button>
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
