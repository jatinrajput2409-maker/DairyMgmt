import React, { useState } from 'react';
import { Building2, Check, Crown, Database, Download, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useDairy } from '../context/DairyContext';
import { Badge, Card, StatCard, formatINR } from '../components/ui/Common';
import { ModuleTabsShell } from '../components/ui/ModuleTabsShell';

export const AdminAndSaasPage: React.FC = () => {
  const {
    tenants,
    plans,
    auditLogs,
    business,
    farmers,
    customers,
    products,
    activeSubTab,
    openModule,
    updateTenantStatus,
    updatePlanConfig,
    updateBusiness,
    notify,
  } = useDairy();

  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');

  const tabs = [
    { id: 'tenants', label: 'All Dairies', icon: <Building2 className="h-3.5 w-3.5" /> },
    { id: 'plans', label: 'Plans & Pricing', icon: <Crown className="h-3.5 w-3.5" /> },
    { id: 'audit', label: 'Activity Logs', icon: <ShieldAlert className="h-3.5 w-3.5" /> },
    { id: 'backup', label: 'Backup', icon: <Database className="h-3.5 w-3.5" /> },
  ];
  const currentTab = tabs.some((t) => t.id === activeSubTab) ? activeSubTab : 'tenants';

  const mrr = tenants.reduce((s, t) => s + t.monthlyRevenueFee, 0);

  const downloadBackupJson = () => {
    const payload = { exportedAt: new Date().toISOString(), business, farmers, customers, products };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smart-dairy-erp-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Backup Exported', 'Workspace JSON snapshot downloaded.');
  };

  return (
    <ModuleTabsShell
      title="Super Admin"
      tabs={tabs}
      activeTab={currentTab}
      onTabChange={(id) => openModule('superadmin', id)}
      rightSlot={
        <Badge variant="green">
          <ShieldCheck className="h-3.5 w-3.5" />
          Separate Data Active
        </Badge>
      }
    >
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Total Dairies" value={tenants.length} icon={<Building2 className="h-5 w-5" />} />
          <StatCard label="Monthly Income" value={formatINR(mrr)} accent="emerald" icon={<Crown className="h-5 w-5" />} />
          <StatCard
            label="Expiring / Trial"
            value={tenants.filter((t) => t.status === 'Expiring Soon').length}
            accent="amber"
            icon={<ShieldAlert className="h-5 w-5" />}
          />
          <StatCard label="Activity Logs" value={auditLogs.length} accent="sky" icon={<Database className="h-5 w-5" />} />
        </div>

        {currentTab === 'tenants' && (
          <Card title="Registered Dairy Businesses">
            <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
              <table className="w-full text-left text-sm">
                <thead className="bg-green-700 text-xs font-semibold capitalize tracking-wider text-white dark:bg-emerald-800 dark:text-white">
                  <tr>
                    <th className="px-4 py-3">Dairy Business</th>
                    <th className="px-4 py-3">Plan</th>
                    <th className="px-4 py-3 text-right">Branches / Users</th>
                    <th className="px-4 py-3 text-right">Income</th>
                    <th className="px-4 py-3">Expiry</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {tenants.map((t) => (
                    <tr key={t.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold">{t.businessName}</p>
                        <p className="text-xs text-slate-400">
                          {t.ownerName} • {t.city}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="blue">{t.plan}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right text-xs">
                        {t.branchesCount} / {t.usersCount}
                      </td>
                      <td className="px-4 py-3 text-right font-bold">{formatINR(t.monthlyRevenueFee)}</td>
                      <td className="px-4 py-3 text-xs">{t.expiryDate}</td>
                      <td className="px-4 py-3">
                        <Badge variant={t.status === 'Active' ? 'green' : t.status === 'Expiring Soon' ? 'amber' : 'red'}>
                          {t.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() =>
                            updateTenantStatus(t.id, t.status === 'Suspended' ? 'Active' : 'Suspended')
                          }
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                        >
                          {t.status === 'Suspended' ? 'Activate' : 'Suspend'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {currentTab === 'plans' && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
                <button
                  onClick={() => setBillingCycle('monthly')}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold ${billingCycle === 'monthly' ? 'bg-green-700 text-white' : ''}`}
                >
                  Monthly
                </button>
                <button
                  onClick={() => setBillingCycle('yearly')}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold ${billingCycle === 'yearly' ? 'bg-green-700 text-white' : ''}`}
                >
                  Yearly
                </button>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
              {plans.map((p) => {
                const isCurrent = business.plan === p.name;
                const price = billingCycle === 'monthly' ? p.monthlyPrice : p.yearlyPrice;
                return (
                  <Card
                    key={p.id}
                    className={isCurrent ? 'ring-2 ring-green-600' : ''}
                    title={p.name}
                    action={isCurrent ? <Badge variant="green">Active</Badge> : undefined}
                  >
                    <div className="space-y-4">
                      <div>
                        <span className="text-2xl font-extrabold text-slate-900 dark:text-white">{formatINR(price)}</span>
                        <span className="text-xs text-slate-400"> / {billingCycle === 'monthly' ? 'mo' : 'yr'}</span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center text-[11px] dark:bg-slate-800">
                        <div>
                          <p className="text-slate-400">Branches</p>
                          <input
                            type="number"
                            value={p.maxBranches}
                            onChange={(e) => updatePlanConfig({ ...p, maxBranches: Number(e.target.value) })}
                            className="mt-0.5 w-full bg-transparent text-center font-bold outline-none"
                          />
                        </div>
                        <div>
                          <p className="text-slate-400">Users</p>
                          <input
                            type="number"
                            value={p.maxUsers}
                            onChange={(e) => updatePlanConfig({ ...p, maxUsers: Number(e.target.value) })}
                            className="mt-0.5 w-full bg-transparent text-center font-bold outline-none"
                          />
                        </div>
                        <div>
                          <p className="text-slate-400">Farmers</p>
                          <input
                            type="number"
                            value={p.maxFarmers}
                            onChange={(e) => updatePlanConfig({ ...p, maxFarmers: Number(e.target.value) })}
                            className="mt-0.5 w-full bg-transparent text-center font-bold outline-none"
                          />
                        </div>
                      </div>

                      <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                        {p.features.map((f) => (
                          <li key={f} className="flex items-center gap-2">
                            <Check className="h-3.5 w-3.5 text-green-600 shrink-0" />
                            {f}
                          </li>
                        ))}
                      </ul>

                      <button
                        onClick={() => updateBusiness({ plan: p.name })}
                        disabled={isCurrent}
                        className={`w-full rounded-xl py-2 text-xs font-bold ${
                          isCurrent
                            ? 'bg-slate-100 text-slate-400 dark:bg-slate-800'
                            : 'bg-green-700 text-white hover:bg-green-800'
                        }`}
                      >
                        {isCurrent ? 'Current Plan' : `Activate ${p.name}`}
                      </button>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {currentTab === 'audit' && (
          <Card title="Audit Logs">
            <div className="space-y-2">
              {auditLogs.map((a) => (
                <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 p-3 text-xs dark:border-slate-800">
                  <div>
                    <span className="font-bold text-green-700 dark:text-emerald-400">[{a.module}]</span>{' '}
                    <strong>{a.action}</strong> — {a.details}
                  </div>
                  <span className="font-mono text-[11px] text-slate-400">
                    {a.actor} • {a.timestamp}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        )}

        {currentTab === 'backup' && (
          <Card title="Database Backup & Restore">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-slate-50 p-4 dark:bg-slate-800">
              <div className="text-xs space-y-1">
                <p className="font-bold text-slate-900 dark:text-white">Workspace Snapshot</p>
                <p className="text-slate-500">
                  {farmers.length} Farmers • {customers.length} Customers • {products.length} Products
                </p>
              </div>
              <button
                onClick={downloadBackupJson}
                className="inline-flex items-center gap-2 rounded-xl bg-green-700 px-4 py-2 text-xs font-bold text-white hover:bg-green-800"
              >
                <Download className="h-4 w-4" />
                Download JSON Backup
              </button>
            </div>
          </Card>
        )}
      </div>
    </ModuleTabsShell>
  );
};
