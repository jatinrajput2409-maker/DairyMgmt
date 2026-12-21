import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Lock,
  Search,
  ShieldCheck,
  Square,
  Unlock,
  UserCheck,
} from 'lucide-react';
import { useDairy } from '../../context/DairyContext';
import { Card } from '../../components/ui/Common';
import type { ActionPermissionItem } from '../../types/erp';

const ACTION_PERMISSION_CATALOG: ActionPermissionItem[] = [
  // Company Onboard
  { id: 'company:add', module: 'Company Onboard', actionLabel: 'Add Company', description: 'Create a new company in ERP' },
  { id: 'company:edit', module: 'Company Onboard', actionLabel: 'Edit Company', description: 'Modify existing company details' },
  { id: 'company:toggle_status', module: 'Company Onboard', actionLabel: 'Toggle Active/Inactive', description: 'Activate or deactivate a company' },
  { id: 'company:set_active', module: 'Company Onboard', actionLabel: 'Set Active Company', description: 'Switch active system company' },
  { id: 'company:export', module: 'Company Onboard', actionLabel: 'Export Excel / PDF', description: 'Download company list as Excel or PDF' },

  // Manager Onboard
  { id: 'manager:add', module: 'Manager Onboard', actionLabel: 'Onboard Manager', description: 'Add a new branch manager' },
  { id: 'manager:edit', module: 'Manager Onboard', actionLabel: 'Edit Manager', description: 'Update manager profile & branch' },
  { id: 'manager:toggle_status', module: 'Manager Onboard', actionLabel: 'Toggle Manager Status', description: 'Enable or disable manager login' },
  { id: 'manager:reset_password', module: 'Manager Onboard', actionLabel: 'Reset Password', description: 'Reset manager login password' },
  { id: 'manager:export', module: 'Manager Onboard', actionLabel: 'Export Excel / PDF', description: 'Download manager list as Excel or PDF' },

  // Farmer Onboard
  { id: 'farmer:add', module: 'Farmer Onboard', actionLabel: 'Add Farmer', description: 'Register a new dairy farmer' },
  { id: 'farmer:edit', module: 'Farmer Onboard', actionLabel: 'Edit Farmer', description: 'Update farmer bank & profile details' },
  { id: 'farmer:toggle_status', module: 'Farmer Onboard', actionLabel: 'Toggle Farmer Status', description: 'Activate or deactivate farmer' },
  { id: 'farmer:export', module: 'Farmer Onboard', actionLabel: 'Export Excel / PDF', description: 'Download farmer list as Excel or PDF' },

  // Milk Collection
  { id: 'collection:add', module: 'Milk Collection', actionLabel: 'Record Collection', description: 'Add morning/evening milk entry' },
  { id: 'collection:edit', module: 'Milk Collection', actionLabel: 'Edit Collection', description: 'Modify recorded milk entry' },
  { id: 'collection:delete', module: 'Milk Collection', actionLabel: 'Delete Collection', description: 'Remove a milk collection entry' },
  { id: 'collection:export', module: 'Milk Collection', actionLabel: 'Export Excel / PDF', description: 'Download collection register' },

  // Milk Rate Sheet
  { id: 'ratesheet:add', module: 'Milk Rate Sheet', actionLabel: 'Add Rate Slab', description: 'Create new FAT/SNF rate slab' },
  { id: 'ratesheet:edit', module: 'Milk Rate Sheet', actionLabel: 'Edit Rate Slab', description: 'Update existing milk rates' },
  { id: 'ratesheet:delete', module: 'Milk Rate Sheet', actionLabel: 'Delete Rate Slab', description: 'Remove a rate slab' },

  // Sales & POS
  { id: 'sales:create_invoice', module: 'Sales & POS', actionLabel: 'Create Invoice / POS', description: 'Generate customer sales bill' },
  { id: 'sales:record_payment', module: 'Sales & POS', actionLabel: 'Record Payment', description: 'Mark invoice as paid / partial' },
  { id: 'sales:export', module: 'Sales & POS', actionLabel: 'Export Sales Report', description: 'Download sales Excel or PDF' },

  // Inventory & Plant
  { id: 'inventory:adjust', module: 'Inventory & Plant', actionLabel: 'Adjust Stock', description: 'Add or deduct inventory stock' },
  { id: 'inventory:batch_start', module: 'Inventory & Plant', actionLabel: 'Start Processing Batch', description: 'Create milk processing batch' },

  // Finance & Team
  { id: 'finance:add_expense', module: 'Finance & Team', actionLabel: 'Add Expense / Voucher', description: 'Record accounting expense' },
  { id: 'finance:pay_salary', module: 'Finance & Team', actionLabel: 'Process Payroll', description: 'Approve & pay staff salary' },
];

