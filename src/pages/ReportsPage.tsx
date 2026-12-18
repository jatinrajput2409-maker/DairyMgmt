import React, { useMemo, useState } from 'react';
import { FileSpreadsheet, FileText } from 'lucide-react';
import { useDairy } from '../context/DairyContext';
import { Card, exportToExcel, exportToPdf, formatINR } from '../components/ui/Common';
import { TODAY, YESTERDAY } from '../data/mockData';
import {
  buildLedgerWithRunningBalance,
  buildPendingBalanceReport,
  computeFarmerFinancialSummary,
} from '../utils/farmerLedger';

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
    reports: ['Payment & Cashbook Report', 'Expenses Breakdown Report', 'Profit & Loss Summary', 'GST Tax Summary Report'],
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

export const ReportsPage: React.FC = () => {
  const {
    collections,
    farmers,
    purchases,
    posInvoices,
    customers,
    deliveries,
    processingBatches,
    products,
    payments,
    expenses,
    employees,
    farmerLedgerEntries,
    farmerPurchases,
    farmerPayments,
  } = useDairy();

  const [selectedCategory, setSelectedCategory] = useState<ReportCategory>('Milk Collection');
  const [selectedReport, setSelectedReport] = useState<ReportType>('Milk Collection Report');
  const [fromDate, setFromDate] = useState(YESTERDAY);
  const [toDate, setToDate] = useState(TODAY);

  const reportData = useMemo(() => {
    switch (selectedReport) {
      case 'Milk Collection Report':
      case 'FAT & SNF Quality Report':
      case 'Morning / Evening Shift Report':
        return {
          headers: ['Receipt', 'Date', 'Shift', 'Farmer', 'Type', 'Qty (L)', 'FAT %', 'SNF %', 'Rate/L', 'Total ₹'],
          rows: collections.map((c) => [c.receiptNo, c.date, c.shift, c.farmerName, c.milkType, c.quantityL, c.fat, c.snf, c.ratePerL, c.totalAmount]),
        };
      case 'Farmer-wise Collection Report':
        return {
          headers: ['Farmer Code', 'Name', 'Village', 'Category', 'Total Supplied (L)', 'Pending Payout (₹)'],
          rows: farmers.map((f) => [f.code, f.name, f.village, f.category, f.totalSuppliedL, f.pendingBalance]),
        };
      case 'Milk Purchases Report':
        return {
          headers: ['Invoice', 'Date', 'Supplier', 'Milk Type', 'Qty (L)', 'Total ₹', 'Paid ₹', 'Status'],
          rows: purchases.map((p) => [p.invoiceNo, p.date, p.supplierName, p.milkType, p.quantityL, p.totalAmount, p.paidAmount, p.paymentStatus]),
        };
      case 'Milk & POS Sales Report':
      case 'GST Tax Summary Report':
        return {
          headers: ['Invoice No', 'Date/Time', 'Customer', 'Subtotal ₹', 'Discount ₹', 'GST ₹', 'Grand Total ₹', 'Mode'],
          rows: posInvoices.map((i) => [i.invoiceNo, i.dateTime, i.customerName, i.subtotal, i.discount, i.gstAmount, i.grandTotal, i.paymentMode]),
        };
      case 'Customer-wise Sales & Dues':
        return {
          headers: ['Code', 'Customer', 'Route', 'Category', 'Daily Qty (L)', 'Pending Dues (₹)'],
          rows: customers.map((c) => [c.code, c.name, c.route, c.category, c.dailyQtyL, c.pendingDues]),
        };
      case 'Delivery Performance Report':
        return {
          headers: ['Date', 'Shift', 'Route', 'Executive', 'Customer', 'Scheduled L', 'Delivered L', 'Status'],
          rows: deliveries.map((d) => [d.date, d.shift, d.route, d.deliveryPerson, d.customerName, d.scheduledQtyL, d.deliveredQtyL, d.status]),
        };
      case 'Milk Processing Yield Report':
        return {
          headers: ['Batch', 'Date', 'Raw Milk', 'Input L', 'Product', 'Yield %', 'Output Qty', 'Loss L', 'Cost ₹'],
          rows: processingBatches.map((b) => [b.batchNo, b.date, b.rawMilkType, b.inputMilkL, b.targetProduct, b.expectedYieldPct, b.outputQty, b.processingLossL, b.processingCost]),
        };
      case 'Product & Milk Stock Report':
        return {
          headers: ['SKU', 'Product', 'Category', 'Batch', 'Expiry', 'Stock', 'Cost ₹', 'Selling ₹'],
          rows: products.map((p) => [p.sku, p.name, p.category, p.batchNo, p.expiryDate, p.stockQty, p.purchasePrice, p.sellingPrice]),
        };
      case 'Payment & Cashbook Report':
        return {
          headers: ['Voucher', 'Date', 'Party Type', 'Party', 'Direction', 'Mode', 'Amount ₹'],
          rows: payments.map((p) => [p.voucherNo, p.date, p.partyType, p.partyName, p.direction, p.mode, p.amount]),
        };
      case 'Expenses Breakdown Report':
        return {
          headers: ['Receipt', 'Date', 'Category', 'Description', 'Mode', 'Amount ₹'],
          rows: expenses.map((e) => [e.receiptNo, e.date, e.category, e.title, e.mode, e.amount]),
        };
      case 'Farmer Monthly Statement': {
        const monthValue = (fromDate || TODAY).slice(0, 7);
        const mFrom = `${monthValue}-01`;
        const mTo = `${monthValue}-31`;
        return {
          headers: [
            'Farmer ID',
            'Farmer Name',
            'Village',
            'Milk Earnings ₹',
            'Payments Made ₹',
            'Khata Purchases ₹',
            'Other Deductions ₹',
            'Cash/UPI Purchases ₹',
            'Closing Payable ₹',
            'Advance Receivable ₹',
          ],
          rows: farmers.map((f) => {
            const fEntries = farmerLedgerEntries.filter((e) => e.farmerId === f.id);
            const fPurchases = farmerPurchases.filter((p) => p.farmerId === f.id);
            const monthSum = computeFarmerFinancialSummary(fEntries, fPurchases, mFrom, mTo);
            const lifeSum = computeFarmerFinancialSummary(fEntries, fPurchases);
            return [
              f.code,
              f.name,
              f.village,
              monthSum.totalMilkEarnings,
              monthSum.totalPaymentsMade,
              monthSum.balanceDeductedPurchases,
              monthSum.totalOtherDeductions,
              monthSum.cashUpiPurchases,
              lifeSum.netBalancePayable,
              lifeSum.advanceReceivable,
            ];
          }),
        };
      }
      case 'Farmer Payment Report': {
        const list = farmerPayments.filter((p) => {
          if (fromDate && p.paymentDate < fromDate) return false;
          if (toDate && p.paymentDate > toDate) return false;
          return true;
        });
        return {
          headers: [
            'Receipt No',
            'Voucher',
            'Date',
            'Farmer ID',
            'Farmer Name',
            'Method',
            'Reference',
            'Amount ₹',
            'Remaining Bal ₹',
            'Status',
            'Added By',
          ],
          rows: list.map((p) => [
            p.receiptNo,
            p.voucherNo,
            p.paymentDate,
            p.farmerCode,
            p.farmerName,
            p.method,
            p.reference,
            p.amount,
            p.remainingBalance,
            p.status,
            p.addedBy,
          ]),
        };
      }
      case 'Feed Purchase Report': {
        const list = farmerPurchases.filter((p) => {
          if (fromDate && p.purchaseDate < fromDate) return false;
          if (toDate && p.purchaseDate > toDate) return false;
          return true;
        });
        return {
          headers: [
            'Purchase No',
            'Date',
            'Farmer ID',
            'Farmer Name',
            'Category',
            'Product',
            'Qty',
            'Unit',
            'Unit Price ₹',
            'Total ₹',
            'Payment Type',
            'Khata Deducted',
            'Status',
          ],
          rows: list.map((p) => [
            p.purchaseNo,
            p.purchaseDate,
            p.farmerCode,
            p.farmerName,
            p.category,
            p.productName,
            p.quantity,
            p.unit,
            p.unitPrice,
            p.totalAmount,
            p.paymentType,
            p.deductedFromBalance ? 'Yes' : 'No',
            p.status,
          ]),
        };
      }
      case 'Pending Balance Report': {
        const rows = buildPendingBalanceReport(farmers, farmerLedgerEntries, farmerPurchases);
        return {
          headers: [
            'Farmer ID',
            'Farmer Name',
            'Village',
            'Mobile',
            'Milk Earnings ₹',
            'Payments Made ₹',
            'Khata Purchases ₹',
            'Other Deductions ₹',
            'Credit Pending ₹',
            'Net Payable ₹',
            'Advance Receivable ₹',
          ],
          rows: rows.map((r) => [
            r.code,
            r.name,
            r.village,
            r.mobile,
            r.milkEarnings,
            r.paymentsMade,
            r.balanceDeductedPurchases,
            r.otherDeductions,
            r.creditPendingPurchases,
            r.netPayable,
            r.advanceReceivable,
          ]),
        };
      }
      case 'Date-wise Ledger Report': {
        const rows = farmers.flatMap((f) =>
          buildLedgerWithRunningBalance(
            farmerLedgerEntries.filter((e) => e.farmerId === f.id)
          )
            .filter((e) => {
              if (fromDate && e.date < fromDate) return false;
              if (toDate && e.date > toDate) return false;
              return true;
            })
            .map((e) => [
              e.dateTime,
              e.transactionId,
              f.name,
              e.transactionType,
              e.description,
              e.creditAmount,
              e.debitAmount,
              e.runningBalance < 0
                ? `${Math.abs(e.runningBalance)} (Adv)`
                : `${e.runningBalance} (Pay)`,
              e.paymentMethod,
              e.status,
              e.addedBy,
            ])
        );
        return {
          headers: [
            'Date & Time',
            'Transaction ID',
            'Farmer',
            'Type',
            'Description',
            'Credit ₹',
            'Debit ₹',
            'Running Balance ₹',
            'Method',
            'Status',
            'Added By',
          ],
          rows,
        };
      }
      case 'Employee Payroll & Attendance':
        return {
          headers: ['Code', 'Name', 'Role', 'Desk / Route', 'Monthly Salary ₹', 'Attendance'],
          rows: employees.map((e) => [e.empCode, e.name, e.role, e.assignedRouteOrDesk, e.salaryMonthly, e.attendanceToday]),
        };
      default: {
        const sales = posInvoices.reduce((s, i) => s + i.grandTotal, 0) + deliveries.reduce((s, d) => s + d.amount, 0);
        const procCost = collections.reduce((s, c) => s + c.totalAmount, 0);
        const expCost = expenses.reduce((s, e) => s + e.amount, 0);
        return {
          headers: ['Line Item', 'Period', 'Amount (INR)'],
          rows: [
            ['Gross Sales (POS + Delivery)', `${fromDate} to ${toDate}`, formatINR(sales)],
            ['Milk Procurement Cost', `${fromDate} to ${toDate}`, formatINR(procCost)],
            ['Operating Expenses', `${fromDate} to ${toDate}`, formatINR(expCost)],
            ['Estimated Net Margin', `${fromDate} to ${toDate}`, formatINR(sales - expCost)],
          ],
        };
      }
    }
  }, [selectedReport, collections, farmers, purchases, posInvoices, customers, deliveries, processingBatches, products, payments, expenses, employees, farmerLedgerEntries, farmerPurchases, farmerPayments, fromDate, toDate]);

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-3.5 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Reports & Analytics</h1>
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-green-800 dark:bg-emerald-950/60 dark:text-emerald-300">
            {REPORT_TYPES.length} Reports
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() =>
              exportToExcel(
                selectedReport.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                selectedReport,
                reportData.headers,
                reportData.rows
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export Excel
          </button>
          <button
            onClick={() =>
              exportToPdf(selectedReport, reportData.headers, reportData.rows)
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800"
          >
            <FileText className="h-4 w-4" />
            Export PDF
          </button>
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
          {REPORT_CATEGORIES.find((c) => c.name === selectedCategory)?.reports.map((rep) => {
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

      {/* Full-Width Report Viewer */}
      <Card
        title={selectedReport}
        subtitle={`Date range: ${fromDate} to ${toDate} • ${reportData.rows.length} records`}
        action={
          <div className="no-print flex flex-wrap items-center gap-2 text-xs">
            <select
              value={selectedReport}
              onChange={(e) => setSelectedReport(e.target.value as ReportType)}
              aria-label="Select Report"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {(REPORT_CATEGORIES.find((c) => c.name === selectedCategory)?.reports ?? []).map((rep) => (
                <option key={rep} value={rep}>
                  {rep}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="rounded-lg border border-slate-200 px-2 py-1 dark:border-slate-700 dark:bg-slate-800"
              />
              <span>to</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="rounded-lg border border-slate-200 px-2 py-1 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>
        }
      >
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-green-700 capitalize text-white dark:bg-emerald-800 dark:text-white">
              <tr>
                {reportData.headers.map((h) => (
                  <th key={h} className="whitespace-nowrap px-3.5 py-2.5 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {reportData.rows.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  {row.map((cell, ci) => (
                    <td key={ci} className="whitespace-nowrap px-3.5 py-2.5 text-slate-700 dark:text-slate-200">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
