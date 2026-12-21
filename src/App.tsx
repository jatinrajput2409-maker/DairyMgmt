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
  const { activeModule, isAuthenticated } = useDairy();

  if (!isAuthenticated) {
    return <AuthAndSetupPage />;
  }

  const renderModule = () => {
    switch (activeModule) {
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
