import React from 'react';
import { Check, Edit3, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { Card, formatINR } from '../ui/Common';
import type { Company, SubscriptionPlanConfig } from '../../types/erp';

interface PlanSettingsSectionProps {
  plans: SubscriptionPlanConfig[];
  companies: Company[];
  billingCycle: 'monthly' | 'yearly';
  onBillingCycleChange: (cycle: 'monthly' | 'yearly') => void;
  onResetDefaults: () => void;
  onNewPlan: () => void;
  onEditPlan: (plan: SubscriptionPlanConfig) => void;
  onDeletePlan: (id: string) => void;
}

export const PlanSettingsSection: React.FC<PlanSettingsSectionProps> = ({
  plans,
  companies,
  billingCycle,
  onBillingCycleChange,
  onResetDefaults,
  onNewPlan,
  onEditPlan,
  onDeletePlan,
}) => {
  return (
    <Card
      title="Plan & Pricing Settings"
      subtitle="Create, edit, or customize subscription plans, pricing, limits, and features for onboarded companies."
      action={
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => onBillingCycleChange('monthly')}
              className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                billingCycle === 'monthly' ? 'bg-green-700 text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => onBillingCycleChange('yearly')}
              className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                billingCycle === 'yearly' ? 'bg-green-700 text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Yearly
            </button>
          </div>
          <button
            type="button"
            onClick={onResetDefaults}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Defaults
          </button>
          <button
            type="button"
            onClick={onNewPlan}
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
                      onClick={() => onEditPlan(p)}
                      title={`Edit ${p.name}`}
                      aria-label={`Edit ${p.name}`}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-green-600 hover:bg-green-50 hover:text-green-700 dark:border-slate-700 dark:text-slate-300"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    {plans.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeletePlan(p.id)}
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
  );
};