export const AccessControlPage: React.FC = () => {
  const {
    allManagers,
    employees,
    companies,
    userActionPermissions,
    toggleUserActionPermission,
    setUserActionPermissionsBatch,
  } = useDairy();

  const users = useMemo(() => {
    const companyMap = Object.fromEntries(companies.map((c) => [c.id, c.name]));
    const managerUsers = allManagers.map((m) => ({
      id: m.id,
      name: m.name,
      code: m.code,
      role: m.designation || 'Manager',
      company: companyMap[m.companyId] || m.companyId,
    }));
    const staffUsers = employees.map((e) => ({
      id: e.id,
      name: e.name,
      code: e.id,
      role: e.role || 'Staff',
      company: 'Staff',
    }));
    return [...managerUsers, ...staffUsers];
  }, [allManagers, employees, companies]);

  const [selectedUserId, setSelectedUserId] = useState<string>(() => users[0]?.id || '');
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedModule, setSelectedModule] = useState<string>('ALL');

  const activeUserId = users.some((u) => u.id === selectedUserId) ? selectedUserId : users[0]?.id || '';
  const selectedUser = users.find((u) => u.id === activeUserId);
  const grantedSet = useMemo(
    () => new Set(userActionPermissions[activeUserId] || []),
    [userActionPermissions, activeUserId]
  );

  const modules = useMemo(
    () => Array.from(new Set(ACTION_PERMISSION_CATALOG.map((item) => item.module))),
    []
  );

  const filteredActions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ACTION_PERMISSION_CATALOG.filter((item) => {
      if (selectedModule !== 'ALL' && item.module !== selectedModule) return false;
      if (!q) return true;
      return (
        item.actionLabel.toLowerCase().includes(q) ||
        item.module.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, selectedModule]);

  const groupedActions = useMemo(() => {
    const map = new Map<string, ActionPermissionItem[]>();
    filteredActions.forEach((item) => {
      const list = map.get(item.module) || [];
      list.push(item);
      map.set(item.module, list);
    });
    return Array.from(map.entries());
  }, [filteredActions]);

  const allActionIds = useMemo(() => ACTION_PERMISSION_CATALOG.map((a) => a.id), []);

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="relative flex-1 max-w-md">
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
              <UserCheck className="h-4 w-4 text-green-700 dark:text-emerald-400" />
              Select User (Manager / Staff)
            </label>
            <button
              type="button"
              onClick={() => setUserDropdownOpen((o) => !o)}
              className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left text-sm font-medium text-slate-900 outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <span className="truncate">
                {selectedUser
                  ? `${selectedUser.name} (${selectedUser.code}) — ${selectedUser.role} [${selectedUser.company}]`
                  : 'No users found'}
              </span>
              <span className="text-xs text-slate-400">▼</span>
            </button>

            {userDropdownOpen && (
              <div className="absolute left-0 right-0 z-30 mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-800">
                <div className="border-b border-slate-100 p-2 dark:border-slate-700">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      autoFocus
                      value={userSearchQuery}
                      onChange={(e) => setUserSearchQuery(e.target.value)}
                      placeholder="Search user name, code, role..."
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-2.5 text-xs text-slate-900 outline-none focus:border-green-600 focus:bg-white dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
                <div className="max-h-56 overflow-y-auto p-1">
                  {users
                    .filter((u) => {
                      const q = userSearchQuery.trim().toLowerCase();
                      if (!q) return true;
                      return `${u.name} ${u.code} ${u.role} ${u.company}`.toLowerCase().includes(q);
                    })
                    .map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => {
                          setSelectedUserId(u.id);
                          setUserDropdownOpen(false);
                          setUserSearchQuery('');
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition ${
                          u.id === activeUserId
                            ? 'bg-emerald-50 font-bold text-green-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700/50'
                        }`}
                      >
                        <span className="truncate">
                          {u.name} ({u.code}) — {u.role} [{u.company}]
                        </span>
                      </button>
                    ))}
                </div>
              </div>
            )}
          </div>

          {selectedUser && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                <ShieldCheck className="h-4 w-4" />
                {grantedSet.size} / {ACTION_PERMISSION_CATALOG.length} Actions Granted
              </span>
              <button
                type="button"
                onClick={() => setUserActionPermissionsBatch(activeUserId, allActionIds, true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-green-800"
              >
                <Unlock className="h-3.5 w-3.5" />
                Grant All
              </button>
              <button
                type="button"
                onClick={() => setUserActionPermissionsBatch(activeUserId, allActionIds, false)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
              >
                <Lock className="h-3.5 w-3.5" />
                Revoke All
              </button>
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search action button or module..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-green-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <select
            value={selectedModule}
            onChange={(e) => setSelectedModule(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="ALL">All Modules ({modules.length})</option>
            {modules.map((mod) => (
              <option key={mod} value={mod}>
                {mod}
              </option>
            ))}
          </select>
        </div>
      </Card>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {groupedActions.map(([moduleName, actions]) => {
          const moduleActionIds = actions.map((a) => a.id);
          const grantedInModule = moduleActionIds.filter((id) => grantedSet.has(id)).length;
          const allInModuleGranted = grantedInModule === moduleActionIds.length;

          return (
            <Card key={moduleName}>
              <div className="mb-2 flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5 dark:border-slate-800">
                <div className="min-w-0">
                  <h3 className="truncate text-xs font-bold text-slate-900 dark:text-white">
                    {moduleName}
                  </h3>
                  <p className="text-[10px] text-slate-500">
                    {grantedInModule}/{moduleActionIds.length} enabled
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!activeUserId}
                  onClick={() =>
                    setUserActionPermissionsBatch(activeUserId, moduleActionIds, !allInModuleGranted)
                  }
                  className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-700 hover:border-green-600 hover:text-green-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {allInModuleGranted ? (
                    <>
                      <CheckSquare className="h-3 w-3 text-green-700" />
                      Revoke
                    </>
                  ) : (
                    <>
                      <Square className="h-3 w-3" />
                      Grant
                    </>
                  )}
                </button>
              </div>

              <div className="space-y-1.5">
                {actions.map((action) => {
                  const isGranted = grantedSet.has(action.id);
                  return (
                    <button
                      key={action.id}
                      type="button"
                      disabled={!activeUserId}
                      onClick={() => toggleUserActionPermission(activeUserId, action.id)}
                      title={action.description}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left transition ${
                        isGranted
                          ? 'border-green-600 bg-emerald-50/70 dark:border-emerald-600 dark:bg-emerald-950/30'
                          : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900'
                      }`}
                    >
                      <span className="truncate text-[11px] font-semibold text-slate-900 dark:text-white">
                        {action.actionLabel}
                      </span>
                      <span
                        role="switch"
                        aria-checked={isGranted}
                        className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
                          isGranted
                            ? 'bg-green-700 dark:bg-emerald-600'
                            : 'bg-slate-300 dark:bg-slate-700'
                        }`}
                      >
                        <span
                          className={`inline-block h-3 w-3 transform rounded-full bg-white shadow-xs transition-transform ${
                            isGranted ? 'translate-x-3.5' : 'translate-x-0.5'
                          }`}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
