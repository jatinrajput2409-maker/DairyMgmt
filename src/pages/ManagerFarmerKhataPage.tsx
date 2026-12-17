import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  Calendar,
  Eye,
  FileSpreadsheet,
  IndianRupee,
  MinusCircle,
  Plus,
  Receipt,
  ShoppingBag,
  Wallet,
} from 'lucide-react';
import { useDairy } from '../context/DairyContext';
import { Badge, Card, DataTable, formatINR } from '../components/ui/Common';
import type {
  FarmerLedgerEntryWithBalance,
  FarmerLedgerTransactionType,
  FarmerPaymentRecord,
  FarmerPurchase,
} from '../types/erp';
import { TODAY } from '../data/mockData';
import {
  buildLedgerWithRunningBalance,
  computeFarmerFinancialSummary,
} from '../utils/farmerLedger';
import { FarmerSelectorDropdown } from '../components/manager/FarmerSelectorDropdown';
import {
  AddDeductionModal,
  AddFarmerPurchaseModal,
  LedgerDetailModal,
  PayFarmerModal,
  PaymentReceiptModal,
  SettleCreditPurchaseModal,
} from '../components/manager/FarmerLedgerModals';
import { FarmerFinancialReportsTab } from '../components/manager/FarmerFinancialReportsTab';

type PeriodMode = 'WEEKLY' | 'MONTHLY' | 'THIS_MONTH' | 'ALL' | 'CUSTOM';
type KhataSubSection = 'PURCHASES' | 'PAYMENTS' | 'LEDGER' | 'REPORTS';

const shiftDateDays = (baseIso: string, deltaDays: number) => {
  const d = new Date(`${baseIso}T00:00:00`);
  d.setDate(d.getDate() + deltaDays);
  return d.toISOString().slice(0, 10);
};

