import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  ChevronDown,
  Eye,
  MinusCircle,
  Plus,
  ShoppingBag,
  Wallet,
} from 'lucide-react';
import { useDairy } from '../context/DairyContext';
import { Badge, Card, DataTable, formatINR } from '../components/ui/Common';
import type {
  FarmerLedgerEntryWithBalance,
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

type PeriodMode = 'WEEKLY' | 'MONTHLY' | 'THIS_MONTH' | 'ALL';
const shiftDateDays = (baseIso: string, deltaDays: number) => {
  const d = new Date(`${baseIso}T00:00:00`);
  d.setDate(d.getDate() + deltaDays);
  return d.toISOString().slice(0, 10);
};

interface MultiSelectFilterProps {
  label: string;
  options: { value: string; label: string }[];
  selected: string[];
  onChange: (next: string[]) => void;
}

const MultiSelectFilter: React.FC<MultiSelectFilterProps> = ({
  label,
  options,
  selected,
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const toggle = (value: string) => {
    onChange(
      selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value]
    );
  };

  const summary = selected.length === 0 ? label : `${label}: ${selected.length}`;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 hover:border-green-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
      >
        {summary}
        <ChevronDown className={`h-3.5 w-3.5 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute left-0 z-30 mt-1 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center justify-between px-2 py-1">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Select {label}
            </span>
            {selected.length > 0 && (
              <button
                type="button"
                onClick={() => onChange([])}
                className="text-[11px] font-semibold text-green-700 hover:underline dark:text-emerald-400"
              >
                Clear
              </button>
            )}
          </div>
          <div className="max-h-56 overflow-y-auto">
            {options.map((o) => (
              <label
                key={o.value}
                className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs hover:bg-slate-50 dark:hover:bg-slate-700"
              >
                <input
                  type="checkbox"
                  checked={selected.includes(o.value)}
                  onChange={() => toggle(o.value)}
                  className="h-3.5 w-3.5 accent-green-700"
                />
                <span>{o.label}</span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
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

  const [viewingFarmerId, setViewingFarmerId] = useState<string | null>(null);
  const [periodMode, setPeriodMode] = useState<PeriodMode>('MONTHLY');

  // Ledger table filters
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState<string[]>([]);
  const [ledgerMethodFilter, setLedgerMethodFilter] = useState<string[]>([]);
  const [ledgerFromDate, setLedgerFromDate] = useState<string>('');
  const [ledgerToDate, setLedgerToDate] = useState<string>('');

  // Financial action modals
  const [purchaseModalOpen, setPurchaseModalOpen] = useState(false);
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [deductionModalOpen, setDeductionModalOpen] = useState(false);
  const [receiptPayment, setReceiptPayment] = useState<FarmerPaymentRecord | null>(null);
  const [detailEntry, setDetailEntry] = useState<FarmerLedgerEntryWithBalance | null>(null);
  const [settlingPurchase, setSettlingPurchase] = useState<FarmerPurchase | null>(null);

  const selectedFarmer = viewingFarmerId
    ? farmers.find((f) => f.id === viewingFarmerId) || undefined
    : undefined;

  const farmerRows = useMemo(
    () =>
      visibleFarmers.map((f) => {
        const entries = farmerLedgerEntries.filter((e) => e.farmerId === f.id);
        const purchases = farmerPurchases.filter((p) => p.farmerId === f.id);
        const payments = farmerPayments.filter((p) => p.farmerId === f.id);
        return {
          ...f,
          summary: computeFarmerFinancialSummary(entries, purchases),
          purchaseCount: purchases.length,
          paymentCount: payments.length,
          entryCount: entries.length,
        };
      }),
    [visibleFarmers, farmerLedgerEntries, farmerPurchases, farmerPayments]
  );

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
    return { from: '', to: '', label: 'All Time' };
  }, [periodMode]);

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
      if (ledgerTypeFilter.length > 0 && !ledgerTypeFilter.includes(row.transactionType))
        return false;
      if (ledgerMethodFilter.length > 0 && !ledgerMethodFilter.includes(row.paymentMethod))
        return false;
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

  if (!selectedFarmer) {
    return (
      <div className="space-y-5">
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Farmer Khata, Payments & Purchases
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                All farmers with khata summary. Click View to open one farmer's full details.
              </p>
            </div>
            <Badge variant="green">{farmerRows.length} Farmers</Badge>
          </div>
        </Card>

        <Card
          title="All Farmers Khata Summary"
          subtitle="Milk earnings, money paid, items bought and balance for every farmer."
        >
          <DataTable
            data={farmerRows}
            pageSize={10}
            searchKeys={(f) => `${f.code} ${f.name} ${f.village} ${f.mobile} ${f.category}`}
            searchPlaceholder="Search farmer code, name, village or mobile..."
            exportConfig={{
              filename: 'all-farmers-khata-summary',
              title: 'All Farmers Khata Summary',
              headers: [
                'Code',
                'Farmer Name',
                'Village',
                'Mobile',
                'Milk Earnings ₹',
                'Money Paid ₹',
                'Items Bought ₹',
                'Deductions ₹',
                'Credit Pending ₹',
                'Balance ₹',
                'Status',
              ],
              getRows: (rows) =>
                rows.map((r) => [
                  r.code,
                  r.name,
                  r.village,
                  r.mobile,
                  r.summary.totalMilkEarnings,
                  r.summary.totalPaymentsMade,
                  r.summary.totalPurchases,
                  r.summary.balanceDeductedPurchases + r.summary.totalOtherDeductions,
                  r.summary.creditPendingPurchases,
                  r.summary.rawNetBalance < 0
                    ? `${Math.abs(r.summary.rawNetBalance)} Advance`
                    : `${r.summary.rawNetBalance} Payable`,
                  r.summary.rawNetBalance < 0
                    ? 'Advance'
                    : r.summary.rawNetBalance > 0
                      ? 'Payable'
                      : 'Settled',
                ]),
            }}
            columns={[
              {
                key: 'farmer',
                label: 'Farmer',
                render: (f) => (
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{f.name}</p>
                    <p className="font-mono text-[11px] text-slate-500">{f.code}</p>
                  </div>
                ),
              },
              {
                key: 'village',
                label: 'Village / Mobile',
                render: (f) => (
                  <div className="text-xs">
                    <p className="font-medium">{f.village}</p>
                    <p className="text-[11px] text-slate-400">{f.mobile}</p>
                  </div>
                ),
              },
              {
                key: 'milk',
                label: 'Milk Earnings',
                align: 'right',
                render: (f) => (
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    {formatINR(f.summary.totalMilkEarnings)}
                  </span>
                ),
              },
              {
                key: 'payments',
                label: 'Money Paid',
                align: 'right',
                render: (f) => (
                  <div className="text-xs">
                    <span className="font-semibold text-rose-600 dark:text-rose-400">
                      {formatINR(f.summary.totalPaymentsMade)}
                    </span>
                    <p className="text-[11px] text-slate-400">{f.paymentCount} payments</p>
                  </div>
                ),
              },
              {
                key: 'purchases',
                label: 'Items Bought',
                align: 'right',
                render: (f) => (
                  <div className="text-xs">
                    <span className="font-semibold text-rose-600 dark:text-rose-400">
                      {formatINR(f.summary.totalPurchases)}
                    </span>
                    <p className="text-[11px] text-slate-400">{f.purchaseCount} items</p>
                  </div>
                ),
              },
              {
                key: 'deductions',
                label: 'Deductions',
                align: 'right',
                render: (f) => (
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {formatINR(
                      f.summary.balanceDeductedPurchases + f.summary.totalOtherDeductions
                    )}
                  </span>
                ),
              },
              {
                key: 'balance',
                label: 'Balance',
                align: 'right',
                render: (f) => (
                  <div className="whitespace-nowrap">
                    <span
                      className={`font-extrabold ${
                        f.summary.rawNetBalance < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : f.summary.rawNetBalance > 0
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {formatINR(Math.abs(f.summary.rawNetBalance))}
                    </span>
                    <p className="text-[10px] text-slate-400">
                      {f.summary.rawNetBalance < 0
                        ? 'Advance'
                        : f.summary.rawNetBalance > 0
                          ? 'Payable'
                          : 'Settled'}
                    </p>
                  </div>
                ),
              },
              {
                key: 'action',
                label: 'Action',
                align: 'right',
                render: (f) => (
                  <button
                    type="button"
                    onClick={() => {
                      setViewingFarmerId(f.id);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View
                  </button>
                ),
              },
            ]}
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Simple Balance Summary: one clear answer for the farmer */}
      <Card className="[&>div]:p-3">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-start justify-between gap-1.5">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {selectedFarmer.name} ({selectedFarmer.code}) — Khata Summary
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Bank {selectedFarmer.bankAccount}
              </p>
            </div>
          <button
            type="button"
            onClick={() => setViewingFarmerId(null)}
            className="no-print inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:border-green-600 hover:text-green-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to All Farmers
          </button>
          </div>

          <div className="border-t border-slate-100 pt-2.5 dark:border-slate-800">
<div className="grid gap-3 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <FarmerSelectorDropdown
                farmers={visibleFarmers}
                selectedFarmer={selectedFarmer}
                onSelect={(id) => {
                  setViewingFarmerId(id);
                }}
              />
            </div>

            <div className="space-y-1.5 lg:col-span-6">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Show records for
                </label>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                  <Calendar className="h-3.5 w-3.5" />
                  {dateRange.label}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'WEEKLY', label: 'Last 7 Days' },
                    { id: 'MONTHLY', label: 'Last 30 Days' },
                    { id: 'THIS_MONTH', label: 'This Month' },
                    { id: 'ALL', label: 'All Time' },
                  ] as { id: PeriodMode; label: string }[]
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPeriodMode(p.id)}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                      periodMode === p.id
                        ? 'bg-green-700 text-white shadow-xs'
                        : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-green-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          </div>

          {lifetimeFinancialSummary.advanceReceivable > 0 ? (
            <div className="flex flex-col gap-3 rounded-2xl border-2 border-rose-300 bg-rose-50 p-4 lg:flex-row lg:items-center lg:justify-between dark:border-rose-800 dark:bg-rose-950/30">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-rose-800 dark:text-rose-300">
                  Farmer took extra money in advance
                </p>
                <p className="mt-1 text-2xl font-extrabold text-rose-700 dark:text-rose-400">
                  {formatINR(lifetimeFinancialSummary.advanceReceivable)}
                </p>
                <p className="mt-1 text-[11px] text-rose-800/80 dark:text-rose-300/80">
                  This amount will be cut from future milk earnings.
                </p>
              </div>
              <div className="no-print w-full space-y-1.5 lg:w-[360px] lg:shrink-0">
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  disabled={!effectiveLedgerPermissions.canAddPurchase}
                  onClick={() => setPurchaseModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-left transition hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900 dark:bg-rose-950/40"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300">
                    <Plus className="h-3 w-3" />
                  </span>
                  <span className="flex min-w-0 flex-1 items-center justify-between gap-1.5">
                    <span className="truncate text-[11px] font-bold leading-none text-rose-700 dark:text-rose-300">
                      1. Add Item (Saman)
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  disabled={!effectiveLedgerPermissions.canRecordPayment}
                  onClick={() => setPayModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-green-700 px-2 py-1 text-left text-white transition hover:bg-green-800 disabled:opacity-50"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-green-600 text-white">
                    <Wallet className="h-3 w-3" />
                  </span>
                  <span className="flex min-w-0 flex-1 items-center justify-between gap-1.5">
                    <span className="truncate text-[11px] font-bold leading-none">
                      2. Pay Money
                    </span>
                  </span>
                </button>
              </div>
            </div>

            </div>
          ) : (
            <div className="flex flex-col gap-3 rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 lg:flex-row lg:items-center lg:justify-between dark:border-amber-800 dark:bg-amber-950/30">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-amber-900 dark:text-amber-300">
                  Total money to pay this farmer
                </p>
                <p className="mt-1 text-2xl font-extrabold text-amber-700 dark:text-amber-400">
                  {formatINR(lifetimeFinancialSummary.netBalancePayable)}
                </p>
              </div>
              <div className="no-print w-full space-y-1.5 lg:w-[360px] lg:shrink-0">
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  disabled={!effectiveLedgerPermissions.canAddPurchase}
                  onClick={() => setPurchaseModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-left transition hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900 dark:bg-rose-950/40"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300">
                    <Plus className="h-3 w-3" />
                  </span>
                  <span className="flex min-w-0 flex-1 items-center justify-between gap-1.5">
                    <span className="truncate text-[11px] font-bold leading-none text-rose-700 dark:text-rose-300">
                      1. Add Item (Saman)
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  disabled={!effectiveLedgerPermissions.canRecordPayment}
                  onClick={() => setPayModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-green-700 px-2 py-1 text-left text-white transition hover:bg-green-800 disabled:opacity-50"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-green-600 text-white">
                    <Wallet className="h-3 w-3" />
                  </span>
                  <span className="flex min-w-0 flex-1 items-center justify-between gap-1.5">
                    <span className="truncate text-[11px] font-bold leading-none">
                      2. Pay Money
                    </span>
                  </span>
                </button>
              </div>
            </div>

            </div>
          )}

          {/* Simple Steps: 1. See balance  2. Do action */}
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3 dark:border-emerald-900 dark:bg-emerald-950/30">
              <div className="flex items-center justify-between text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                <span>Milk Earnings</span>
                <ArrowDownLeft className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-1 text-lg font-extrabold text-emerald-700 dark:text-emerald-400">
                {formatINR(periodFinancialSummary.totalMilkEarnings)}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                All time: {formatINR(lifetimeFinancialSummary.totalMilkEarnings)}
              </p>
            </div>

            <div className="rounded-xl border border-rose-200/80 bg-rose-50/40 p-3 dark:border-rose-900 dark:bg-rose-950/20">
              <div className="flex items-center justify-between text-xs font-semibold text-rose-800 dark:text-rose-300">
                <span>Money Paid to Farmer</span>
                <ArrowUpRight className="h-4 w-4 text-rose-600" />
              </div>
              <p className="mt-1 text-lg font-extrabold text-rose-600 dark:text-rose-400">
                {formatINR(periodFinancialSummary.totalPaymentsMade)}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                All time: {formatINR(lifetimeFinancialSummary.totalPaymentsMade)}
              </p>
            </div>

            <div className="rounded-xl border border-rose-200/80 bg-rose-50/30 p-3 dark:border-rose-900 dark:bg-rose-950/15">
              <div className="flex items-center justify-between text-xs font-semibold text-rose-800 dark:text-rose-300">
                <span>Items Bought by Farmer</span>
                <ShoppingBag className="h-4 w-4 text-rose-500" />
              </div>
              <p className="mt-1 text-lg font-extrabold text-rose-600 dark:text-rose-400">
                {formatINR(periodFinancialSummary.totalPurchases)}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Cut from khata: {formatINR(lifetimeFinancialSummary.balanceDeductedPurchases)} •
                Cash/UPI: {formatINR(lifetimeFinancialSummary.cashUpiPurchases)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
                <span>Money Cut (Deduction)</span>
                <MinusCircle className="h-4 w-4 text-rose-500" />
              </div>
              <p className="mt-1 text-lg font-extrabold text-rose-600 dark:text-rose-400">
                {formatINR(periodFinancialSummary.totalOtherDeductions)}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                All time: {formatINR(lifetimeFinancialSummary.totalOtherDeductions)}
                {lifetimeFinancialSummary.creditPendingPurchases > 0 && (
                  <span className="ml-1 font-semibold text-amber-700 dark:text-amber-400">
                    • Credit pending: {formatINR(lifetimeFinancialSummary.creditPendingPurchases)}
                  </span>
                )}
              </p>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            This period net: {formatINR(periodFinancialSummary.netBalancePayable)}
          </p>
        </div>
      </Card>

      {/* FARMER LEDGER PASSBOOK */}
      <Card className="[&>div]:p-3">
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
                <MultiSelectFilter
                  label="All Types"
                  options={[
                    'Milk Earnings',
                    'Farmer Payment',
                    'Feed Purchase',
                    'Product Purchase',
                    'Other Deduction',
                    'Refund',
                    'Adjustment',
                  ].map((t) => ({ value: t, label: t }))}
                  selected={ledgerTypeFilter}
                  onChange={setLedgerTypeFilter}
                />

                <MultiSelectFilter
                  label="All Methods"
                  options={availablePaymentMethods.map((m) => ({ value: m, label: m }))}
                  selected={ledgerMethodFilter}
                  onChange={setLedgerMethodFilter}
                />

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
                  ledgerTypeFilter.length > 0 ||
                  ledgerMethodFilter.length > 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      setLedgerFromDate('');
                      setLedgerToDate('');
                      setLedgerTypeFilter([]);
                      setLedgerMethodFilter([]);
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
