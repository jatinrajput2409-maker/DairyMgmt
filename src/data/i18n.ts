import type { Language, MainModuleId, NavPage, UserRoleView } from '../types/erp';

export const ROLE_LABELS: Record<UserRoleView, { en: string; hi: string; short: string }> = {
  superadmin: { en: 'Super Admin', hi: 'सुपर एडमिन', short: 'All Dairies' },
  admin: { en: 'Owner / Admin', hi: 'मालिक / एडमिन', short: 'Full Access' },
  manager: { en: 'Manager', hi: 'मैनेजर', short: 'Branch' },
  user: { en: 'Staff', hi: 'स्टाफ', short: 'Daily Work' },
};

export const TRANSLATIONS: Record<
  Language,
  {
    appName: string;
    quickCollection: string;
    posBilling: string;
    searchPlaceholder: string;
    allBranches: string;
    modules: Record<MainModuleId, string>;
    nav: Record<NavPage, string>;
  }
> = {
  en: {
    appName: 'Smart Dairy ERP',
    quickCollection: 'Add Milk',
    posBilling: 'New Bill',
    searchPlaceholder: 'Search (Ctrl+K)...',
    allBranches: 'All Branches',
    modules: {
      dashboard: 'Dashboard',
      company_onboard: 'Company Onboard',
      manager_onboard: 'Manager Onboard',
      access_control: 'Access Control',
      farmer_onboard: 'Farmer Onboard',
      milk_rate_sheet: 'Milk Rate Sheet',
      manager_collection: 'Milk Collection',
      farmer_history: 'Farmer History',
      farmer_khata: 'Khata & Payments',
      manager_settings: 'Settings & Control',
      procurement: 'Milk & Farmers',
      sales: 'Sales & Delivery',
      inventory_plant: 'Stock & Processing',
      finance_team: 'Accounts & Staff',
      reports: 'Reports',
      setup: 'Shop Setup',
      superadmin: 'Super Admin',
    },
    nav: {
      dashboard: 'Dashboard',
      company_onboard: 'Company Onboard',
      manager_onboard: 'Manager Onboard',
      access_control: 'Access Control',
      collection: 'Daily Collection',
      onboard: 'Farmer Onboard',
      rate_sheet: 'Milk Rate Sheet',
      farmers: 'Farmers List',
      rates: 'Milk Rates',
      purchases: 'Milk Purchase',
      customers: 'Customers',
      delivery: 'Daily Delivery',
      pos: 'POS Billing',
      inventory: 'Products & Stock',
      processing: 'Make Products',
      accounting: 'Payments & Expenses',
      employees: 'Staff & Salary',
      reports: 'Reports',
      admin: 'Super Admin',
      setup: 'Shop Setup',
    },
  },
  hi: {
    appName: 'स्मार्ट डेयरी ERP',
    quickCollection: 'दूध जोड़ें',
    posBilling: 'नया बिल',
    searchPlaceholder: 'खोजें (Ctrl+K)...',
    allBranches: 'सभी शाखाएँ',
    modules: {
      dashboard: 'डैशबोर्ड',
      company_onboard: 'कंपनी ऑनबोर्ड (Company)',
      manager_onboard: 'मैनेजर ऑनबोर्ड (Manager)',
      access_control: 'एक्सेस कंट्रोल (Access)',
      farmer_onboard: 'किसान जोड़ें (Onboard)',
      milk_rate_sheet: 'दूध रेट शीट (FAT/LR)',
      manager_collection: 'दूध संग्रह (Collection)',
      farmer_history: 'किसान इतिहास (History)',
      farmer_khata: 'खाता और पेमेंट',
      manager_settings: 'सेटिंग्स और कंट्रोल',
      procurement: 'दूध और किसान',
      sales: 'बिक्री और डिलीवरी',
      inventory_plant: 'स्टॉक और प्रोसेसिंग',
      finance_team: 'हिसाब और स्टाफ',
      reports: 'रिपोर्ट्स',
      setup: 'दुकान सेटअप',
      superadmin: 'सुपर एडमिन',
    },
    nav: {
      dashboard: 'डैशबोर्ड',
      company_onboard: 'कंपनी ऑनबोर्ड',
      manager_onboard: 'मैनेजर ऑनबोर्ड',
      access_control: 'एक्सेस कंट्रोल',
      collection: 'रोज़ाना दूध संग्रह',
      onboard: 'किसान जोड़ें (Onboard)',
      rate_sheet: 'दूध रेट शीट (FAT/LR)',
      farmers: 'किसानों की सूची',
      rates: 'दूध के रेट',
      purchases: 'दूध खरीद',
      customers: 'ग्राहक',
      delivery: 'रोज़ाना डिलीवरी',
      pos: 'बिलिंग (POS)',
      inventory: 'सामान और स्टॉक',
      processing: 'दूध से उत्पाद बनाएं',
      accounting: 'पेमेंट और खर्च',
      employees: 'स्टाफ और सैलरी',
      reports: 'रिपोर्ट्स',
      admin: 'सुपर एडमिन',
      setup: 'दुकान सेटअप',
    },
  },
};
