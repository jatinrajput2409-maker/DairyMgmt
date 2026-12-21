import React from 'react';
import { ArrowLeft, CheckCircle2, RotateCcw } from 'lucide-react';
import { Badge, Card } from '../ui/Common';
import type { Farmer, MilkType, Shift } from '../../types/erp';

export interface FarmerFormState {
  name: string;
  mobile: string;
  village: string;
  category: Farmer['category'];
  milkTypes: MilkType[];
  shifts: Shift[];
  bankAccount: string;
  ifsc: string;
  aadharLast4: string;
  customRatePerLitre: string;
  branchId: string;
  active: boolean;
}

interface FarmerOnboardFormProps {
  form: FarmerFormState;
  setForm: React.Dispatch<React.SetStateAction<FarmerFormState>>;
  editingFarmer: Farmer | null;
  nextCode: string;
  onToggleMilkType: (mt: MilkType) => void;
  onToggleShift: (sh: Shift) => void;
  onSubmit: (e: React.FormEvent) => void;
  onReset: () => void;
  onBack: () => void;
}

export const FarmerOnboardForm: React.FC<FarmerOnboardFormProps> = ({
  form,
  setForm,
  editingFarmer,
  nextCode,
  onToggleMilkType,
  onToggleShift,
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
        <form onSubmit={onSubmit} className="space-y-6">
          {/* Section 1: Basic Info */}
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-green-700 dark:text-emerald-400">
              1. Basic Details
            </p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
                      onChange={() => onToggleMilkType(mt)}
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
                      onChange={() => onToggleShift(sh)}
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
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
              {editingFarmer ? 'Update Farmer' : `Save Farmer (${nextCode})`}
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
};
