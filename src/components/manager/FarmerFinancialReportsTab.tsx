import React, { useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  FileText,
  Printer,
  RotateCcw,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import { useDairy } from '../../context/DairyContext';
import { Badge, Card, exportToExcel, exportToPdf, formatINR } from '../ui/Common';
import type { Farmer } from '../../types/erp';
import { TODAY } from '../../data/mockData';
import {
  buildLedgerWithRunningBalance,
  buildPendingBalanceReport,
  computeFarmerFinancialSummary,
} from '../../utils/farmerLedger';

type ReportKind =
  | 'MONTHLY_STATEMENT'
  | 'PAYMENT_REPORT'
  | 'FEED_PURCHASE_REPORT'
  | 'PENDING_BALANCE_REPORT'
  | 'DATE_WISE_LEDGER_REPORT';

const REPORT_OPTIONS: Array<{ id: ReportKind; label: string; desc: string }> = [
  {
    id: 'MONTHLY_STATEMENT',
    label: 'Farmer Monthly Statement',
    desc: 'Monthly earnings, purchases, deductions, payments & closing balance',
  },
  {
    id: 'PAYMENT_REPORT',
    label: 'Farmer Payment Report',
    desc: 'Complete payout vouchers, methods, references & balance history',
  },
  {
    id: 'FEED_PURCHASE_REPORT',
    label: 'Feed Purchase Report',
    desc: 'Cattle feed, khal, fodder & supplements with payment mode breakdown',
  },
  {
    id: 'PENDING_BALANCE_REPORT',
    label: 'Pending Balance Report',
    desc: 'Branch-wide farmer net payable & advance receivable summary',
  },
  {
    id: 'DATE_WISE_LEDGER_REPORT',
    label: 'Date-wise Ledger Report',
    desc: 'Chronological khata passbook with Credit, Debit & Running Balance',
  },
];

export const FarmerFinancialReportsTab: React.FC<{
  selectedFarmer: Farmer | undefined;
  visibleFarmers: Farmer[];
}> = ({ selectedFarmer, visibleFarmers }) => {
  const {
    farmerLedgerEntries,
    farmerPurchases,
    farmerPayments,
    auditLogs,
    roleView,
    effectiveLedgerPermissions,
    updateManagerLedgerPermissions,
    resetLedgerDemoData,
  } = useDairy();

  const [reportType, setReportType] = useState<ReportKind>('MONTHLY_STATEMENT');
  const [scope, setScope] = useState<'SELECTED' | 'BRANCH'>('SELECTED');
  const [monthValue, setMonthValue] = useState(TODAY.slice(0, 7));
  const [fromDate, setFromDate] = useState(() => {
    const d = new Date(`${TODAY}T00:00:00`);
    d.setDate(d.getDate() - 29);
    return d.toISOString().slice(0, 10);
  });
  const [toDate, setToDate] = useState(TODAY);

  const visibleFarmerIds = useMemo(
    () => new Set(visibleFarmers.map((f) => f.id)),
    [visibleFarmers]
  );

  const reportPayload = useMemo(() => {
    const useSingle = scope === 'SELECTED' && selectedFarmer;

    if (reportType === 'MONTHLY_STATEMENT') {
      const mFrom = `${monthValue}-01`;
      const mTo = `${monthValue}-31`;
      const targetFarmers = useSingle && selectedFarmer ? [selectedFarmer] : visibleFarmers;
      const rows = targetFarmers.map((f) => {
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
      });
      return {
        title: `Farmer Monthly Statement (${monthValue})`,
        filename: `farmer-monthly-statement-${monthValue}`,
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
        rows,
      };
    }

    if (reportType === 'PAYMENT_REPORT') {
      const list = farmerPayments.filter((p) => {
        if (!visibleFarmerIds.has(p.farmerId)) return false;
        if (useSingle && p.farmerId !== selectedFarmer.id) return false;
        if (fromDate && p.paymentDate < fromDate) return false;
        if (toDate && p.paymentDate > toDate) return false;
        return true;
      });
      return {
        title: `Farmer Payment Report (${fromDate} to ${toDate})`,
        filename: `farmer-payment-report-${fromDate}-to-${toDate}`,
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

    if (reportType === 'FEED_PURCHASE_REPORT') {
      const list = farmerPurchases.filter((p) => {
        if (!visibleFarmerIds.has(p.farmerId)) return false;
        if (useSingle && p.farmerId !== selectedFarmer.id) return false;
        if (fromDate && p.purchaseDate < fromDate) return false;
        if (toDate && p.purchaseDate > toDate) return false;
        return true;
      });
      return {
        title: `Feed & Product Purchase Report (${fromDate} to ${toDate})`,
        filename: `feed-purchase-report-${fromDate}-to-${toDate}`,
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

    if (reportType === 'PENDING_BALANCE_REPORT') {
      const rows = buildPendingBalanceReport(
        visibleFarmers,
        farmerLedgerEntries,
        farmerPurchases
      );
      return {
        title: `Farmer Pending Balance & Advance Report (${TODAY})`,
        filename: `farmer-pending-balance-${TODAY}`,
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

    // DATE_WISE_LEDGER_REPORT
    const targetFarmerId = selectedFarmer?.id || visibleFarmers[0]?.id;
    const entriesWithBal = buildLedgerWithRunningBalance(
      farmerLedgerEntries.filter((e) => e.farmerId === targetFarmerId)
    ).filter((e) => {
      if (fromDate && e.date < fromDate) return false;
      if (toDate && e.date > toDate) return false;
      return true;
    });

    return {
      title: `Date-wise Ledger Report — ${selectedFarmer?.name || 'Farmer'} (${fromDate} to ${toDate})`,
      filename: `date-wise-ledger-${selectedFarmer?.code || 'farmer'}`,
      headers: [
        'Date & Time',
        'Transaction ID',
        'Type',
        'Description',
        'Credit ₹',
        'Debit ₹',
        'Running Balance ₹',
        'Method',
        'Status',
        'Added By',
      ],
      rows: entriesWithBal.map((e) => [
        e.dateTime,
        e.transactionId,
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
      ]),
    };
  }, [
    reportType,
    scope,
    monthValue,
    fromDate,
    toDate,
    selectedFarmer,
    visibleFarmers,
    visibleFarmerIds,
    farmerLedgerEntries,
    farmerPurchases,
    farmerPayments,
  ]);

  const financialAudits = useMemo(
    () =>
      auditLogs
        .filter((a) =>
          [
            'Farmer Purchase',
            'Farmer Payment',
            'Farmer Ledger',
            'Milk Collection',
            'Accounting',
            'Permissions',
          ].includes(a.module)
        )
        .slice(0, 15),
    [auditLogs]
  );

  return (
    <div className="space-y-5">
      {/* Report Selector & Export Controls */}
      <Card
        title="Farmer Financial Reports & Exports"
        subtitle="Generate Monthly Statements, Payment Reports, Feed Purchases, Pending Balances & Date-wise Ledgers"
        action={
          effectiveLedgerPermissions.canExportReports && (
            <div className="no-print flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  exportToExcel(
                    reportPayload.filename,
                    reportPayload.title,
                    reportPayload.headers,
                    reportPayload.rows
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Excel
              </button>
              <button
                type="button"
                onClick={() =>
                  exportToPdf(reportPayload.title, reportPayload.headers, reportPayload.rows)
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
              >
                <FileText className="h-3.5 w-3.5" />
                PDF
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-green-800"
              >
                <Printer className="h-3.5 w-3.5" />
                Print
              </button>
            </div>
          )
        }
      >
        <div className="space-y-4">
          {/* Single-row Horizontal Scrollable Report Tabs */}
          <div className="no-print flex flex-nowrap items-stretch gap-2 overflow-x-auto pb-2">
            {REPORT_OPTIONS.map((opt) => {
              const active = reportType === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setReportType(opt.id)}
                  className={`shrink-0 rounded-xl border px-3.5 py-2.5 text-left transition ${
                    active
                      ? 'border-green-700 bg-green-700 text-white shadow-xs'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-green-50 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-200'
                  }`}
                >
                  <p className="whitespace-nowrap text-xs font-bold">{opt.label}</p>
                  <p
                    className={`mt-0.5 whitespace-nowrap text-[11px] ${
                      active ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {opt.desc}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="space-y-3">
            {/* Report Filter Bar */}
            <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/50">
              <div className="flex flex-wrap items-center gap-2">
                {reportType !== 'PENDING_BALANCE_REPORT' &&
                  reportType !== 'DATE_WISE_LEDGER_REPORT' && (
                    <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900">
                      <button
                        type="button"
                        onClick={() => setScope('SELECTED')}
                        className={`rounded-md px-2.5 py-1 font-semibold ${
                          scope === 'SELECTED'
                            ? 'bg-green-700 text-white'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        Selected Farmer
                      </button>
                      <button
                        type="button"
                        onClick={() => setScope('BRANCH')}
                        className={`rounded-md px-2.5 py-1 font-semibold ${
                          scope === 'BRANCH'
                            ? 'bg-green-700 text-white'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        All Branch Farmers
                      </button>
                    </div>
                  )}

                {reportType === 'MONTHLY_STATEMENT' ? (
                  <input
                    type="month"
                    value={monthValue}
                    onChange={(e) => setMonthValue(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold dark:border-slate-700 dark:bg-slate-900"
                  />
                ) : (
                  reportType !== 'PENDING_BALANCE_REPORT' && (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="date"
                        value={fromDate}
                        onChange={(e) => setFromDate(e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 dark:border-slate-700 dark:bg-slate-900"
                      />
                      <span>to</span>
                      <input
                        type="date"
                        value={toDate}
                        onChange={(e) => setToDate(e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 dark:border-slate-700 dark:bg-slate-900"
                      />
                    </div>
                  )
                )}
              </div>
              <Badge variant="slate">{reportPayload.rows.length} rows</Badge>
            </div>

            {/* Report Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="bg-green-700 text-white dark:bg-emerald-800">
                  <tr>
                    {reportPayload.headers.map((h) => (
                      <th key={h} className="whitespace-nowrap px-3 py-2.5 font-semibold">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
                  {reportPayload.rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={reportPayload.headers.length}
                        className="px-4 py-8 text-center text-slate-500"
                      >
                        No records found for selected report filters.
                      </td>
                    </tr>
                  ) : (
                    reportPayload.rows.map((r, rIdx) => (
                      <tr key={rIdx} className="hover:bg-green-50/40 dark:hover:bg-slate-800/50">
                        {r.map((cell, cIdx) => {
                          const isMoneyHeader = reportPayload.headers[cIdx]?.includes('₹');
                          return (
                            <td key={cIdx} className="whitespace-nowrap px-3 py-2">
                              {isMoneyHeader && typeof cell === 'number'
                                ? formatINR(cell)
                                : String(cell)}
                            </td>
                          );
                        })}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </Card>

      {/* Role Permissions & Financial Audit Trail */}
      <div className="no-print grid gap-5 lg:grid-cols-12">
        <Card
          title="Role Permissions & Authorization"
          subtitle={`Active Role: ${roleView.toUpperCase()} • Audit-safe financial controls`}
          className="lg:col-span-5"
          action={
            <button
              type="button"
              onClick={resetLedgerDemoData}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
            >
              <RotateCcw className="h-3 w-3" />
              Reset Sample Ledger
            </button>
          }
        >
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              {[
                { key: 'canAddPurchase' as const, label: 'Add Feed Purchases' },
                { key: 'canRecordPayment' as const, label: 'Record Farmer Payments' },
                { key: 'canAddDeduction' as const, label: 'Add Deductions / Refunds' },
                { key: 'canReverseTransaction' as const, label: 'Authorize Reversals' },
              ].map((perm) => {
                const enabled = effectiveLedgerPermissions[perm.key];
                const canToggle = roleView === 'superadmin' || roleView === 'admin' || roleView === 'manager';
                return (
                  <div
                    key={perm.key}
                    className="flex items-center justify-between rounded-xl border border-slate-200/80 px-3 py-2 dark:border-slate-800"
                  >
                    <span className="font-medium text-slate-700 dark:text-slate-200">
                      {perm.label}
                    </span>
                    {canToggle && roleView === 'manager' ? (
                      <input
                        type="checkbox"
                        checked={enabled}
                        onChange={(e) =>
                          updateManagerLedgerPermissions({ [perm.key]: e.target.checked })
                        }
                        title="Toggle Manager Permission"
                      />
                    ) : (
                      <Badge variant={enabled ? 'green' : 'red'}>
                        {enabled ? 'Allowed' : 'Restricted'}
                      </Badge>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="flex items-start gap-2 rounded-xl bg-emerald-50/70 p-2.5 text-[11px] text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Super Admin & Owner/Admin always retain full financial access. Transactions are
                immutable and can only be corrected via authorized Reversal / Adjustment entries.
              </span>
            </div>
          </div>
        </Card>

        <Card
          title="Financial Audit Trail"
          subtitle="Immutable record of purchases, payouts, reversals & milk ledger updates"
          className="lg:col-span-7"
          action={
            <Badge variant="blue">
              <Shield className="h-3 w-3" />
              {financialAudits.length} Recent Logs
            </Badge>
          }
        >
          <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
            {financialAudits.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="slate">{log.module}</Badge>
                    <span className="font-bold text-slate-800 dark:text-slate-100">
                      {log.action}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                    {log.details}
                  </p>
                </div>
                <div className="text-right text-[11px] text-slate-400">
                  <p className="font-semibold text-slate-500 dark:text-slate-300">{log.actor}</p>
                  <p>{log.timestamp}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};
