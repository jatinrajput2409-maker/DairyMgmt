import React from 'react';
import { Building2, Edit3, Power, Radio } from 'lucide-react';
import { Badge, Card, DataTable } from '../ui/Common';
import type { Company } from '../../types/erp';

interface CompanyListTableProps {
  companies: Company[];
  totalCount: number;
  activeCount: number;
  inactiveCount: number;
  statusFilter: 'ALL' | 'ACTIVE' | 'INACTIVE';
  onStatusFilterChange: (value: 'ALL' | 'ACTIVE' | 'INACTIVE') => void;
  getCompanyBranchCount: (companyId: string) => number;
  getCompanyManagerCount: (companyId: string) => number;
  onAddCompany: () => void;
  onEditCompany: (company: Company) => void;
  onToggleCompanyStatus: (id: string) => void;
  onSetActiveCompany: (id: string) => void;
}

export const CompanyListTable: React.FC<CompanyListTableProps> = ({
  companies,
  totalCount,
  activeCount,
  inactiveCount,
  statusFilter,
  onStatusFilterChange,
  getCompanyBranchCount,
  getCompanyManagerCount,
  onAddCompany,
  onEditCompany,
  onToggleCompanyStatus,
  onSetActiveCompany,
}) => {
  return (
    <Card>
      <DataTable
        data={companies}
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
            onChange={(e) => onStatusFilterChange(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="ALL">All Status ({totalCount})</option>
            <option value="ACTIVE">Active Only ({activeCount})</option>
            <option value="INACTIVE">Inactive Only ({inactiveCount})</option>
          </select>
        }
        rightSlot={
          <button
            type="button"
            onClick={onAddCompany}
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
                onClick={() => onToggleCompanyStatus(c.id)}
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
                  onClick={() => onSetActiveCompany(c.id)}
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
                onClick={() => onEditCompany(c)}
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
  );
};
