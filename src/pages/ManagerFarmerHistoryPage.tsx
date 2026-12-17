import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Droplets,
  Eye,
  FileSpreadsheet,
  IndianRupee,
  MinusCircle,
  Pencil,
  Plus,
  Receipt,
  Search,
  ShoppingBag,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { useDairy } from '../context/DairyContext';
import { Badge, Card, DataTable, Modal, formatINR } from '../components/ui/Common';
import type {
  FarmerLedgerEntryWithBalance,
  FarmerLedgerTransactionType,
  FarmerPaymentRecord,
  FarmerPurchase,
  MilkCollection,
  Shift,
} from '../types/erp';
import { TODAY } from '../data/mockData';
import {
  computeSnfFromFatLr,
  findClosestSheetCell,
  findSheetByPerLitrePrice,
} from '../utils/rateSheetCalc';
import {
  buildLedgerWithRunningBalance,
  computeFarmerFinancialSummary,
} from '../utils/farmerLedger';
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
type HistorySubSection = 'LEDGER' | 'MILK' | 'PURCHASES' | 'PAYMENTS' | 'REPORTS';

const shiftDateDays = (baseIso: string, deltaDays: number) => {
  const d = new Date(`${baseIso}T00:00:00`);
  d.setDate(d.getDate() + deltaDays);
  return d.toISOString().slice(0, 10);
};

