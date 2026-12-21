import React, { useState } from 'react';
import { Edit3, Trash2, UserPlus } from 'lucide-react';
import { Badge, Card, DataTable, Modal, formatINR } from '../ui/Common';
import type { Farmer } from '../../types/erp';

interface FarmerOnboardTableProps {
  farmers: Farmer[];
  categoryFilter: string;
  onCategoryFilterChange: (value: string) => void;
  statusFilter: 'ALL' | 'ACTIVE' | 'INACTIVE';
  onStatusFilterChange: (value: 'ALL' | 'ACTIVE' | 'INACTIVE') => void;
  onAddFarmer: () => void;
  onEditFarmer: (farmer: Farmer) => void;
  onToggleFarmerStatus: (farmer: Farmer) => void;
  onDeleteFarmer: (id: string) => void;
}

export const FarmerOnboardTable: React.FC<FarmerOnboardTableProps> = ({
  farmers,
  categoryFilter,
  onCategoryFilterChange,
  statusFilter,
  onStatusFilterChange,
  onAddFarmer,
  onEditFarmer,
  onToggleFarmerStatus,
  onDeleteFarmer,
}) => {
  const [deleteTarget, setDeleteTarget] = useState<Farmer | null>(null);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Onboarded Farmers
          </h2>
          <Badge variant="green">{farmers.length} Total</Badge>
        </div>

        <button
          type="button"
          onClick={onAddFarmer}
          className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-green-800"
        >
          <UserPlus className="h-4 w-4" />
          Add Farmer
        </button>
      </div>

      <Card>
        <DataTable
          data={farmers}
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
                onChange={(e) => onCategoryFilterChange(e.target.value)}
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
                onChange={(e) => onStatusFilterChange(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')}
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
                  onClick={() => onToggleFarmerStatus(f)}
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
                    onClick={() => onEditFarmer(f)}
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
                  onDeleteFarmer(deleteTarget.id);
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
