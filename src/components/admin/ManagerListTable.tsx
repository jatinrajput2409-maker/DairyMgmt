import React, { useState } from 'react';
import { Edit3, Trash2, UserPlus } from 'lucide-react';
import { Badge, Card, DataTable, Modal, formatINR } from '../ui/Common';
import type { Branch, Company, Manager } from '../../types/erp';

interface ManagerListTableProps {
  activeCompany: Company;
  managers: Manager[];
  branches: Branch[];
  branchNameById: Record<string, string>;
  activeBranchFilter: string;
  onBranchFilterChange: (value: string) => void;
  statusFilter: 'ALL' | 'ACTIVE' | 'INACTIVE';
  onStatusFilterChange: (value: 'ALL' | 'ACTIVE' | 'INACTIVE') => void;
  onAddManager: () => void;
  onEditManager: (manager: Manager) => void;
  onToggleManagerStatus: (manager: Manager) => void;
  onDeleteManager: (id: string) => void;
}

export const ManagerListTable: React.FC<ManagerListTableProps> = ({
  activeCompany,
  managers,
  branches,
  branchNameById,
  activeBranchFilter,
  onBranchFilterChange,
  statusFilter,
  onStatusFilterChange,
  onAddManager,
  onEditManager,
  onToggleManagerStatus,
  onDeleteManager,
}) => {
  const [deleteTarget, setDeleteTarget] = useState<Manager | null>(null);

  return (
    <div className="space-y-5">
      <Card title={`Onboarded Managers (${activeCompany.name})`}>
        <DataTable
          data={managers}
          searchKeys={(m) =>
            `${m.code} ${m.name} ${m.mobile} ${m.email} ${m.designation} ${m.username} ${branchNameById[m.branchId] || ''}`
          }
          searchPlaceholder="Search manager ID, name, mobile, username, or branch..."
          rightSlot={
            <button
              type="button"
              onClick={onAddManager}
              className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-green-800"
            >
              <UserPlus className="h-4 w-4" />
              Onboard Manager
            </button>
          }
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
                onChange={(e) => onBranchFilterChange(e.target.value)}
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
                  onClick={() => onToggleManagerStatus(m)}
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
                    onClick={() => onEditManager(m)}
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
                  onDeleteManager(deleteTarget.id);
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