export const ManagerFarmerHistoryPage: React.FC = () => {
  const {
    farmers,
    collections,
    savedRateSheets,
    selectedBranchId,
    updateCollection,
    deleteCollection,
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

  const activeSheet = useMemo(
    () => savedRateSheets.find((s) => s.active) || savedRateSheets[0],
    [savedRateSheets]
  );

  const [selectedFarmerId, setSelectedFarmerId] = useState<string>(
    visibleFarmers[0]?.id || farmers[0]?.id || ''
  );
  const [farmerDropdownOpen, setFarmerDropdownOpen] = useState(false);
  const [farmerSearch, setFarmerSearch] = useState('');
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [periodMode, setPeriodMode] = useState<PeriodMode>('MONTHLY');
  const [shiftFilter, setShiftFilter] = useState<'ALL' | Shift>('ALL');
  const [customFrom, setCustomFrom] = useState<string>(() => shiftDateDays(TODAY, -29));
  const [customTo, setCustomTo] = useState<string>(TODAY);
  const [showBreakdown, setShowBreakdown] = useState(true);
  const [activeSection, setActiveSection] = useState<HistorySubSection>('LEDGER');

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

  // Milk edit modal state
  const [editingEntry, setEditingEntry] = useState<MilkCollection | null>(null);
  const [editShift, setEditShift] = useState<Shift>('Morning');
  const [editAnimal, setEditAnimal] = useState<'Cow' | 'Buffalo'>('Buffalo');
  const [editQty, setEditQty] = useState<string>('');
  const [editFat, setEditFat] = useState<string>('');
  const [editLr, setEditLr] = useState<string>('');
  const [editRate, setEditRate] = useState<string>('');
  const [editSnf, setEditSnf] = useState<number>(8.5);
  const [editCalcSource, setEditCalcSource] = useState<'FAT_LR' | 'RATE'>('FAT_LR');

  const selectedFarmer =
    farmers.find((f) => f.id === selectedFarmerId) || visibleFarmers[0] || farmers[0];

  const filteredFarmers = useMemo(() => {
    const q = farmerSearch.trim().toLowerCase();
    if (!q) return visibleFarmers;
    return visibleFarmers.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.code.toLowerCase().includes(q) ||
        f.village.toLowerCase().includes(q) ||
        f.mobile.toLowerCase().includes(q)
    );
  }, [visibleFarmers, farmerSearch]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setFarmerDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (farmerDropdownOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 0);
    }
  }, [farmerDropdownOpen]);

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

  // Financial Ledger Data for Selected Farmer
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

  // Date-wise & Lifetime Financial Summaries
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

  // Ledger with accurate chronological running balance, then filtered for table display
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

  // Existing Milk Collection History & Summary
  const farmerAllCollections = useMemo(() => {
    if (!selectedFarmer) return [];
    return collections
      .filter((c) => c.farmerId === selectedFarmer.id)
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
  }, [collections, selectedFarmer]);

  const periodCollections = useMemo(() => {
    return farmerAllCollections.filter((c) => {
      if (shiftFilter !== 'ALL' && c.shift !== shiftFilter) return false;
      if (dateRange.from && c.date < dateRange.from) return false;
      if (dateRange.to && c.date > dateRange.to) return false;
      return true;
    });
  }, [farmerAllCollections, shiftFilter, dateRange]);

  const summary = useMemo(() => {
    const totalLitres = periodCollections.reduce((s, c) => s + c.quantityL, 0);
    const morningLitres = periodCollections
      .filter((c) => c.shift === 'Morning')
      .reduce((s, c) => s + c.quantityL, 0);
    const eveningLitres = periodCollections
      .filter((c) => c.shift === 'Evening')
      .reduce((s, c) => s + c.quantityL, 0);
    const totalAmount = periodCollections.reduce((s, c) => s + c.totalAmount, 0);
    const avgRate = totalLitres > 0 ? totalAmount / totalLitres : 0;
    const avgFat =
      totalLitres > 0
        ? periodCollections.reduce((s, c) => s + c.fat * c.quantityL, 0) / totalLitres
        : 0;
    const avgLr =
      totalLitres > 0
        ? periodCollections.reduce((s, c) => s + c.clr * c.quantityL, 0) / totalLitres
        : 0;
    const avgSnf =
      totalLitres > 0
        ? periodCollections.reduce((s, c) => s + c.snf * c.quantityL, 0) / totalLitres
        : 0;

    return {
      entries: periodCollections.length,
      totalLitres,
      morningLitres,
      eveningLitres,
      totalAmount,
      avgRate,
      avgFat,
      avgLr,
      avgSnf,
    };
  }, [periodCollections]);

  const periodBreakdownRows = useMemo(() => {
    if (periodMode === 'WEEKLY') {
      const byDay = new Map<string, MilkCollection[]>();
      periodCollections.forEach((c) => {
        const list = byDay.get(c.date) || [];
        list.push(c);
        byDay.set(c.date, list);
      });
      return Array.from(byDay.entries())
        .sort((a, b) => b[0].localeCompare(a[0]))
        .map(([date, rows]) => {
          const qty = rows.reduce((s, r) => s + r.quantityL, 0);
          const amt = rows.reduce((s, r) => s + r.totalAmount, 0);
          const avgF = qty > 0 ? rows.reduce((s, r) => s + r.fat * r.quantityL, 0) / qty : 0;
          const avgL = qty > 0 ? rows.reduce((s, r) => s + r.clr * r.quantityL, 0) / qty : 0;
          return {
            label: date === TODAY ? `${date} (Today)` : date,
            entries: rows.length,
            qty,
            avgRate: qty > 0 ? amt / qty : 0,
            avgFat: avgF,
            avgLr: avgL,
            amt,
          };
        });
    }

    const buckets = [
      { label: 'This Week (Last 7 Days)', from: shiftDateDays(TODAY, -6), to: TODAY },
      { label: 'Previous Week (8-14 Days)', from: shiftDateDays(TODAY, -13), to: shiftDateDays(TODAY, -7) },
      { label: 'Week 3 (15-21 Days)', from: shiftDateDays(TODAY, -20), to: shiftDateDays(TODAY, -14) },
      { label: 'Week 4 (22-30 Days)', from: shiftDateDays(TODAY, -29), to: shiftDateDays(TODAY, -21) },
    ];

    return buckets
      .map((b) => {
        const rows = farmerAllCollections.filter(
          (c) =>
            c.date >= b.from &&
            c.date <= b.to &&
            (shiftFilter === 'ALL' || c.shift === shiftFilter)
        );
        const qty = rows.reduce((s, r) => s + r.quantityL, 0);
        const amt = rows.reduce((s, r) => s + r.totalAmount, 0);
        const avgF = qty > 0 ? rows.reduce((s, r) => s + r.fat * r.quantityL, 0) / qty : 0;
        const avgL = qty > 0 ? rows.reduce((s, r) => s + r.clr * r.quantityL, 0) / qty : 0;
        return {
          label: b.label,
          entries: rows.length,
          qty,
          avgRate: qty > 0 ? amt / qty : 0,
          avgFat: avgF,
          avgLr: avgL,
          amt,
        };
      })
      .filter((b) => b.entries > 0);
  }, [periodMode, periodCollections, farmerAllCollections, shiftFilter]);

  const openEditModal = (entry: MilkCollection) => {
    setEditingEntry(entry);
    setEditShift(entry.shift);
    setEditAnimal(entry.milkType);
    setEditQty(String(entry.quantityL));
    setEditFat(String(entry.fat));
    setEditLr(String(entry.clr));
    setEditRate(String(entry.ratePerL));
    setEditSnf(entry.snf);
    setEditCalcSource('FAT_LR');
  };

  const handleEditFatLr = (nextFatStr: string, nextLrStr: string) => {
    setEditFat(nextFatStr);
    setEditLr(nextLrStr);
    setEditCalcSource('FAT_LR');
    const f = parseFloat(nextFatStr);
    const l = parseFloat(nextLrStr);
    if (!Number.isNaN(f) && !Number.isNaN(l) && f > 0 && l > 0) {
      const match = findClosestSheetCell(activeSheet, f, l);
      setEditRate(match.ratePerL.toFixed(2));
      setEditSnf(computeSnfFromFatLr(f, l));
    }
  };

  const handleEditRate = (nextRateStr: string) => {
    setEditRate(nextRateStr);
    setEditCalcSource('RATE');
    const r = parseFloat(nextRateStr);
    if (!Number.isNaN(r) && r > 0) {
      const match = findSheetByPerLitrePrice(activeSheet, r);
      setEditFat(match.fat.toFixed(1));
      setEditLr(String(match.lr));
      setEditSnf(match.snf);
    }
  };

  const saveEditChanges = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEntry) return;
    const qtyNum = parseFloat(editQty);
    const fatNum = parseFloat(editFat);
    const lrNum = parseFloat(editLr);
    const rateNum = parseFloat(editRate);
    if (
      Number.isNaN(qtyNum) ||
      qtyNum <= 0 ||
      Number.isNaN(fatNum) ||
      fatNum <= 0 ||
      Number.isNaN(lrNum) ||
      lrNum <= 0 ||
      Number.isNaN(rateNum) ||
      rateNum <= 0
    ) {
      return;
    }

    updateCollection(editingEntry.id, {
      shift: editShift,
      milkType: editAnimal,
      quantityL: qtyNum,
      fat: fatNum,
      clr: lrNum,
      snf: editSnf,
      ratePerL: rateNum,
      rateBreakdown:
        editCalcSource === 'RATE'
          ? `Updated via ₹${rateNum.toFixed(2)}/L → FAT ${fatNum.toFixed(1)}%, LR ${lrNum}`
          : `Updated FAT ${fatNum.toFixed(1)}%, LR ${lrNum} → ₹${rateNum.toFixed(2)}/L`,
    });
    setEditingEntry(null);
  };

  const editPreviewQty = Math.max(0, parseFloat(editQty) || 0);
  const editPreviewRate = Math.max(0, parseFloat(editRate) || 0);
  const editPreviewTotal = Number((editPreviewQty * editPreviewRate).toFixed(2));

  return (
    <div className="space-y-5">
      {/* Farmer Selector, Period Controls & Quick Financial Actions */}
      <Card>
        <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-12">
            {/* Searchable Full-Name Farmer Selector */}
            <div ref={dropdownRef} className="relative lg:col-span-6">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Select Farmer *
              </label>
              <button
                type="button"
                onClick={() => setFarmerDropdownOpen((p) => !p)}
                aria-expanded={farmerDropdownOpen}
                className="mt-1 flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left outline-none transition hover:border-green-500 focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
              >
                {selectedFarmer ? (
                  <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="rounded bg-green-100 px-2 py-0.5 text-xs font-bold text-green-800 dark:bg-green-900/40 dark:text-green-300">
                      {selectedFarmer.code}
                    </span>
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      {selectedFarmer.name}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      ({selectedFarmer.village} • {selectedFarmer.mobile})
                    </span>
                  </div>
                ) : (
                  <span className="text-sm text-slate-400">Select farmer...</span>
                )}
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                    farmerDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {farmerDropdownOpen && (
                <div className="absolute left-0 right-0 z-30 mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
                  <div className="border-b border-slate-100 p-2 dark:border-slate-800">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        ref={searchInputRef}
                        type="text"
                        value={farmerSearch}
                        onChange={(e) => setFarmerSearch(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            setFarmerDropdownOpen(false);
                          } else if (e.key === 'Enter' && filteredFarmers.length > 0) {
                            e.preventDefault();
                            setSelectedFarmerId(filteredFarmers[0].id);
                            setFarmerDropdownOpen(false);
                            setFarmerSearch('');
                          }
                        }}
                        placeholder="Search farmer by full name, ID, village, or mobile..."
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-sm outline-none focus:border-green-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                      {farmerSearch && (
                        <button
                          type="button"
                          onClick={() => setFarmerSearch('')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredFarmers.length === 0 ? (
                      <div className="px-4 py-4 text-center text-sm text-slate-500">
                        No farmer found matching &ldquo;{farmerSearch}&rdquo;.
                      </div>
                    ) : (
                      filteredFarmers.map((f) => {
                        const isSel = f.id === selectedFarmer?.id;
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => {
                              setSelectedFarmerId(f.id);
                              setFarmerDropdownOpen(false);
                              setFarmerSearch('');
                            }}
                            className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition hover:bg-green-50 dark:hover:bg-green-950/30 ${
                              isSel ? 'bg-green-50/80 dark:bg-green-950/40' : ''
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                                  {f.code}
                                </span>
                                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                                  {f.name}
                                </span>
                                <Badge variant={f.active ? 'green' : 'slate'}>
                                  {f.active ? 'Active' : 'Inactive'}
                                </Badge>
                              </div>
                              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                {f.village} • {f.mobile}
                              </p>
                            </div>
                            {isSel && <Check className="h-4 w-4 shrink-0 text-green-600" />}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Period + Shift Filters */}
            <div className="space-y-2 lg:col-span-6">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  History Period & Shift
                </label>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                  <Calendar className="h-3 w-3" />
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
                        : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}

                <select
                  value={shiftFilter}
                  onChange={(e) => setShiftFilter(e.target.value as 'ALL' | Shift)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="ALL">All Shifts</option>
                  <option value="Morning">Morning</option>
                  <option value="Evening">Evening</option>
                </select>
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

          {/* Manager Khata Action Bar */}
          <div className="no-print flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-3 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                Khata Quick Actions:
              </span>
              {selectedFarmer && (
                <span>
                  {selectedFarmer.code} • Bank {selectedFarmer.bankAccount}
                </span>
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
                Pay Farmer
              </button>
            </div>
          </div>
        </div>
      </Card>

      {/* 1. FARMER FINANCIAL SUMMARY (Date-wise & Lifetime) */}
      <Card
        title="Farmer Financial Summary (Khata & Ledger)"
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
          {/* 1. Total Milk Earnings */}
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

          {/* 2. Total Payments Made */}
          <div className="rounded-2xl border border-rose-200/80 bg-rose-50/40 p-3.5 dark:border-rose-900 dark:bg-rose-950/20">
            <div className="flex items-center justify-between text-xs font-semibold text-rose-800 dark:text-rose-300">
              <span>Total Payments Made</span>
              <ArrowUpRight className="h-4 w-4 text-rose-600" />
            </div>
            <p className="mt-1.5 text-xl font-extrabold text-rose-700 dark:text-rose-400">
              {formatINR(periodFinancialSummary.totalPaymentsMade)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Lifetime:{' '}
              <strong className="text-rose-700 dark:text-rose-300">
                {formatINR(lifetimeFinancialSummary.totalPaymentsMade)}
              </strong>
            </p>
          </div>

          {/* 3. Total Feed & Product Purchases */}
          <div className="rounded-2xl border border-rose-200/80 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
              <span>Feed & Product Purchases</span>
              <ShoppingBag className="h-4 w-4 text-rose-600" />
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

          {/* 4. Total Other Deductions */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
              <span>Other Deductions</span>
              <MinusCircle className="h-4 w-4 text-rose-600" />
            </div>
            <p className="mt-1.5 text-xl font-extrabold text-rose-600 dark:text-rose-400">
              {formatINR(periodFinancialSummary.totalOtherDeductions)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Lifetime: <strong>{formatINR(lifetimeFinancialSummary.totalOtherDeductions)}</strong>
              {lifetimeFinancialSummary.creditPendingPurchases > 0 && (
                <span className="ml-1 text-amber-600">
                  • Credit Due: {formatINR(lifetimeFinancialSummary.creditPendingPurchases)}
                </span>
              )}
            </p>
          </div>

          {/* 5. Net Balance Payable */}
          <div className="rounded-2xl border border-amber-300/80 bg-amber-50/70 p-3.5 dark:border-amber-900 dark:bg-amber-950/30">
            <div className="flex items-center justify-between text-xs font-semibold text-amber-900 dark:text-amber-300">
              <span>Net Balance Payable</span>
              <Wallet className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-1.5 text-xl font-extrabold text-amber-700 dark:text-amber-400">
              {formatINR(lifetimeFinancialSummary.netBalancePayable)}
            </p>
            <p className="mt-1 text-[11px] text-amber-800/80 dark:text-amber-300/80">
              Period Net:{' '}
              <strong>
                {periodFinancialSummary.rawNetBalance >= 0
                  ? formatINR(periodFinancialSummary.netBalancePayable)
                  : `-${formatINR(periodFinancialSummary.advanceReceivable)}`}
              </strong>
            </p>
          </div>

          {/* 6. Advance Amount / Farmer Receivable */}
          <div
            className={`rounded-2xl border p-3.5 ${
              lifetimeFinancialSummary.advanceReceivable > 0
                ? 'border-rose-300 bg-rose-50/80 dark:border-rose-900 dark:bg-rose-950/30'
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

        {/* Formula Transparency Strip */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2 text-[11px] text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
          <span>
            <strong>Lifetime Ledger Formula:</strong> Earnings (
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
              +{formatINR(lifetimeFinancialSummary.totalMilkEarnings)}
            </span>
            )
            {lifetimeFinancialSummary.totalRefunds > 0 && (
              <>
                {' '}
                + Refunds (
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  +{formatINR(lifetimeFinancialSummary.totalRefunds)}
                </span>
                )
              </>
            )}
            {lifetimeFinancialSummary.netAdjustments !== 0 && (
              <>
                {' '}
                {lifetimeFinancialSummary.netAdjustments >= 0 ? '+' : '-'} Adj (
                {formatINR(Math.abs(lifetimeFinancialSummary.netAdjustments))})
              </>
            )}{' '}
            − Payments (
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
            <strong className="text-amber-700 dark:text-amber-400">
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

      {/* Section Navigation Tabs inside Farmer History */}
      <div className="no-print flex flex-wrap gap-1.5 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {(
          [
            {
              id: 'LEDGER',
              label: `Farmer Khata Ledger (${filteredLedgerRows.length})`,
              icon: <BookOpen className="h-3.5 w-3.5" />,
            },
            {
              id: 'MILK',
              label: `Milk History & FAT/LR (${periodCollections.length})`,
              icon: <Droplets className="h-3.5 w-3.5" />,
            },
            {
              id: 'PURCHASES',
              label: `Feed & Product Purchases (${filteredPurchases.length})`,
              icon: <ShoppingBag className="h-3.5 w-3.5" />,
            },
            {
              id: 'PAYMENTS',
              label: `Payments & Receipts (${filteredPayments.length})`,
              icon: <Receipt className="h-3.5 w-3.5" />,
            },
            {
              id: 'REPORTS',
              label: 'Reports, Exports & Audit',
              icon: <FileSpreadsheet className="h-3.5 w-3.5" />,
            },
          ] as { id: HistorySubSection; label: string; icon: React.ReactNode }[]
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

      {/* SECTION 1: FARMER LEDGER TABLE */}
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

      {/* SECTION 2: EXISTING MILK HISTORY, KPI STRIP & FAT/LR UPDATE */}
      {activeSection === 'MILK' && (
        <div className="space-y-5">
          {/* Complete Farmer Milk Summary KPI Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-green-700 to-emerald-900 p-3.5 text-white shadow-xs">
              <p className="text-[11px] font-medium text-emerald-100">
                Total Milk ({summary.entries} entries)
              </p>
              <p className="mt-1 text-2xl font-extrabold">{summary.totalLitres.toFixed(1)} L</p>
              <p className="mt-0.5 text-[11px] text-emerald-100">
                AM {summary.morningLitres.toFixed(1)} L • PM {summary.eveningLitres.toFixed(1)} L
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Avg Rate / Litre
              </p>
              <p className="mt-1 text-xl font-bold text-green-700 dark:text-emerald-400">
                {formatINR(summary.avgRate)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">Weighted avg</p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Avg FAT / LR
              </p>
              <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                {summary.avgFat.toFixed(1)}% / {summary.avgLr.toFixed(1)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">SNF {summary.avgSnf.toFixed(1)}%</p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Period Total Value
              </p>
              <p className="mt-1 text-xl font-bold text-emerald-700 dark:text-emerald-400">
                {formatINR(summary.totalAmount)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">{dateRange.label}</p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Total Paid
              </p>
              <p className="mt-1 text-xl font-bold text-sky-700 dark:text-sky-400">
                {formatINR(lifetimeFinancialSummary.totalPaymentsMade)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">All payouts</p>
            </div>

            <div className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-3.5 shadow-xs dark:border-amber-900 dark:bg-amber-950/30">
              <p className="text-[11px] font-medium text-amber-800 dark:text-amber-300">
                Pending Balance
              </p>
              <p className="mt-1 text-xl font-bold text-amber-700 dark:text-amber-400">
                {formatINR(lifetimeFinancialSummary.netBalancePayable)}
              </p>
              <p className="mt-0.5 text-[11px] text-amber-700/80 dark:text-amber-300/80">
                Lifetime: {selectedFarmer?.totalSuppliedL.toFixed(1) || 0} L
              </p>
            </div>
          </div>

          {/* Weekly / Day-wise Summary Table */}
          <Card
            title={
              periodMode === 'WEEKLY' ? 'Day-wise Weekly Summary' : 'Week-wise Monthly Summary'
            }
            subtitle={
              selectedFarmer ? `${selectedFarmer.name} (${selectedFarmer.code})` : undefined
            }
            action={
              <button
                type="button"
                onClick={() => setShowBreakdown((s) => !s)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                {showBreakdown ? (
                  <>
                    <ChevronUp className="h-3.5 w-3.5" />
                    Minimize
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3.5 w-3.5" />
                    Expand
                  </>
                )}
              </button>
            }
          >
            {showBreakdown && (
              <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
                <table className="w-full border-collapse text-left text-xs sm:text-sm">
                  <thead className="bg-green-700 text-xs font-semibold capitalize tracking-wider text-white dark:bg-emerald-800">
                    <tr>
                      <th className="whitespace-nowrap px-3 py-2.5 sm:px-4">Period</th>
                      <th className="whitespace-nowrap px-3 py-2.5 text-right sm:px-4">Entries</th>
                      <th className="whitespace-nowrap px-3 py-2.5 text-right sm:px-4">
                        Total Milk
                      </th>
                      <th className="whitespace-nowrap px-3 py-2.5 text-right sm:px-4">
                        Avg FAT / LR
                      </th>
                      <th className="whitespace-nowrap px-3 py-2.5 text-right sm:px-4">
                        Avg Rate / L
                      </th>
                      <th className="whitespace-nowrap px-3 py-2.5 text-right sm:px-4">Total ₹</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
                    {periodBreakdownRows.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-6 text-center text-sm text-slate-500">
                          No collection records in this period.
                        </td>
                      </tr>
                    ) : (
                      periodBreakdownRows.map((row) => (
                        <tr
                          key={row.label}
                          className="hover:bg-green-50/40 dark:hover:bg-slate-800/50"
                        >
                          <td className="px-3 py-2.5 font-semibold text-slate-800 sm:px-4 dark:text-slate-100">
                            {row.label}
                          </td>
                          <td className="px-3 py-2.5 text-right sm:px-4">{row.entries}</td>
                          <td className="px-3 py-2.5 text-right font-bold sm:px-4">
                            {row.qty.toFixed(1)} L
                          </td>
                          <td className="px-3 py-2.5 text-right sm:px-4">
                            {row.avgFat.toFixed(1)}% / {row.avgLr.toFixed(1)}
                          </td>
                          <td className="px-3 py-2.5 text-right font-semibold text-green-700 sm:px-4 dark:text-emerald-400">
                            {formatINR(row.avgRate)}
                          </td>
                          <td className="px-3 py-2.5 text-right font-bold text-emerald-700 sm:px-4 dark:text-emerald-400">
                            {formatINR(row.amt)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          {/* Detailed Farmer Milk History with Direct Edit for Rate / LR / FAT */}
          <Card
            title="Milk History & Rate / FAT / LR Update"
            subtitle={
              selectedFarmer
                ? `All deliveries by ${selectedFarmer.name} • Click edit icon to update Rate, FAT, LR or Litres`
                : undefined
            }
            action={
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Badge variant="slate">Entries: {summary.entries}</Badge>
                <Badge variant="blue">Milk: {summary.totalLitres.toFixed(1)} L</Badge>
                <Badge variant="green">Total: {formatINR(summary.totalAmount)}</Badge>
              </div>
            }
          >
            <div className="mb-4 grid grid-cols-2 gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-3 sm:grid-cols-5 dark:border-emerald-900 dark:bg-emerald-950/30">
              <div>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Entries
                </p>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {summary.entries}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Total Milk
                </p>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {summary.totalLitres.toFixed(1)} L
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Avg FAT / LR
                </p>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {summary.avgFat.toFixed(1)}% / {summary.avgLr.toFixed(1)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Avg Rate / L
                </p>
                <p className="text-sm font-bold text-green-700 dark:text-emerald-400">
                  {formatINR(summary.avgRate)}
                </p>
              </div>
              <div className="col-span-2 sm:col-span-1 sm:text-right">
                <p className="text-[11px] font-medium text-green-800 dark:text-emerald-300">
                  Total Amount
                </p>
                <p className="text-base font-extrabold text-green-700 dark:text-emerald-400">
                  {formatINR(summary.totalAmount)}
                </p>
              </div>
            </div>

            <DataTable
              data={periodCollections}
              searchKeys={(c) => `${c.receiptNo} ${c.date} ${c.shift} ${c.milkType}`}
              searchPlaceholder="Search slip, date, shift, or animal..."
              exportConfig={{
                filename: `${selectedFarmer?.code || 'farmer'}-milk-history`,
                title: `${selectedFarmer?.name || 'Farmer'} Milk History (${dateRange.label})`,
                headers: [
                  'Date',
                  'Slip',
                  'Shift',
                  'Animal',
                  'Qty (L)',
                  'FAT %',
                  'LR',
                  'SNF %',
                  'Rate/L ₹',
                  'Total ₹',
                ],
                getRows: (rows) =>
                  rows.map((r) => [
                    r.date,
                    r.receiptNo,
                    r.shift,
                    r.milkType,
                    r.quantityL,
                    r.fat,
                    r.clr,
                    r.snf,
                    r.ratePerL,
                    r.totalAmount,
                  ]),
              }}
              columns={[
                {
                  key: 'date',
                  label: 'Date / Slip',
                  render: (c) => (
                    <div>
                      <p className="font-semibold">{c.date}</p>
                      <p className="font-mono text-[11px] text-green-700 dark:text-emerald-400">
                        {c.receiptNo} • {c.time}
                      </p>
                    </div>
                  ),
                },
                {
                  key: 'shift',
                  label: 'Shift / Milk',
                  render: (c) => (
                    <Badge variant={c.milkType === 'Buffalo' ? 'blue' : 'green'}>
                      {c.shift} • {c.milkType}
                    </Badge>
                  ),
                },
                {
                  key: 'qty',
                  label: 'Milk (L)',
                  align: 'right',
                  render: (c) => <span className="font-bold">{c.quantityL} L</span>,
                },
                {
                  key: 'fat',
                  label: 'FAT %',
                  align: 'right',
                  render: (c) => <span className="font-semibold">{c.fat}%</span>,
                },
                {
                  key: 'lr',
                  label: 'LR / SNF',
                  align: 'right',
                  render: (c) => (
                    <span className="text-xs">
                      LR {c.clr} / {c.snf}%
                    </span>
                  ),
                },
                {
                  key: 'rate',
                  label: 'Rate / L',
                  align: 'right',
                  render: (c) => (
                    <span className="font-semibold text-green-700 dark:text-emerald-400">
                      {formatINR(c.ratePerL)}
                    </span>
                  ),
                },
                {
                  key: 'total',
                  label: 'Total ₹',
                  align: 'right',
                  render: (c) => (
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                      {formatINR(c.totalAmount)}
                    </span>
                  ),
                },
                {
                  key: 'action',
                  label: 'Action',
                  align: 'right',
                  render: (c) => (
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(c)}
                        title="Update Rate / FAT / LR"
                        aria-label="Update Rate / FAT / LR"
                        className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-green-600 hover:text-green-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCollection(c.id)}
                        title="Reverse & Remove Entry"
                        aria-label="Reverse & Remove Entry"
                        className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ),
                },
              ]}
            />
          </Card>
        </div>
      )}

      {/* SECTION 3: FEED & PRODUCT PURCHASES */}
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

      {/* SECTION 4: FARMER PAYMENTS & RECEIPTS */}
      {activeSection === 'PAYMENTS' && (
        <Card
          title="Farmer Payment History & Receipts"
          subtitle="All payouts recorded via Cash, UPI & Bank Transfer with printable payment receipts"
          action={
            <button
              type="button"
              disabled={!effectiveLedgerPermissions.canRecordPayment}
              onClick={() => setPayModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-green-800 disabled:opacity-50"
            >
              <Wallet className="h-3.5 w-3.5" />
              Pay Farmer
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
                  <span className="text-xs font-semibold">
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

      {/* SECTION 5: REPORTS, EXPORTS, PERMISSIONS & AUDIT TRAIL */}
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

      {/* Existing Update Rate, LR, FAT & Quantity Modal */}
      <Modal
        open={!!editingEntry}
        onClose={() => setEditingEntry(null)}
        title="Update Milk Entry (Rate / FAT / LR)"
        subtitle={
          editingEntry
            ? `${editingEntry.farmerName} • ${editingEntry.receiptNo} (${editingEntry.date})`
            : undefined
        }
        maxWidth="max-w-lg"
      >
        {editingEntry && (
          <form onSubmit={saveEditChanges} className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Shift
                </label>
                <select
                  value={editShift}
                  onChange={(e) => setEditShift(e.target.value as Shift)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="Morning">Morning</option>
                  <option value="Evening">Evening</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Animal Milk
                </label>
                <select
                  value={editAnimal}
                  onChange={(e) => setEditAnimal(e.target.value as 'Cow' | 'Buffalo')}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="Buffalo">Buffalo</option>
                  <option value="Cow">Cow</option>
                </select>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Quantity (Litres) *
                </label>
                <input
                  type="number"
                  required
                  min="0.1"
                  step="any"
                  value={editQty}
                  onChange={(e) => setEditQty(e.target.value)}
                  className="mt-1 w-full rounded-xl border-2 border-slate-200 px-3 py-1.5 text-base font-bold outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      FAT % *
                    </label>
                    {editCalcSource === 'RATE' && (
                      <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
                        Auto
                      </span>
                    )}
                  </div>
                  <input
                    type="number"
                    required
                    min="0.1"
                    step="any"
                    value={editFat}
                    onChange={(e) => handleEditFatLr(e.target.value, editLr)}
                    className="mt-1 w-full rounded-xl border-2 border-green-600 bg-white px-3 py-2 text-base font-bold outline-none dark:bg-slate-900"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      LR *
                    </label>
                    {editCalcSource === 'RATE' && (
                      <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
                        Auto
                      </span>
                    )}
                  </div>
                  <input
                    type="number"
                    required
                    min="1"
                    step="any"
                    value={editLr}
                    onChange={(e) => handleEditFatLr(editFat, e.target.value)}
                    className="mt-1 w-full rounded-xl border-2 border-green-600 bg-white px-3 py-2 text-base font-bold outline-none dark:bg-slate-900"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <div className="flex items-center justify-between gap-1">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Rate ₹/L *
                    </label>
                    {editCalcSource === 'FAT_LR' && (
                      <span className="rounded bg-green-100 px-1.5 py-0.5 text-[10px] font-bold text-green-700 dark:bg-green-900/40 dark:text-green-300">
                        Auto
                      </span>
                    )}
                  </div>
                  <input
                    type="number"
                    required
                    min="1"
                    step="any"
                    value={editRate}
                    onChange={(e) => handleEditRate(e.target.value)}
                    className="mt-1 w-full rounded-xl border-2 border-sky-600 bg-white px-3 py-2 text-base font-bold outline-none dark:bg-slate-900"
                  />
                </div>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                SNF: <strong>{editSnf.toFixed(1)}%</strong> • Active Sheet:{' '}
                <strong>{activeSheet?.name || 'Standard'}</strong>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl bg-emerald-50/70 p-3.5 text-xs dark:bg-emerald-950/30">
              <div>
                <p className="text-slate-500 dark:text-slate-400">Previous Total</p>
                <p className="mt-0.5 text-base font-bold text-slate-700 dark:text-slate-200">
                  {formatINR(editingEntry.totalAmount)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-green-800 dark:text-emerald-300">Updated Total Payable</p>
                <p className="mt-0.5 inline-flex items-center gap-1 text-lg font-extrabold text-green-700 dark:text-emerald-400">
                  <IndianRupee className="h-4 w-4" />
                  {editPreviewTotal.toLocaleString('en-IN', {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 2,
                  })}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditingEntry(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-5 py-2 text-xs font-bold text-white hover:bg-green-800"
              >
                <CheckCircle2 className="h-4 w-4" />
                Save Update
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
