import React from 'react';
import { ArrowLeft, CheckCircle2, RotateCcw, Settings } from 'lucide-react';
import { Badge, Card, formatINR } from '../ui/Common';
import type { BusinessProfile, Company, SubscriptionPlanConfig } from '../../types/erp';

export interface CompanyFormState {
  name: string;
  ownerName: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  gstNumber: string;
  businessType: BusinessProfile['businessType'];
  plan: BusinessProfile['plan'];
  logoText: string;
  active: boolean;
  setAsActiveNow: boolean;
}

interface CompanyFormProps {
  form: CompanyFormState;
  setForm: React.Dispatch<React.SetStateAction<CompanyFormState>>;
  editingCompany: Company | null;
  nextCode: string;
  plans: SubscriptionPlanConfig[];
  onSubmit: (e: React.FormEvent) => void;
  onReset: () => void;
  onBack: () => void;
  onOpenPlanSettings: () => void;
}

export const CompanyForm: React.FC<CompanyFormProps> = ({
  form,
  setForm,
  editingCompany,
  nextCode,
  plans,
  onSubmit,
  onReset,
  onBack,
  onOpenPlanSettings,
}) => {
  const selectedPlanConfig = plans.find((p) => p.name === form.plan);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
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
        <form onSubmit={onSubmit} className="space-y-6">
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
                    onClick={onOpenPlanSettings}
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
              onClick={onReset}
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
};