export const ManagerFarmerKhataPage: React.FC = () => {
  const {
    farmers,
    selectedBranchId,
    farmerLedgerEntries,
    farmerPurchases,
    farmerPayments,
    effectiveLedgerPermissions,
  } = useDairy();

  const visibleFarmers = useMemo(
    () =>
      farmers.filter(
        (f) => selectedBranchId === 'ALL' || f.branchId === selectedBranchId
      ),
    [farmers, selectedBranchId]
  );

  const [selectedFarmerId, setSelectedFarmerId] = useState<string>(
    visibleFarmers[0]?.id || farmers[0]?.id || ''
  );
  const [periodMode, setPeriodMode] = useState<PeriodMode>('MONTHLY');
  const [customFrom, setCustomFrom] = useState<string>(() => shiftDateDays(TODAY, -29));
  const [customTo, setCustomTo] = useState<string>(TODAY);
  const [activeSection, setActiveSection] = useState<KhataSubSection>('PURCHASES');

  // Ledger table filters
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState<'ALL' | FarmerLedgerTransactionType>('ALL');
  const [ledgerMethodFilter, setLedgerMethodFilter] = useState<string>('ALL');
  const [ledgerFromDate, setLedgerFromDate] = useState<string>('');
  const [ledgerToDate, setLedgerToDate] = useState<string>('');

  // Financial action modals
  const [purchaseModalOpen, setPurchaseModalOpen] = useState(false);
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [deductionModalOpen, setDeductionModalOpen] = useState(false);
  const [receiptPayment, setReceiptPayment] = useState<FarmerPaymentRecord | null>(null);
  const [detailEntry, setDetailEntry] = useState<FarmerLedgerEntryWithBalance | null>(null);
  const [settlingPurchase, setSettlingPurchase] = useState<FarmerPurchase | null>(null);

  const selectedFarmer =
    farmers.find((f) => f.id === selectedFarmerId) || visibleFarmers[0] || farmers[0];

  const dateRange = useMemo(() => {
    if (periodMode === 'WEEKLY') {
      return { from: shiftDateDays(TODAY, -6), to: TODAY, label: 'Last 7 Days' };
    }
    if (periodMode === 'MONTHLY') {
      return { from: shiftDateDays(TODAY, -29), to: TODAY, label: 'Last 30 Days' };
    }
    if (periodMode === 'THIS_MONTH') {
      return { from: `${TODAY.slice(0, 7)}-01`, to: TODAY, label: 'This Month' };
    }
    if (periodMode === 'CUSTOM') {
      return {
        from: customFrom || '2000-01-01',
        to: customTo || TODAY,
        label: `${customFrom || '...'} to ${customTo || '...'}`,
      };
    }
    return { from: '', to: '', label: 'All Time' };
  }, [periodMode, customFrom, customTo]);

  const selectedFarmerLedgerRaw = useMemo(
    () => (selectedFarmer ? farmerLedgerEntries.filter((e) => e.farmerId === selectedFarmer.id) : []),
    [farmerLedgerEntries, selectedFarmer]
  );

  const selectedFarmerPurchases = useMemo(
    () =>
      selectedFarmer
        ? farmerPurchases
            .filter((p) => p.farmerId === selectedFarmer.id)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        : [],
    [farmerPurchases, selectedFarmer]
  );

  const selectedFarmerPayments = useMemo(
    () =>
      selectedFarmer
        ? farmerPayments
            .filter((p) => p.farmerId === selectedFarmer.id)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        : [],
    [farmerPayments, selectedFarmer]
  );

  const periodFinancialSummary = useMemo(
    () =>
      computeFarmerFinancialSummary(
        selectedFarmerLedgerRaw,
        selectedFarmerPurchases,
        dateRange.from || undefined,
        dateRange.to || undefined
      ),
    [selectedFarmerLedgerRaw, selectedFarmerPurchases, dateRange]
  );

  const lifetimeFinancialSummary = useMemo(
    () => computeFarmerFinancialSummary(selectedFarmerLedgerRaw, selectedFarmerPurchases),
    [selectedFarmerLedgerRaw, selectedFarmerPurchases]
  );

  const ledgerRowsWithBalance = useMemo(
    () => buildLedgerWithRunningBalance(selectedFarmerLedgerRaw),
    [selectedFarmerLedgerRaw]
  );

  const availablePaymentMethods = useMemo(() => {
    const set = new Set<string>();
    ledgerRowsWithBalance.forEach((r) => set.add(r.paymentMethod));
    return Array.from(set);
  }, [ledgerRowsWithBalance]);

  const filteredLedgerRows = useMemo(() => {
    const effectiveFrom = ledgerFromDate || dateRange.from;
    const effectiveTo = ledgerToDate || dateRange.to;
    return ledgerRowsWithBalance.filter((row) => {
      if (effectiveFrom && row.date < effectiveFrom) return false;
      if (effectiveTo && row.date > effectiveTo) return false;
      if (ledgerTypeFilter !== 'ALL' && row.transactionType !== ledgerTypeFilter) return false;
      if (ledgerMethodFilter !== 'ALL' && row.paymentMethod !== ledgerMethodFilter) return false;
      return true;
    });
  }, [
    ledgerRowsWithBalance,
    ledgerFromDate,
    ledgerToDate,
    dateRange,
    ledgerTypeFilter,
    ledgerMethodFilter,
  ]);

  const filteredPurchases = useMemo(
    () =>
      selectedFarmerPurchases.filter((p) => {
        if (dateRange.from && p.purchaseDate < dateRange.from) return false;
        if (dateRange.to && p.purchaseDate > dateRange.to) return false;
        return true;
      }),
    [selectedFarmerPurchases, dateRange]
  );

  const filteredPayments = useMemo(
    () =>
      selectedFarmerPayments.filter((p) => {
        if (dateRange.from && p.paymentDate < dateRange.from) return false;
        if (dateRange.to && p.paymentDate > dateRange.to) return false;
        return true;
      }),
    [selectedFarmerPayments, dateRange]
  );

  return (
    <div className="space-y-5">
      {/* Farmer Selector, Period Filter & Quick Khata Actions */}
      <Card>
        <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <FarmerSelectorDropdown
                farmers={visibleFarmers}
                selectedFarmer={selectedFarmer}
                onSelect={setSelectedFarmerId}
              />
            </div>

            <div className="space-y-1.5 lg:col-span-6">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Khata Period
                </label>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                  <Calendar className="h-3.5 w-3.5" />
                  {dateRange.label}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'WEEKLY', label: 'Weekly (7 Days)' },
                    { id: 'MONTHLY', label: 'Monthly (30 Days)' },
                    { id: 'THIS_MONTH', label: 'This Month' },
                    { id: 'ALL', label: 'All' },
                    { id: 'CUSTOM', label: 'Custom' },
                  ] as { id: PeriodMode; label: string }[]
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPeriodMode(p.id)}
                    className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${
                      periodMode === p.id
                        ? 'bg-green-700 text-white shadow-xs'
                        : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-green-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {periodMode === 'CUSTOM' && (
                <div className="grid grid-cols-2 gap-2 pt-1 sm:max-w-sm">
                  <input
                    type="date"
                    value={customFrom}
                    onChange={(e) => setCustomFrom(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
                  />
                  <input
                    type="date"
                    value={customTo}
                    onChange={(e) => setCustomTo(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Primary Actions Bar */}
          <div className="no-print flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-3 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                Khata Actions:
              </span>
              {selectedFarmer && (
                <span>
                  {selectedFarmer.code} • Bank {selectedFarmer.bankAccount}
                </span>
              )}
              {lifetimeFinancialSummary.advanceReceivable > 0 && (
                <Badge variant="red">
                  Advance Due: {formatINR(lifetimeFinancialSummary.advanceReceivable)}
                </Badge>
              )}
              {lifetimeFinancialSummary.netBalancePayable > 0 && (
                <Badge variant="amber">
                  Payable: {formatINR(lifetimeFinancialSummary.netBalancePayable)}
                </Badge>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!effectiveLedgerPermissions.canAddPurchase}
                onClick={() => setPurchaseModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Farmer Purchase
              </button>
              <button
                type="button"
                disabled={!effectiveLedgerPermissions.canAddDeduction}
                onClick={() => setDeductionModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-800 transition hover:bg-amber-100 disabled:opacity-50 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300"
              >
                <MinusCircle className="h-3.5 w-3.5" />
                Deduction / Adjustment
              </button>
              <button
                type="button"
                disabled={!effectiveLedgerPermissions.canRecordPayment}
                onClick={() => setPayModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-green-800 disabled:opacity-50"
              >
                <Wallet className="h-3.5 w-3.5" />
                Pay / Advance Farmer
              </button>
            </div>
          </div>
        </div>
      </Card>

      {/* Financial Summary Cards */}
      <Card
        title="Farmer Financial Summary (Khata, Advances & Purchases)"
        subtitle={
          selectedFarmer
            ? `${selectedFarmer.name} (${selectedFarmer.code}) • Period: ${dateRange.label} vs Lifetime Totals`
            : undefined
        }
        action={
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <Badge variant="green">Credit (+)</Badge>
            <Badge variant="red">Debit (-)</Badge>
            <Badge variant="amber">Pending Payable</Badge>
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-3.5 dark:border-emerald-900 dark:bg-emerald-950/30">
            <div className="flex items-center justify-between text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              <span>Total Milk Earnings</span>
              <ArrowDownLeft className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-1.5 text-xl font-extrabold text-emerald-700 dark:text-emerald-400">
              {formatINR(periodFinancialSummary.totalMilkEarnings)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Lifetime:{' '}
              <strong className="text-emerald-700 dark:text-emerald-300">
                {formatINR(lifetimeFinancialSummary.totalMilkEarnings)}
              </strong>
            </p>
          </div>

          <div className="rounded-2xl border border-rose-200/80 bg-rose-50/40 p-3.5 dark:border-rose-900 dark:bg-rose-950/20">
            <div className="flex items-center justify-between text-xs font-semibold text-rose-800 dark:text-rose-300">
              <span>Payments & Advances</span>
              <ArrowUpRight className="h-4 w-4 text-rose-600" />
            </div>
            <p className="mt-1.5 text-xl font-extrabold text-rose-600 dark:text-rose-400">
              {formatINR(periodFinancialSummary.totalPaymentsMade)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Lifetime:{' '}
              <strong className="text-rose-600 dark:text-rose-300">
                {formatINR(lifetimeFinancialSummary.totalPaymentsMade)}
              </strong>
            </p>
          </div>

          <div className="rounded-2xl border border-rose-200/80 bg-rose-50/30 p-3.5 dark:border-rose-900 dark:bg-rose-950/15">
            <div className="flex items-center justify-between text-xs font-semibold text-rose-800 dark:text-rose-300">
              <span>Feed & Product Purchases</span>
              <ShoppingBag className="h-4 w-4 text-rose-500" />
            </div>
            <p className="mt-1.5 text-xl font-extrabold text-rose-600 dark:text-rose-400">
              {formatINR(periodFinancialSummary.totalPurchases)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Khata Deducted:{' '}
              <strong>{formatINR(lifetimeFinancialSummary.balanceDeductedPurchases)}</strong> •
              Cash/UPI: {formatINR(lifetimeFinancialSummary.cashUpiPurchases)}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
              <span>Other Deductions</span>
              <MinusCircle className="h-4 w-4 text-rose-500" />
            </div>
            <p className="mt-1.5 text-xl font-extrabold text-rose-600 dark:text-rose-400">
              {formatINR(periodFinancialSummary.totalOtherDeductions)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Lifetime:{' '}
              <strong>{formatINR(lifetimeFinancialSummary.totalOtherDeductions)}</strong>
              {lifetimeFinancialSummary.creditPendingPurchases > 0 && (
                <span className="ml-1 font-semibold text-amber-700 dark:text-amber-400">
                  • Credit Due: {formatINR(lifetimeFinancialSummary.creditPendingPurchases)}
                </span>
              )}
            </p>
          </div>

          <div className="rounded-2xl border-2 border-amber-300 bg-amber-50/80 p-3.5 dark:border-amber-800 dark:bg-amber-950/30">
            <div className="flex items-center justify-between text-xs font-bold text-amber-900 dark:text-amber-300">
              <span>Net Balance Payable</span>
              <Wallet className="h-4 w-4 text-amber-700 dark:text-amber-400" />
            </div>
            <p className="mt-1.5 text-xl font-extrabold text-amber-700 dark:text-amber-400">
              {formatINR(lifetimeFinancialSummary.netBalancePayable)}
            </p>
            <p className="mt-1 text-[11px] text-amber-800/80 dark:text-amber-300/80">
              Period Net: {formatINR(periodFinancialSummary.netBalancePayable)}
            </p>
          </div>

          <div
            className={`rounded-2xl border p-3.5 ${
              lifetimeFinancialSummary.advanceReceivable > 0
                ? 'border-rose-300 bg-rose-50/80 dark:border-rose-800 dark:bg-rose-950/30'
                : 'border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
              <span>Advance / Receivable</span>
              <IndianRupee className="h-4 w-4 text-amber-600" />
            </div>
            <p
              className={`mt-1.5 text-xl font-extrabold ${
                lifetimeFinancialSummary.advanceReceivable > 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {formatINR(lifetimeFinancialSummary.advanceReceivable)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              {lifetimeFinancialSummary.advanceReceivable > 0
                ? 'Recoverable from future milk'
                : 'No excess advance due'}
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
          <span>
            <strong>Lifetime Ledger Formula:</strong> Earnings (
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
              +{formatINR(lifetimeFinancialSummary.totalMilkEarnings)}
            </span>
            ) − Payments & Advances (
            <span className="font-semibold text-rose-600 dark:text-rose-400">
              {formatINR(lifetimeFinancialSummary.totalPaymentsMade)}
            </span>
            ) − Balance-Deducted Purchases (
            <span className="font-semibold text-rose-600 dark:text-rose-400">
              {formatINR(lifetimeFinancialSummary.balanceDeductedPurchases)}
            </span>
            ) − Other Deductions (
            <span className="font-semibold text-rose-600 dark:text-rose-400">
              {formatINR(lifetimeFinancialSummary.totalOtherDeductions)}
            </span>
            ) ={' '}
            <strong
              className={
                lifetimeFinancialSummary.rawNetBalance >= 0
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-rose-600 dark:text-rose-400'
              }
            >
              {lifetimeFinancialSummary.rawNetBalance >= 0
                ? `${formatINR(lifetimeFinancialSummary.netBalancePayable)} Payable`
                : `${formatINR(lifetimeFinancialSummary.advanceReceivable)} Farmer Receivable`}
            </strong>
          </span>
          <span>
            Total Supplied: <strong>{selectedFarmer?.totalSuppliedL.toFixed(1) || 0} L</strong>
          </span>
        </div>
      </Card>

      {/* Section Navigation Tabs inside Khata & Payments */}
      <div className="no-print flex flex-wrap gap-1.5 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {(
          [
            {
              id: 'PURCHASES',
              label: `Feed & Product Purchases (${filteredPurchases.length})`,
              icon: <ShoppingBag className="h-3.5 w-3.5" />,
            },
            {
              id: 'PAYMENTS',
              label: `Payments & Advances (${filteredPayments.length})`,
              icon: <Receipt className="h-3.5 w-3.5" />,
            },
            {
              id: 'LEDGER',
              label: `Farmer Khata Ledger (${filteredLedgerRows.length})`,
              icon: <BookOpen className="h-3.5 w-3.5" />,
            },
            {
              id: 'REPORTS',
              label: 'All Farmers Khata Report',
              icon: <FileSpreadsheet className="h-3.5 w-3.5" />,
            },
          ] as { id: KhataSubSection; label: string; icon: React.ReactNode }[]
        ).map((tab) => {
          const active = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSection(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
                active
                  ? 'bg-green-700 text-white shadow-xs dark:bg-emerald-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* SECTION 1: FEED & PRODUCT PURCHASES */}
      {activeSection === 'PURCHASES' && (
        <Card
          title="Farmer Feed & Product Purchases"
          subtitle="Cattle feed, khal, fodder, supplements & custom products linked with inventory & khata"
          action={
            <button
              type="button"
              disabled={!effectiveLedgerPermissions.canAddPurchase}
              onClick={() => setPurchaseModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-green-800 disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Farmer Purchase
            </button>
          }
        >
          <DataTable
            data={filteredPurchases}
            searchKeys={(p) =>
              `${p.purchaseNo} ${p.productName} ${p.category} ${p.paymentType} ${p.remarks}`
            }
            searchPlaceholder="Search purchase no, product, category, or payment type..."
            exportConfig={{
              filename: `${selectedFarmer?.code || 'farmer'}-feed-purchases`,
              title: `${selectedFarmer?.name || 'Farmer'} Feed & Product Purchases`,
              headers: [
                'Purchase No',
                'Date',
                'Category',
                'Product Name',
                'Qty',
                'Unit',
                'Unit Price ₹',
                'Total ₹',
                'Payment Type',
                'Inventory Update',
                'Status',
              ],
              getRows: (rows) =>
                rows.map((r) => [
                  r.purchaseNo,
                  r.purchaseDate,
                  r.category,
                  r.productName,
                  r.quantity,
                  r.unit,
                  r.unitPrice,
                  r.totalAmount,
                  r.paymentType,
                  r.stockAdded
                    ? `+${r.baseQtyAdded ?? r.quantity} ${r.baseUnitAdded ?? r.unit}`
                    : r.stockDeducted
                      ? 'Legacy Linked'
                      : 'Custom',
                  r.status,
                ]),
            }}
            columns={[
              {
                key: 'purchaseNo',
                label: 'Purchase / Date',
                render: (p) => (
                  <div>
                    <span className="font-mono text-xs font-bold text-green-700 dark:text-emerald-400">
                      {p.purchaseNo}
                    </span>
                    <p className="text-[11px] text-slate-400">{p.purchaseDate}</p>
                  </div>
                ),
              },
              {
                key: 'product',
                label: 'Product & Category',
                render: (p) => (
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {p.productName}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {p.category} •{' '}
                      {p.stockAdded
                        ? `Stock +${p.baseQtyAdded ?? p.quantity} ${p.baseUnitAdded ?? p.unit}`
                        : p.stockDeducted
                          ? 'Inventory Linked'
                          : 'Custom Item'}
                    </p>
                  </div>
                ),
              },
              {
                key: 'qty',
                label: 'Qty & Rate',
                align: 'right',
                render: (p) => (
                  <div className="text-xs">
                    <span className="font-bold">
                      {p.quantity} {p.unit}
                    </span>
                    {p.baseQtyAdded && p.baseUnitAdded && p.baseUnitAdded !== p.unit && (
                      <p className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                        +{p.baseQtyAdded} {p.baseUnitAdded}
                      </p>
                    )}
                    <p className="text-[11px] text-slate-400">@ {formatINR(p.unitPrice)}</p>
                  </div>
                ),
              },
              {
                key: 'total',
                label: 'Total ₹',
                align: 'right',
                render: (p) => (
                  <span className="font-bold text-rose-600 dark:text-rose-400">
                    {formatINR(p.totalAmount)}
                  </span>
                ),
              },
              {
                key: 'payType',
                label: 'Payment Type',
                render: (p) => (
                  <div className="flex flex-col gap-1">
                    <Badge
                      variant={
                        p.paymentType === 'Deduct From Farmer Milk Balance'
                          ? 'red'
                          : p.paymentType === 'Credit / Pending' && !p.creditSettled
                            ? 'amber'
                            : 'green'
                      }
                    >
                      {p.paymentType}
                    </Badge>
                    {p.paymentType === 'Credit / Pending' && p.creditSettled && (
                      <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                        Settled ({p.settledMethod})
                      </span>
                    )}
                  </div>
                ),
              },
              {
                key: 'status',
                label: 'Status / Action',
                align: 'right',
                render: (p) =>
                  p.status === 'Reversed' ? (
                    <Badge variant="red">Reversed</Badge>
                  ) : p.paymentType === 'Credit / Pending' && !p.creditSettled ? (
                    <button
                      type="button"
                      onClick={() => setSettlingPurchase(p)}
                      className="rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-700"
                    >
                      Settle Credit
                    </button>
                  ) : (
                    <Badge variant="slate">{p.addedBy}</Badge>
                  ),
              },
            ]}
          />
        </Card>
      )}

      {/* SECTION 2: FARMER PAYMENTS & ADVANCES */}
      {activeSection === 'PAYMENTS' && (
        <Card
          title="Farmer Payments, Advances & Receipts"
          subtitle="Record regular payouts or advance payments via Cash, UPI & Bank Transfer with printable receipts"
          action={
            <button
              type="button"
              disabled={!effectiveLedgerPermissions.canRecordPayment}
              onClick={() => setPayModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-green-800 disabled:opacity-50"
            >
              <Wallet className="h-3.5 w-3.5" />
              Pay / Advance Farmer
            </button>
          }
        >
          <DataTable
            data={filteredPayments}
            searchKeys={(p) =>
              `${p.receiptNo} ${p.voucherNo} ${p.method} ${p.reference} ${p.remarks}`
            }
            searchPlaceholder="Search receipt, voucher, method, or UTR reference..."
            exportConfig={{
              filename: `${selectedFarmer?.code || 'farmer'}-payments`,
              title: `${selectedFarmer?.name || 'Farmer'} Payment History`,
              headers: [
                'Receipt No',
                'Voucher No',
                'Date',
                'Method',
                'Reference',
                'Amount ₹',
                'Prev Balance ₹',
                'Remaining Balance ₹',
                'Status',
                'Added By',
              ],
              getRows: (rows) =>
                rows.map((r) => [
                  r.receiptNo,
                  r.voucherNo,
                  r.paymentDate,
                  r.method,
                  r.reference,
                  r.amount,
                  r.previousBalance,
                  r.remainingBalance,
                  r.status,
                  r.addedBy,
                ]),
            }}
            columns={[
              {
                key: 'receipt',
                label: 'Receipt / Voucher',
                render: (p) => (
                  <div>
                    <span className="font-mono text-xs font-bold text-green-700 dark:text-emerald-400">
                      {p.receiptNo}
                    </span>
                    <p className="font-mono text-[11px] text-slate-400">
                      {p.voucherNo} • {p.paymentDate}
                    </p>
                  </div>
                ),
              },
              {
                key: 'method',
                label: 'Method & Reference',
                render: (p) => (
                  <div className="text-xs">
                    <Badge variant="blue">{p.method}</Badge>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-500">{p.reference}</p>
                  </div>
                ),
              },
              {
                key: 'amount',
                label: 'Paid Amount',
                align: 'right',
                render: (p) => (
                  <span
                    className={`font-extrabold ${
                      p.status === 'Reversed'
                        ? 'line-through text-slate-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {formatINR(p.amount)}
                  </span>
                ),
              },
              {
                key: 'balance',
                label: 'Remaining Bal',
                align: 'right',
                render: (p) => (
                  <span
                    className={`text-xs font-semibold ${
                      p.remainingBalance < 0 ? 'text-rose-600 dark:text-rose-400' : ''
                    }`}
                  >
                    {p.remainingBalance < 0
                      ? `${formatINR(Math.abs(p.remainingBalance))} Adv`
                      : formatINR(p.remainingBalance)}
                  </span>
                ),
              },
              {
                key: 'remarks',
                label: 'Remarks / By',
                render: (p) => (
                  <div className="text-xs">
                    <p className="max-w-xs truncate">{p.remarks}</p>
                    <p className="text-[11px] text-slate-400">{p.addedBy}</p>
                  </div>
                ),
              },
              {
                key: 'action',
                label: 'Receipt',
                align: 'right',
                render: (p) => (
                  <button
                    type="button"
                    onClick={() => setReceiptPayment(p)}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                  >
                    <Receipt className="h-3.5 w-3.5" />
                    Receipt
                  </button>
                ),
              },
            ]}
          />
        </Card>
      )}

      {/* SECTION 3: FARMER LEDGER PASSBOOK */}
      {activeSection === 'LEDGER' && (
        <Card
          title="Farmer Financial Ledger (Passbook)"
          subtitle={
            selectedFarmer
              ? `Complete chronological credit/debit ledger for ${selectedFarmer.name} (${selectedFarmer.code})`
              : undefined
          }
          action={
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <Badge variant="green">
                Credits:{' '}
                {formatINR(
                  periodFinancialSummary.totalMilkEarnings + periodFinancialSummary.totalRefunds
                )}
              </Badge>
              <Badge variant="red">
                Debits:{' '}
                {formatINR(
                  periodFinancialSummary.totalPaymentsMade +
                    periodFinancialSummary.balanceDeductedPurchases +
                    periodFinancialSummary.totalOtherDeductions
                )}
              </Badge>
            </div>
          }
        >
          <DataTable
            data={filteredLedgerRows}
            pageSize={10}
            searchKeys={(e) =>
              `${e.transactionId} ${e.description} ${e.transactionType} ${e.referenceNo} ${e.paymentMethod} ${e.addedBy}`
            }
            searchPlaceholder="Search Transaction ID, description, ref, or added by..."
            exportConfig={{
              filename: `${selectedFarmer?.code || 'farmer'}-financial-ledger`,
              title: `${selectedFarmer?.name || 'Farmer'} Financial Ledger`,
              headers: [
                'Date & Time',
                'Transaction ID',
                'Description',
                'Type',
                'Credit ₹',
                'Debit ₹',
                'Running Balance ₹',
                'Payment Method',
                'Added By',
                'Status',
              ],
              getRows: (rows) =>
                rows.map((r) => [
                  r.dateTime,
                  r.transactionId,
                  r.description,
                  r.transactionType,
                  r.creditAmount,
                  r.debitAmount,
                  r.runningBalance < 0
                    ? `${Math.abs(r.runningBalance)} Advance`
                    : `${r.runningBalance} Payable`,
                  r.paymentMethod,
                  r.addedBy,
                  r.status,
                ]),
            }}
            filterSlot={
              <div className="flex flex-wrap items-center gap-1.5">
                <select
                  value={ledgerTypeFilter}
                  onChange={(e) =>
                    setLedgerTypeFilter(e.target.value as 'ALL' | FarmerLedgerTransactionType)
                  }
                  className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="ALL">All Types</option>
                  <option value="Milk Earnings">Milk Earnings</option>
                  <option value="Farmer Payment">Farmer Payment</option>
                  <option value="Feed Purchase">Feed Purchase</option>
                  <option value="Product Purchase">Product Purchase</option>
                  <option value="Other Deduction">Other Deduction</option>
                  <option value="Refund">Refund</option>
                  <option value="Adjustment">Adjustment</option>
                </select>

                <select
                  value={ledgerMethodFilter}
                  onChange={(e) => setLedgerMethodFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="ALL">All Methods</option>
                  {availablePaymentMethods.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>

                <input
                  type="date"
                  value={ledgerFromDate}
                  onChange={(e) => setLedgerFromDate(e.target.value)}
                  title="Ledger From Date"
                  className="rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
                <input
                  type="date"
                  value={ledgerToDate}
                  onChange={(e) => setLedgerToDate(e.target.value)}
                  title="Ledger To Date"
                  className="rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
                {(ledgerFromDate ||
                  ledgerToDate ||
                  ledgerTypeFilter !== 'ALL' ||
                  ledgerMethodFilter !== 'ALL') && (
                  <button
                    type="button"
                    onClick={() => {
                      setLedgerFromDate('');
                      setLedgerToDate('');
                      setLedgerTypeFilter('ALL');
                      setLedgerMethodFilter('ALL');
                    }}
                    className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                  >
                    Clear
                  </button>
                )}
              </div>
            }
            columns={[
              {
                key: 'dateTime',
                label: 'Date & Time',
                render: (e) => (
                  <div className="whitespace-nowrap">
                    <p className="font-semibold">{e.date}</p>
                    <p className="text-[11px] text-slate-400">{e.time}</p>
                  </div>
                ),
              },
              {
                key: 'txnId',
                label: 'Transaction ID',
                render: (e) => (
                  <div>
                    <span className="font-mono text-xs font-bold text-green-700 dark:text-emerald-400">
                      {e.transactionId}
                    </span>
                    <p className="font-mono text-[11px] text-slate-400">{e.referenceNo}</p>
                  </div>
                ),
              },
              {
                key: 'desc',
                label: 'Description',
                render: (e) => (
                  <div className="max-w-xs">
                    <p
                      className={`text-xs font-medium ${
                        e.status === 'Reversed' ? 'line-through text-slate-400' : ''
                      }`}
                    >
                      {e.description}
                    </p>
                    {!e.affectsBalance && (
                      <span className="text-[10px] font-semibold text-sky-600 dark:text-sky-400">
                        Direct Counter Settlement (No Milk Balance Deduction)
                      </span>
                    )}
                  </div>
                ),
              },
              {
                key: 'type',
                label: 'Type',
                render: (e) => (
                  <div className="flex flex-col gap-1">
                    <Badge
                      variant={
                        e.transactionType === 'Milk Earnings' || e.transactionType === 'Refund'
                          ? 'green'
                          : e.transactionType === 'Adjustment'
                            ? 'blue'
                            : 'red'
                      }
                    >
                      {e.transactionType}
                    </Badge>
                    {e.status === 'Reversed' && <Badge variant="amber">Reversed</Badge>}
                  </div>
                ),
              },
              {
                key: 'credit',
                label: 'Credit (+)',
                align: 'right',
                render: (e) =>
                  e.creditAmount > 0 ? (
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                      +{formatINR(e.creditAmount)}
                    </span>
                  ) : (
                    <span className="text-slate-300 dark:text-slate-600">—</span>
                  ),
              },
              {
                key: 'debit',
                label: 'Debit (-)',
                align: 'right',
                render: (e) =>
                  e.debitAmount > 0 ? (
                    <span
                      className={`font-bold ${
                        e.affectsBalance
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      -{formatINR(e.debitAmount)}
                    </span>
                  ) : (
                    <span className="text-slate-300 dark:text-slate-600">—</span>
                  ),
              },
              {
                key: 'balance',
                label: 'Running Balance',
                align: 'right',
                render: (e) => (
                  <div className="whitespace-nowrap">
                    <span
                      className={`font-extrabold ${
                        e.runningBalance < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : e.runningBalance > 0
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {formatINR(Math.abs(e.runningBalance))}
                    </span>
                    <p className="text-[10px] text-slate-400">
                      {e.runningBalance < 0
                        ? 'Advance'
                        : e.runningBalance > 0
                          ? 'Payable'
                          : 'Settled'}
                    </p>
                  </div>
                ),
              },
              {
                key: 'method',
                label: 'Payment Method',
                render: (e) => <span className="text-xs font-medium">{e.paymentMethod}</span>,
              },
              {
                key: 'addedBy',
                label: 'Added By',
                render: (e) => <span className="text-xs text-slate-500">{e.addedBy}</span>,
              },
              {
                key: 'actions',
                label: 'Details',
                align: 'right',
                render: (e) => (
                  <button
                    type="button"
                    onClick={() => setDetailEntry(e)}
                    title="View Transaction Details & Reversal"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-600 hover:border-green-600 hover:text-green-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View
                  </button>
                ),
              },
            ]}
          />
        </Card>
      )}

      {/* SECTION 4: ALL FARMERS KHATA REPORT */}
      {activeSection === 'REPORTS' && (
        <FarmerFinancialReportsTab
          selectedFarmer={selectedFarmer}
          visibleFarmers={visibleFarmers}
        />
      )}

      {/* Financial Ledger Modals */}
      <AddFarmerPurchaseModal
        open={purchaseModalOpen}
        onClose={() => setPurchaseModalOpen(false)}
        farmers={visibleFarmers}
        initialFarmerId={selectedFarmer?.id || ''}
      />
      <PayFarmerModal
        open={payModalOpen}
        onClose={() => setPayModalOpen(false)}
        farmer={selectedFarmer}
        onPaymentSuccess={(pay) => setReceiptPayment(pay)}
      />
      <AddDeductionModal
        open={deductionModalOpen}
        onClose={() => setDeductionModalOpen(false)}
        farmer={selectedFarmer}
      />
      <PaymentReceiptModal
        payment={receiptPayment}
        onClose={() => setReceiptPayment(null)}
      />
      <LedgerDetailModal
        entry={detailEntry}
        onClose={() => setDetailEntry(null)}
      />
      <SettleCreditPurchaseModal
        purchase={settlingPurchase}
        onClose={() => setSettlingPurchase(null)}
      />
    </div>
  );
};
