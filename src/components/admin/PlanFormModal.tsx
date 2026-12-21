import React from 'react';
import { CheckCircle2, Plus, Trash2, X } from 'lucide-react';

export interface PlanDraft {
  id?: string;
  name: string;
  monthlyPrice: string;
  yearlyPrice: string;
  maxBranches: string;
  maxUsers: string;
  maxFarmers: string;
  features: string[];
}

interface PlanFormModalProps {
  open: boolean;
  planDraft: PlanDraft;
  setPlanDraft: React.Dispatch<React.SetStateAction<PlanDraft>>;
  newFeatureText: string;
  setNewFeatureText: (val: string) => void;
  planFormError: string;
  onAddFeature: () => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export const PlanFormModal: React.FC<PlanFormModalProps> = ({
  open,
  planDraft,
  setPlanDraft,
  newFeatureText,
  setNewFeatureText,
  planFormError,
  onAddFeature,
  onSubmit,
  onClose,
}) => {
  if (!open) return null;

  return (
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
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="mt-4 space-y-4">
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
                    onAddFeature();
                  }
                }}
                placeholder="Add new feature (e.g. WhatsApp Billing)"
                className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
              />
              <button
                type="button"
                onClick={onAddFeature}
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
              onClick={onClose}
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
  );
};
