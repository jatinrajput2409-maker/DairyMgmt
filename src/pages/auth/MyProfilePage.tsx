import React from 'react';
import {
  Building2,
  Crown,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  UserCheck,
  UserCog,
  Wallet,
} from 'lucide-react';
import { useDairy } from '../../context/DairyContext';
import { Badge, Card, formatINR } from '../../components/ui/Common';

const DetailRow: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div className="flex flex-col gap-0.5 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900/60">
    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
      {label}
    </span>
    <span className="text-sm font-bold text-slate-900 dark:text-white">{value}</span>
  </div>
);

export const MyProfilePage: React.FC = () => {
  const {
    roleView,
    loggedInManager,
    activeCompany,
    companies,
    allManagers,
    managers,
    branches,
    allBranches,
  } = useDairy();

  if (roleView === 'superadmin') {
    const activeCompaniesCount = companies.filter((c) => c.active).length;
    return (
      <div className="space-y-5">
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-600 text-white shadow-xs">
                <Crown className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Platform Super Admin
                  </h2>
                  <Badge variant="amber">Super Admin</Badge>
                </div>
                <p className="text-xs text-slate-500">
                  Master ERP & Multi-Tenant SaaS Controller
                </p>
              </div>
            </div>
            <Badge variant="green">System Online</Badge>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <DetailRow label="Role" value="Super Administrator" />
            <DetailRow label="Username" value="superadmin@smartdairy.in" />
            <DetailRow label="Support Phone" value="+91 98765 00001" />
            <DetailRow label="Total Companies" value={`${companies.length} (${activeCompaniesCount} Active)`} />
            <DetailRow label="Total Branches" value={allBranches.length} />
            <DetailRow label="Total Managers" value={allManagers.length} />
            <DetailRow label="Access Level" value="Full Platform & Tenant Control" />
            <DetailRow label="2FA Security" value="Enabled" />
            <DetailRow label="Environment" value="Production SaaS" />
          </div>
        </Card>
      </div>
    );
  }

  if (roleView === 'admin') {
    return (
      <div className="space-y-5">
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-green-700 text-sm font-extrabold text-white shadow-xs">
                {activeCompany.logoText}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    {activeCompany.ownerName}
                  </h2>
                  <Badge variant="green">Admin</Badge>
                </div>
                <p className="text-xs text-slate-500">
                  {activeCompany.name} • {activeCompany.code}
                </p>
              </div>
            </div>
            <Badge variant={activeCompany.active ? 'green' : 'red'}>
              {activeCompany.active ? 'Company Active' : 'Company Inactive'}
            </Badge>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <DetailRow label="Owner Name" value={activeCompany.ownerName} />
            <DetailRow label="Company Name" value={activeCompany.name} />
            <DetailRow label="Company Code" value={activeCompany.code} />
            <DetailRow
              label="City / Location"
              value={
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-green-700" />
                  {activeCompany.city}
                </span>
              }
            />
            <DetailRow label="Business Type" value={activeCompany.businessType} />
            <DetailRow label="Subscription Plan" value={activeCompany.plan} />
            <DetailRow label="GST Number" value={activeCompany.gstNumber || 'N/A'} />
            <DetailRow
              label="Total Branches"
              value={
                <span className="inline-flex items-center gap-1">
                  <Building2 className="h-3.5 w-3.5 text-green-700" />
                  {branches.length}
                </span>
              }
            />
            <DetailRow
              label="Onboarded Managers"
              value={
                <span className="inline-flex items-center gap-1">
                  <UserCog className="h-3.5 w-3.5 text-green-700" />
                  {managers.length}
                </span>
              }
            />
          </div>
        </Card>
      </div>
    );
  }

  // Manager role view
  const currentManager = loggedInManager || managers[0] || allManagers[0];
  const managerBranch = branches.find((b) => b.id === currentManager?.branchId);

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-700 text-white shadow-xs">
              <UserCheck className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {currentManager ? currentManager.name : 'Branch Manager'}
                </h2>
                <Badge variant="blue">Manager</Badge>
              </div>
              <p className="text-xs text-slate-500">
                {currentManager?.designation || 'Center Manager'} • {currentManager?.code || 'MGR-001'}
              </p>
            </div>
          </div>
          <Badge variant={currentManager?.active ? 'green' : 'red'}>
            {currentManager?.active ? 'Active' : 'Inactive'}
          </Badge>
        </div>

        {currentManager ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <DetailRow label="Manager ID" value={currentManager.code} />
            <DetailRow label="Full Name" value={currentManager.name} />
            <DetailRow label="Designation" value={currentManager.designation} />
            <DetailRow
              label="Assigned Branch"
              value={managerBranch ? `${managerBranch.name} (${managerBranch.code})` : currentManager.branchId}
            />
            <DetailRow label="Company" value={activeCompany.name} />
            <DetailRow label="Shift Access" value={currentManager.shiftAccess} />
            <DetailRow
              label="Mobile"
              value={
                <span className="inline-flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5 text-sky-700" />
                  {currentManager.mobile}
                </span>
              }
            />
            <DetailRow
              label="Email"
              value={
                <span className="inline-flex items-center gap-1">
                  <Mail className="h-3.5 w-3.5 text-sky-700" />
                  {currentManager.email || 'N/A'}
                </span>
              }
            />
            <DetailRow
              label="Monthly Salary"
              value={
                <span className="inline-flex items-center gap-1">
                  <Wallet className="h-3.5 w-3.5 text-sky-700" />
                  {formatINR(currentManager.salaryMonthly)}
                </span>
              }
            />
            <DetailRow
              label="Username"
              value={
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-sky-700" />
                  {currentManager.username}
                </span>
              }
            />
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-500">No manager profile found for this company.</p>
        )}
      </Card>
    </div>
  );
};
