import React, { useState } from 'react';
import {
  Building2,
  Calculator,
  Droplets,
  Factory,
  History,
  Milk,
  Package,
  Settings,
  ShoppingCart,
  Table2,
  Truck,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { useDairy } from '../context/DairyContext';
import { ModuleTabsShell } from '../components/ui/ModuleTabsShell';
import { CompanyOnboardPage } from './admin/CompanyOnboardPage';
import { ManagerOnboardPage } from './admin/ManagerOnboardPage';
import { MilkCollectionPage } from './procurement/MilkCollectionPage';
import { ManagerMilkCollectionPage } from './manager/ManagerMilkCollectionPage';
import { ManagerFarmerHistoryPage } from './manager/ManagerFarmerHistoryPage';
import { ManagerFarmerKhataPage } from './manager/ManagerFarmerKhataPage';
import { ManagerCentralSettingsPage } from './manager/ManagerCentralSettingsPage';
import { FarmerOnboardPage } from './procurement/FarmerOnboardPage';
import { MilkRateSheetPage } from './procurement/MilkRateSheetPage';
import { FarmersPage } from './procurement/FarmersPage';
import { RateEnginePage } from './procurement/RateEnginePage';
import { MilkPurchasePage } from './procurement/MilkPurchasePage';
import { PosBillingPage } from './sales/PosBillingPage';
import { CustomersPage } from './sales/CustomersPage';
import { DeliveryPage } from './sales/DeliveryPage';
import { ProductsAndInventoryPage } from './inventory/ProductsAndInventoryPage';
import { ProcessingPage } from './inventory/ProcessingPage';
import { AccountingAndExpensesPage } from './finance/AccountingAndExpensesPage';
import { EmployeesPage } from './finance/EmployeesPage';
import { AuthAndSetupPage } from './auth/AuthAndSetupPage';

export const ProcurementModule: React.FC = () => {
  const { activeSubTab, openModule, roleView } = useDairy();

  const allTabs = [
    { id: 'collection', label: 'Daily Collection', icon: <Droplets className="h-3.5 w-3.5" /> },
    { id: 'onboard', label: 'Farmer Onboard', icon: <UserPlus className="h-3.5 w-3.5" /> },
    { id: 'rate_sheet', label: 'Milk Rate Sheet', icon: <Table2 className="h-3.5 w-3.5" /> },
    { id: 'farmers', label: 'Farmers List', icon: <Users className="h-3.5 w-3.5" /> },
    { id: 'rates', label: 'Milk Rates', icon: <Calculator className="h-3.5 w-3.5" /> },
    { id: 'purchases', label: 'Milk Purchase', icon: <Milk className="h-3.5 w-3.5" /> },
  ];

  // For Manager, highlight Farmer Onboard & Milk Rate Sheet right at the top tab bar
  const orderedTabs =
    roleView === 'manager'
      ? [allTabs[1], allTabs[2], allTabs[0], allTabs[3], allTabs[5]]
      : roleView === 'user'
        ? [allTabs[0], allTabs[2], allTabs[3]]
        : allTabs;

  const currentTab = orderedTabs.some((t) => t.id === activeSubTab) ? activeSubTab : orderedTabs[0].id;

  return (
    <ModuleTabsShell
      title="Milk & Farmers"
      tabs={orderedTabs}
      activeTab={currentTab}
      onTabChange={(id) => openModule('procurement', id)}
    >
      {currentTab === 'collection' && <MilkCollectionPage />}
      {currentTab === 'onboard' && <FarmerOnboardPage />}
      {currentTab === 'rate_sheet' && <MilkRateSheetPage />}
      {currentTab === 'farmers' && <FarmersPage />}
      {currentTab === 'rates' && <RateEnginePage />}
      {currentTab === 'purchases' && <MilkPurchasePage />}
    </ModuleTabsShell>
  );
};

export const SalesModule: React.FC = () => {
  const { activeSubTab, openModule } = useDairy();

  const tabs = [
    { id: 'pos', label: 'POS Billing', icon: <ShoppingCart className="h-3.5 w-3.5" /> },
    { id: 'customers', label: 'Customers', icon: <UserCheck className="h-3.5 w-3.5" /> },
    { id: 'delivery', label: 'Daily Delivery', icon: <Truck className="h-3.5 w-3.5" /> },
  ];
  const currentTab = tabs.some((t) => t.id === activeSubTab) ? activeSubTab : tabs[0].id;

  return (
    <ModuleTabsShell
      title="Sales & Delivery"
      tabs={tabs}
      activeTab={currentTab}
      onTabChange={(id) => openModule('sales', id)}
    >
      {currentTab === 'pos' && <PosBillingPage />}
      {currentTab === 'customers' && <CustomersPage />}
      {currentTab === 'delivery' && <DeliveryPage />}
    </ModuleTabsShell>
  );
};

export const InventoryPlantModule: React.FC = () => {
  const { activeSubTab, openModule, roleView } = useDairy();

  const allTabs = [
    { id: 'inventory', label: 'Products & Stock', icon: <Package className="h-3.5 w-3.5" /> },
    { id: 'processing', label: 'Make Products', icon: <Factory className="h-3.5 w-3.5" /> },
  ];
  const tabs = roleView === 'user' ? allTabs.slice(0, 1) : allTabs;
  const currentTab = tabs.some((t) => t.id === activeSubTab) ? activeSubTab : tabs[0].id;

  return (
    <ModuleTabsShell
      title="Stock & Processing"
      tabs={tabs}
      activeTab={currentTab}
      onTabChange={(id) => openModule('inventory_plant', id)}
    >
      {currentTab === 'inventory' && <ProductsAndInventoryPage />}
      {currentTab === 'processing' && <ProcessingPage />}
    </ModuleTabsShell>
  );
};

export const FinanceTeamModule: React.FC = () => {
  const { activeSubTab, openModule } = useDairy();

  const tabs = [
    { id: 'accounting', label: 'Payments & Expenses', icon: <Wallet className="h-3.5 w-3.5" /> },
    { id: 'employees', label: 'Staff & Salary', icon: <Users className="h-3.5 w-3.5" /> },
  ];
  const currentTab = tabs.some((t) => t.id === activeSubTab) ? activeSubTab : tabs[0].id;

  return (
    <ModuleTabsShell
      title="Accounts & Staff"
      tabs={tabs}
      activeTab={currentTab}
      onTabChange={(id) => openModule('finance_team', id)}
    >
      {currentTab === 'accounting' && <AccountingAndExpensesPage />}
      {currentTab === 'employees' && <EmployeesPage />}
    </ModuleTabsShell>
  );
};

export const SetupModule: React.FC = () => {
  return <AuthAndSetupPage />;
};

export const ManagerOnboardModule: React.FC = () => {
  return (
    <ModuleTabsShell
      title="Farmer Onboard"
      tabs={[{ id: 'onboard', label: 'New Farmer Registration', icon: <UserPlus className="h-3.5 w-3.5" /> }]}
      activeTab="onboard"
      onTabChange={() => {}}
    >
      <FarmerOnboardPage />
    </ModuleTabsShell>
  );
};

export const ManagerCollectionModule: React.FC = () => {
  return (
    <ModuleTabsShell
      title="Milk Collection"
      tabs={[{ id: 'collect', label: 'Daily Milk Collection', icon: <Droplets className="h-3.5 w-3.5" /> }]}
      activeTab="collect"
      onTabChange={() => {}}
    >
      <ManagerMilkCollectionPage />
    </ModuleTabsShell>
  );
};

export const ManagerRateSheetModule: React.FC = () => {
  const [sheetViewMode, setSheetViewMode] = useState<'list' | 'sheet'>('list');

  return (
    <ModuleTabsShell
      title="Milk Rate Sheet"
      tabs={[{ id: 'sheet', label: 'Rate Sheets', icon: <Table2 className="h-3.5 w-3.5" /> }]}
      activeTab="sheet"
      onTabChange={() => {}}
      onBack={sheetViewMode === 'sheet' ? () => setSheetViewMode('list') : undefined}
    >
      <MilkRateSheetPage
        viewMode={sheetViewMode}
        onViewModeChange={setSheetViewMode}
      />
    </ModuleTabsShell>
  );
};

export const CompanyOnboardModule: React.FC = () => {
  const { activeSubTab, openModule } = useDairy();

  const showSettings = activeSubTab === 'settings' || activeSubTab === 'plans';

  return (
    <ModuleTabsShell
      title={showSettings ? 'Company Onboard • Plan & Pricing Settings' : 'Company Onboard'}
      tabs={[{ id: 'companies', label: 'Companies & Active Status', icon: <Building2 className="h-3.5 w-3.5" /> }]}
      activeTab="companies"
      onTabChange={() => {}}
      onBack={showSettings ? () => openModule('company_onboard', 'companies') : undefined}
      rightSlot={
        showSettings ? (
          <button
            type="button"
            onClick={() => openModule('company_onboard', 'companies')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-xs hover:border-green-600 hover:bg-green-50 hover:text-green-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Building2 className="h-4 w-4" />
            Back to Companies
          </button>
        ) : (
          <button
            type="button"
            onClick={() => openModule('company_onboard', 'settings')}
            title="Plan & Pricing Settings"
            aria-label="Plan & Pricing Settings"
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-slate-700 shadow-xs transition-all hover:border-green-600 hover:bg-green-50 hover:text-green-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-emerald-500 dark:hover:bg-slate-800 dark:hover:text-emerald-400"
          >
            <Settings className="h-4 w-4" />
          </button>
        )
      }
    >
      <CompanyOnboardPage activeTab={showSettings ? 'settings' : 'companies'} />
    </ModuleTabsShell>
  );
};

export const AdminManagerOnboardModule: React.FC = () => {
  return (
    <ModuleTabsShell
      title="Manager Onboard"
      tabs={[{ id: 'managers', label: 'Managers & Branch Access', icon: <UserCog className="h-3.5 w-3.5" /> }]}
      activeTab="managers"
      onTabChange={() => {}}
    >
      <ManagerOnboardPage />
    </ModuleTabsShell>
  );
};

export const ManagerFarmerHistoryModule: React.FC = () => {
  return (
    <ModuleTabsShell
      title="Farmer History"
      tabs={[
        {
          id: 'history',
          label: 'Milk Collection History, FAT/LR & Daily Records',
          icon: <History className="h-3.5 w-3.5" />,
        },
      ]}
      activeTab="history"
      onTabChange={() => {}}
    >
      <ManagerFarmerHistoryPage />
    </ModuleTabsShell>
  );
};

export const ManagerFarmerKhataModule: React.FC = () => {
  return (
    <ModuleTabsShell
      title="Farmer Khata, Payments & Purchases"
      tabs={[
        {
          id: 'khata',
          label: 'Feed Purchases, Advance & Payouts, Khata Passbook',
          icon: <Wallet className="h-3.5 w-3.5" />,
        },
      ]}
      activeTab="khata"
      onTabChange={() => {}}
    >
      <ManagerFarmerKhataPage />
    </ModuleTabsShell>
  );
};

export const ManagerCentralSettingsModule: React.FC = () => {
  return (
    <ModuleTabsShell
      title="Settings & Control Center"
      tabs={[
        {
          id: 'settings',
          label: 'Central Master Data, Price Versions, Roles & Backups',
          icon: <Settings className="h-3.5 w-3.5" />,
        },
      ]}
      activeTab="settings"
      onTabChange={() => {}}
    >
      <ManagerCentralSettingsPage />
    </ModuleTabsShell>
  );
};
