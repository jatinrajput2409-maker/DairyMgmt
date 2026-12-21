import React from 'react';
import { ArrowLeft, CheckCircle2, RotateCcw } from 'lucide-react';
import { Badge, Card } from '../ui/Common';
import type { Branch, Company, Manager } from '../../types/erp';

const DESIGNATIONS: Manager['designation'][] = [
  'Center Manager',
  'Branch Manager',
  'Collection Manager',
  'Plant Manager',
  'Operations Manager',
];

export interface ManagerFormState {
  name: string;
  mobile: string;
  email: string;
  branchId: string;
  designation: Manager['designation'];
  shiftAccess: Manager['shiftAccess'];
  salaryMonthly: number;
  aadharLast4: string;
  username: string;
  password: string;
  active: boolean;
  permissions: {
    farmerOnboard: boolean;
    milkCollection: boolean;
    rateSheet: boolean;
    farmerHistory: boolean;
  };
}

interface ManagerFormProps {
  form: ManagerFormState;
  setForm: React.Dispatch<React.SetStateAction<ManagerFormState>>;
  editingManager: Manager | null;
  nextCode: string;
  activeCompany: Company;
  branches: Branch[];
  onSubmit: (e: React.FormEvent) => void;
  onReset: () => void;
  onBack: () => void;
}

export const ManagerForm: React.FC<ManagerFormProps> = ({
  form,
  setForm,
  editingManager,
  nextCode,
  activeCompany,
  branches,
  onSubmit,
  onReset,
  onBack,
}) => {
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
        <form onSubmit={onSubmit} className="space-y-6">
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
                  Login Password (Optional)
                </label>
                <input
                  type="text"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Default: manager@2026"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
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
              {editingManager ? 'Update Manager' : `Onboard Manager (${nextCode})`}
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
};
