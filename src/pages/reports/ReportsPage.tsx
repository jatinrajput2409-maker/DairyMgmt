import React, { useState } from 'react';
import type { ReportPageProps } from '../../components/reports/ReportPageLayout';
import { TODAY, YESTERDAY } from '../../data/mockData';

import { MilkCollectionReportPage } from './milk-collection/MilkCollectionReportPage';
import { FarmerWiseCollectionReportPage } from './milk-collection/FarmerWiseCollectionReportPage';
import { FatSnfQualityReportPage } from './milk-collection/FatSnfQualityReportPage';
import { ShiftCollectionReportPage } from './milk-collection/ShiftCollectionReportPage';
import { MilkPurchasesReportPage } from './milk-collection/MilkPurchasesReportPage';

import { MilkPosSalesReportPage } from './sales/MilkPosSalesReportPage';
import { CustomerSalesDuesReportPage } from './sales/CustomerSalesDuesReportPage';
import { DeliveryPerformanceReportPage } from './sales/DeliveryPerformanceReportPage';

import { MilkProcessingYieldReportPage } from './inventory/MilkProcessingYieldReportPage';
import { ProductMilkStockReportPage } from './inventory/ProductMilkStockReportPage';

import { PaymentCashbookReportPage } from './finance/PaymentCashbookReportPage';
import { ExpensesBreakdownReportPage } from './finance/ExpensesBreakdownReportPage';
import { ProfitLossSummaryReportPage } from './finance/ProfitLossSummaryReportPage';
import { GstTaxSummaryReportPage } from './finance/GstTaxSummaryReportPage';

import { FarmerMonthlyStatementReportPage } from './khata/FarmerMonthlyStatementReportPage';
import { FarmerPaymentReportPage } from './khata/FarmerPaymentReportPage';
import { FeedPurchaseReportPage } from './khata/FeedPurchaseReportPage';
import { PendingBalanceReportPage } from './khata/PendingBalanceReportPage';
import { DateWiseLedgerReportPage } from './khata/DateWiseLedgerReportPage';

import { EmployeePayrollAttendanceReportPage } from './hr/EmployeePayrollAttendanceReportPage';

const REPORT_CATEGORIES = [
  {
    name: 'Milk Collection',
    reports: [
      'Milk Collection Report',
      'Farmer-wise Collection Report',
      'FAT & SNF Quality Report',
      'Morning / Evening Shift Report',
      'Milk Purchases Report',
    ],
  },
  {
    name: 'Sales & Delivery',
    reports: [
      'Milk & POS Sales Report',
      'Customer-wise Sales & Dues',
      'Delivery Performance Report',
    ],
  },
  {
    name: 'Stock & Processing',
    reports: ['Milk Processing Yield Report', 'Product & Milk Stock Report'],
  },
  {
    name: 'Finance',
    reports: [
      'Payment & Cashbook Report',
      'Expenses Breakdown Report',
      'Profit & Loss Summary',
      'GST Tax Summary Report',
    ],
  },
  {
    name: 'Khata & Payment',
    reports: [
      'Farmer Monthly Statement',
      'Farmer Payment Report',
      'Feed Purchase Report',
      'Pending Balance Report',
      'Date-wise Ledger Report',
    ],
  },
  {
    name: 'HR',
    reports: ['Employee Payroll & Attendance'],
  },
] as const;

const REPORT_TYPES = REPORT_CATEGORIES.flatMap((c) => c.reports) as readonly string[];
type ReportType = (typeof REPORT_TYPES)[number];
type ReportCategory = (typeof REPORT_CATEGORIES)[number]['name'];

const REPORT_COMPONENTS: Record<ReportType, React.FC<ReportPageProps>> = {
  'Milk Collection Report': MilkCollectionReportPage,
  'Farmer-wise Collection Report': FarmerWiseCollectionReportPage,
  'FAT & SNF Quality Report': FatSnfQualityReportPage,
  'Morning / Evening Shift Report': ShiftCollectionReportPage,
  'Milk Purchases Report': MilkPurchasesReportPage,
  'Milk & POS Sales Report': MilkPosSalesReportPage,
  'Customer-wise Sales & Dues': CustomerSalesDuesReportPage,
  'Delivery Performance Report': DeliveryPerformanceReportPage,
  'Milk Processing Yield Report': MilkProcessingYieldReportPage,
  'Product & Milk Stock Report': ProductMilkStockReportPage,
  'Payment & Cashbook Report': PaymentCashbookReportPage,
  'Expenses Breakdown Report': ExpensesBreakdownReportPage,
  'Profit & Loss Summary': ProfitLossSummaryReportPage,
  'GST Tax Summary Report': GstTaxSummaryReportPage,
  'Farmer Monthly Statement': FarmerMonthlyStatementReportPage,
  'Farmer Payment Report': FarmerPaymentReportPage,
  'Feed Purchase Report': FeedPurchaseReportPage,
  'Pending Balance Report': PendingBalanceReportPage,
  'Date-wise Ledger Report': DateWiseLedgerReportPage,
  'Employee Payroll & Attendance': EmployeePayrollAttendanceReportPage,
};

export const ReportsPage: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<ReportCategory>('Milk Collection');
  const [selectedReport, setSelectedReport] = useState<ReportType>('Milk Collection Report');
  const [fromDate, setFromDate] = useState(YESTERDAY);
  const [toDate, setToDate] = useState(TODAY);

  const categoryReports =
    REPORT_CATEGORIES.find((c) => c.name === selectedCategory)?.reports ?? [];
  const ActiveReportComponent =
    REPORT_COMPONENTS[selectedReport] || MilkCollectionReportPage;

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-3.5 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Reports & Analytics</h1>
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-green-800 dark:bg-emerald-950/60 dark:text-emerald-300">
            {REPORT_TYPES.length} Separate Report Pages
          </span>
        </div>
      </div>

      {/* Category Tabs + Sub-section Reports */}
      <div className="no-print space-y-2 rounded-2xl border border-slate-200/80 bg-white p-2 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-nowrap gap-1.5 overflow-x-auto pb-1.5 [scrollbar-width:thin]">
          {REPORT_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.name;
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.name);
                  setSelectedReport(cat.reports[0]);
                }}
                className={`shrink-0 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-green-700 text-white shadow-xs dark:bg-emerald-700'
                    : 'bg-slate-50 text-slate-600 hover:bg-green-50 hover:text-green-800 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-emerald-300'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>

        <div className="flex flex-nowrap gap-1.5 overflow-x-auto border-t border-slate-100 pt-2 pb-1.5 [scrollbar-width:thin] dark:border-slate-800">
          {categoryReports.map((rep) => {
            const active = selectedReport === rep;
            return (
              <button
                key={rep}
                type="button"
                onClick={() => setSelectedReport(rep)}
                className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-emerald-50 text-green-800 ring-1 ring-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800'
                    : 'bg-slate-50 text-slate-600 hover:bg-green-50 hover:text-green-800 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-emerald-300'
                }`}
              >
                {rep}
              </button>
            );
          })}
        </div>
      </div>

      {/* Dedicated Report Page */}
      <ActiveReportComponent
        fromDate={fromDate}
        toDate={toDate}
        onFromDateChange={setFromDate}
        onToDateChange={setToDate}
        reportOptions={categoryReports}
        selectedReport={selectedReport}
        onSelectReport={(rep) => setSelectedReport(rep as ReportType)}
      />
    </div>
  );
};
