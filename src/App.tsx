import React from 'react';
import { DairyProvider, useDairy } from './context/DairyContext';
import { Shell } from './components/layout/Shell';
import { ToastContainer } from './components/ui/Common';
import { AuthAndSetupPage } from './pages/auth/AuthAndSetupPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import {
  AdminManagerOnboardModule,
  CompanyOnboardModule,
  FinanceTeamModule,
  InventoryPlantModule,
  ManagerCollectionModule,
  ManagerCentralSettingsModule,
  ManagerFarmerHistoryModule,
  ManagerFarmerKhataModule,
  ManagerOnboardModule,
  ManagerRateSheetModule,
  ProcurementModule,
  SalesModule,
  SetupModule,
} from './pages/ModuleHubPages';
import { ReportsPage } from './pages/reports/ReportsPage';
import { AdminAndSaasPage } from './pages/admin/AdminAndSaasPage';
import { AccessControlPage } from './pages/admin/AccessControlPage';
import { MyProfilePage } from './pages/auth/MyProfilePage';

const AppRouter: React.FC = () => {
  const { activeModule, isAuthenticated, roleView, loggedInManager } = useDairy();

  if (!isAuthenticated) {
    return <AuthAndSetupPage />;
  }

  const isManagerAllowedModule = (mod: typeof activeModule) => {
    if (mod === 'my_profile' || mod === 'farmer_khata' || mod === 'manager_settings' || mod === 'reports') {
      return true;
    }
    if (mod === 'farmer_onboard') return loggedInManager ? loggedInManager.permissions.farmerOnboard : true;
    if (mod === 'manager_collection') return loggedInManager ? loggedInManager.permissions.milkCollection : true;
    if (mod === 'milk_rate_sheet') return loggedInManager ? loggedInManager.permissions.rateSheet : true;
    if (mod === 'farmer_history') return loggedInManager ? loggedInManager.permissions.farmerHistory : true;
    return false;
  };

  const effectiveModule =
    roleView === 'manager' && !isManagerAllowedModule(activeModule)
      ? loggedInManager && !loggedInManager.permissions.farmerOnboard
        ? loggedInManager.permissions.milkCollection
          ? 'manager_collection'
          : loggedInManager.permissions.rateSheet
            ? 'milk_rate_sheet'
            : loggedInManager.permissions.farmerHistory
              ? 'farmer_history'
              : 'my_profile'
        : 'farmer_onboard'
      : activeModule;

  const renderModule = () => {
    switch (effectiveModule) {
      case 'dashboard':
        return <DashboardPage />;
      case 'company_onboard':
        return <CompanyOnboardModule />;
      case 'manager_onboard':
        return <AdminManagerOnboardModule />;
      case 'access_control':
        return <AccessControlPage />;
      case 'my_profile':
        return <MyProfilePage />;
      case 'farmer_onboard':
        return <ManagerOnboardModule />;
      case 'milk_rate_sheet':
        return <ManagerRateSheetModule />;
      case 'manager_collection':
        return <ManagerCollectionModule />;
      case 'farmer_history':
        return <ManagerFarmerHistoryModule />;
      case 'farmer_khata':
        return <ManagerFarmerKhataModule />;
      case 'manager_settings':
        return <ManagerCentralSettingsModule />;
      case 'procurement':
        return <ProcurementModule />;
      case 'sales':
        return <SalesModule />;
      case 'inventory_plant':
        return <InventoryPlantModule />;
      case 'finance_team':
        return <FinanceTeamModule />;
      case 'reports':
        return <ReportsPage />;
      case 'setup':
        return <SetupModule />;
      case 'superadmin':
        return <AdminAndSaasPage />;
      default:
        return <DashboardPage />;
    }
  };

  return <Shell>{renderModule()}</Shell>;
};

export function App() {
  return (
    <DairyProvider>
      <AppRouter />
      <ToastContainer />
    </DairyProvider>
  );
}

export default App;
