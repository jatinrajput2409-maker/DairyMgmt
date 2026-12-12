import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Droplets,
  Printer,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useDairy } from '../context/DairyContext';
import {
  Badge,
  Card,
  DataTable,
  Modal,
  PrintPreviewHeader,
  formatINR,
} from '../components/ui/Common';
import type { MilkCollection, Shift } from '../types/erp';
import { TODAY } from '../data/mockData';
import {
  findClosestSheetCell,
  findSheetByPerLitrePrice,
} from '../utils/rateSheetCalc';

export const ManagerMilkCollectionPage: React.FC = () => {
  const {
    farmers,
    collections,
    savedRateSheets,
    selectedBranchId,
    business,
    addCollection,
    deleteCollection,
  } = useDairy();

  const activeSheet = useMemo(
    () => savedRateSheets.find((s) => s.active) || savedRateSheets[0],
    [savedRateSheets]
  );

  const activeFarmers = useMemo(
    () =>
      farmers.filter(
        (f) => f.active && (selectedBranchId === 'ALL' || f.branchId === selectedBranchId)
      ),
    [farmers, selectedBranchId]
  );

  const [shift, setShift] = useState<Shift>(() =>
    new Date().getHours() < 13 ? 'Morning' : 'Evening'
  );
  const [farmerId, setFarmerId] = useState<string>(
    activeFarmers[0]?.id || farmers[0]?.id || ''
  );
  const [animalType, setAnimalType] = useState<'Cow' | 'Buffalo'>('Buffalo');
  const [quantityText, setQuantityText] = useState<string>('20');

  // Optional 2-way fields
  const [fatText, setFatText] = useState<string>('6.0');
  const [lrText, setLrText] = useState<string>('28');
  const [priceText, setPriceText] = useState<string>(() =>
    String(findClosestSheetCell(activeSheet, 6.0, 28).ratePerL)
  );
  const [snfValue, setSnfValue] = useState<number>(() =>
    findClosestSheetCell(activeSheet, 6.0, 28).snf
  );
  const [calcMode, setCalcMode] = useState<'FAT_LR' | 'PRICE'>('FAT_LR');

  const [dateFilter, setDateFilter] = useState<string>(TODAY);
  const [shiftFilter, setShiftFilter] = useState<'ALL' | Shift>(() =>
    new Date().getHours() < 13 ? 'Morning' : 'Evening'
  );
  const [receiptModal, setReceiptModal] = useState<MilkCollection | null>(null);
  const [entryMinimized, setEntryMinimized] = useState(false);
  const [farmerDropdownOpen, setFarmerDropdownOpen] = useState(false);
  const [farmerSearch, setFarmerSearch] = useState('');
  const farmerDropdownRef = useRef<HTMLDivElement | null>(null);
  const farmerSearchInputRef = useRef<HTMLInputElement | null>(null);

  const selectedFarmer = farmers.find((f) => f.id === farmerId) || activeFarmers[0];

  const filteredFarmers = useMemo(() => {
    const q = farmerSearch.trim().toLowerCase();
    if (!q) return activeFarmers;
    return activeFarmers.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.code.toLowerCase().includes(q) ||
        f.village.toLowerCase().includes(q) ||
        f.mobile.toLowerCase().includes(q)
    );
  }, [activeFarmers, farmerSearch]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        farmerDropdownRef.current &&
        !farmerDropdownRef.current.contains(event.target as Node)
      ) {
        setFarmerDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    if (farmerDropdownOpen) {
      setTimeout(() => farmerSearchInputRef.current?.focus(), 0);
    }
  }, [farmerDropdownOpen]);

  const handleSelectFarmer = (nextFarmerId: string) => {
    setFarmerId(nextFarmerId);
    const f = farmers.find((x) => x.id === nextFarmerId);
    if (f?.milkTypes[0] === 'Cow' || f?.milkTypes[0] === 'Buffalo') {
      handleAnimalSwitch(f.milkTypes[0]);
    }
    if (f?.shifts && f.shifts.length === 1) {
      setShift(f.shifts[0]);
    }
    setFarmerDropdownOpen(false);
    setFarmerSearch('');
  };

  const handleFatOrLrChange = (nextFatStr: string, nextLrStr: string) => {
    setFatText(nextFatStr);
    setLrText(nextLrStr);
    setCalcMode('FAT_LR');
    if (nextFatStr.trim() === '' || nextLrStr.trim() === '') {
      setPriceText('');
      return;
    }
    const f = parseFloat(nextFatStr);
    const l = parseFloat(nextLrStr);
    if (!Number.isNaN(f) && !Number.isNaN(l) && f > 0 && l > 0) {
      const match = findClosestSheetCell(activeSheet, f, l);
      setPriceText(match.ratePerL.toFixed(2));
      setSnfValue(match.snf);
    } else {
      setPriceText('');
    }
  };

  const handlePricePerLitreChange = (nextPriceStr: string) => {
    setPriceText(nextPriceStr);
    setCalcMode('PRICE');
    if (nextPriceStr.trim() === '') {
      setFatText('');
      setLrText('');
      return;
    }
    const p = parseFloat(nextPriceStr);
    if (!Number.isNaN(p) && p > 0) {
      const match = findSheetByPerLitrePrice(activeSheet, p);
      setFatText(match.fat.toFixed(1));
      setLrText(String(match.lr));
      setSnfValue(match.snf);
    } else {
      setFatText('');
      setLrText('');
    }
  };

  const handleAnimalSwitch = (mt: 'Cow' | 'Buffalo') => {
    setAnimalType(mt);
    const defaultFat = mt === 'Cow' ? '4.0' : '6.0';
    const defaultLr = '28';
    handleFatOrLrChange(defaultFat, defaultLr);
  };

  const qtyNum = Math.max(0, parseFloat(quantityText) || 0);
  const rateNum = Math.max(0, parseFloat(priceText) || 0);
  const fatNum = Math.max(0, parseFloat(fatText) || 0);
  const lrNum = Math.max(0, parseFloat(lrText) || 0);
  const totalAmount = Number((qtyNum * rateNum).toFixed(2));

  const handleSave = (e: React.FormEvent, openReceipt = false) => {
    e.preventDefault();
    if (!selectedFarmer || qtyNum <= 0) return;

    const breakdown =
      calcMode === 'PRICE'
        ? `Matched from "${activeSheet?.name || 'Rate Sheet'}" by ₹${rateNum.toFixed(2)}/L → FAT ${fatNum.toFixed(1)}%, LR ${lrNum}`
        : `From "${activeSheet?.name || 'Rate Sheet'}" (FAT ${fatNum.toFixed(1)}%, LR ${lrNum})`;

    const saved = addCollection({
      farmerId: selectedFarmer.id,
      milkType: animalType,
      shift,
      quantityL: qtyNum,
      fat: fatNum,
      snf: snfValue,
      clr: lrNum,
      overrideRatePerL: rateNum,
      overrideBreakdown: breakdown,
    });

    if (openReceipt) setReceiptModal(saved);
    setDateFilter(TODAY);
    if (shiftFilter !== 'ALL') setShiftFilter(shift);
    setQuantityText('');
  };

  const filteredCollections = useMemo(
    () =>
      collections.filter((c) => {
        if (selectedBranchId !== 'ALL' && c.branchId !== selectedBranchId) return false;
        if (dateFilter && c.date !== dateFilter) return false;
        if (shiftFilter !== 'ALL' && c.shift !== shiftFilter) return false;
        return true;
      }),
    [collections, selectedBranchId, dateFilter, shiftFilter]
  );

  const farmerTodayShifts = useMemo(() => {
    if (!selectedFarmer) return { morningL: 0, eveningL: 0 };
    const todays = collections.filter(
      (c) => c.farmerId === selectedFarmer.id && c.date === TODAY
    );
    return {
      morningL: todays
        .filter((c) => c.shift === 'Morning')
        .reduce((s, c) => s + c.quantityL, 0),
      eveningL: todays
        .filter((c) => c.shift === 'Evening')
        .reduce((s, c) => s + c.quantityL, 0),
    };
  }, [collections, selectedFarmer]);

  const shiftSummary = useMemo(() => {
    const todays = collections.filter(
      (c) => (selectedBranchId === 'ALL' || c.branchId === selectedBranchId) && c.date === TODAY
    );
    return {
      morningL: todays.filter((c) => c.shift === 'Morning').reduce((s, c) => s + c.quantityL, 0),
      eveningL: todays.filter((c) => c.shift === 'Evening').reduce((s, c) => s + c.quantityL, 0),
    };
  }, [collections, selectedBranchId]);

  return (
    <div className="space-y-5">
      {/* Active Sheet Status & Minimize Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white px-4 py-2.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Milk Collection Entry
          </span>
          {activeSheet && (
            <Badge variant="green">
              Active Rate Sheet: {activeSheet.name}
            </Badge>
          )}
        </div>
        <button
          type="button"
          onClick={() => setEntryMinimized((prev) => !prev)}
          aria-expanded={!entryMinimized}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-green-600 hover:bg-green-50 hover:text-green-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          {entryMinimized ? (
            <>
              <ChevronDown className="h-4 w-4" />
              Expand
            </>
          ) : (
            <>
              <ChevronUp className="h-4 w-4" />
              Minimize
            </>
          )}
        </button>
      </div>

      {/* Entry Form + Live Calculation */}
      {!entryMinimized && (
      <div className="grid gap-6 lg:grid-cols-12">
        <Card title="Record Farmer Milk" className="lg:col-span-8">
          <form onSubmit={(e) => handleSave(e, false)} className="space-y-5">
            {/* Row 1: Searchable Farmer Selector (Full Name) + Shift, Animal Milk, Litres */}
            <div className="space-y-4">
              <div ref={farmerDropdownRef} className="relative">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Select Farmer *
                </label>
                <button
                  type="button"
                  onClick={() => setFarmerDropdownOpen((prev) => !prev)}
                  aria-expanded={farmerDropdownOpen}
                  className="mt-1 flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left outline-none transition hover:border-green-500 focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                >
                  {selectedFarmer ? (
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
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
                          ref={farmerSearchInputRef}
                          type="text"
                          value={farmerSearch}
                          onChange={(e) => setFarmerSearch(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') {
                              setFarmerDropdownOpen(false);
                            } else if (e.key === 'Enter' && filteredFarmers.length > 0) {
                              e.preventDefault();
                              handleSelectFarmer(filteredFarmers[0].id);
                            }
                          }}
                          placeholder="Search farmer by full name, ID, village, or mobile..."
                          className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-sm outline-none focus:border-green-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                        {farmerSearch && (
                          <button
                            type="button"
                            onClick={() => setFarmerSearch('')}
                            aria-label="Clear farmer search"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredFarmers.length === 0 ? (
                        <div className="px-4 py-4 text-center text-sm text-slate-500">
                          No active farmer found matching &ldquo;{farmerSearch}&rdquo;.
                        </div>
                      ) : (
                        filteredFarmers.map((f) => {
                          const isSelected = f.id === selectedFarmer?.id;
                          return (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => handleSelectFarmer(f.id)}
                              className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition hover:bg-green-50 dark:hover:bg-green-950/30 ${
                                isSelected ? 'bg-green-50/80 dark:bg-green-950/40' : ''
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
                                </div>
                                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                  {f.village} • {f.mobile} • {(f.shifts || ['Morning', 'Evening']).join(' & ')}
                                </p>
                              </div>
                              {isSelected && (
                                <Check className="h-4 w-4 shrink-0 text-green-600" />
                              )}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Shift *
                  </label>
                  <select
                    value={shift}
                    onChange={(e) => setShift(e.target.value as Shift)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="Morning">Morning</option>
                    <option value="Evening">Evening</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Animal Milk *
                  </label>
                  <select
                    value={animalType}
                    onChange={(e) => handleAnimalSwitch(e.target.value as 'Cow' | 'Buffalo')}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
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
                    value={quantityText}
                    onChange={(e) => setQuantityText(e.target.value)}
                    placeholder="0.0"
                    className="mt-1 w-full rounded-xl border-2 border-slate-200 px-3 py-2 text-lg font-bold outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>
            </div>

            {/* Selected Farmer's Today Morning & Evening Shift Status */}
            {selectedFarmer && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2 text-xs dark:bg-slate-800/70">
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {selectedFarmer.name} — Today&apos;s Shifts:
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={farmerTodayShifts.morningL > 0 ? 'green' : 'amber'}>
                    Morning: {farmerTodayShifts.morningL > 0 ? `${farmerTodayShifts.morningL} L ✓` : 'Pending'}
                  </Badge>
                  <Badge variant={farmerTodayShifts.eveningL > 0 ? 'green' : 'amber'}>
                    Evening: {farmerTodayShifts.eveningL > 0 ? `${farmerTodayShifts.eveningL} L ✓` : 'Pending'}
                  </Badge>
                </div>
              </div>
            )}

            {/* Row 2: FAT, LR & Per Litre Price */}
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 sm:p-4 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      FAT % (Optional)
                    </label>
                    {calcMode === 'PRICE' && fatText !== '' && (
                      <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
                        Auto
                      </span>
                    )}
                  </div>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    placeholder="e.g. 4.5"
                    value={fatText}
                    onChange={(e) => handleFatOrLrChange(e.target.value, lrText)}
                    className={`mt-1 w-full rounded-xl border-2 px-3 py-2 text-base font-bold outline-none dark:bg-slate-900 ${calcMode === 'FAT_LR'
                      ? 'border-green-600 bg-white'
                      : 'border-sky-300 bg-sky-50/40 dark:border-sky-700'
                      }`}
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      LR (Optional)
                    </label>
                    {calcMode === 'PRICE' && lrText !== '' && (
                      <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
                        Auto
                      </span>
                    )}
                  </div>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    placeholder="e.g. 28"
                    value={lrText}
                    onChange={(e) => handleFatOrLrChange(fatText, e.target.value)}
                    className={`mt-1 w-full rounded-xl border-2 px-3 py-2 text-base font-bold outline-none dark:bg-slate-900 ${calcMode === 'FAT_LR'
                      ? 'border-green-600 bg-white'
                      : 'border-sky-300 bg-sky-50/40 dark:border-sky-700'
                      }`}
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Per Litre Price ₹/L (Optional)
                    </label>
                    {calcMode === 'FAT_LR' && priceText !== '' && (
                      <span className="rounded bg-green-100 px-1.5 py-0.5 text-[10px] font-bold text-green-700 dark:bg-green-900/40 dark:text-green-300">
                        Auto
                      </span>
                    )}
                  </div>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    placeholder="e.g. 38.50"
                    value={priceText}
                    onChange={(e) => handlePricePerLitreChange(e.target.value)}
                    className={`mt-1 w-full rounded-xl border-2 px-3 py-2 text-base font-bold outline-none dark:bg-slate-900 ${calcMode === 'PRICE'
                      ? 'border-sky-600 bg-white'
                      : 'border-slate-200 bg-white dark:border-slate-700'
                      }`}
                  />
                </div>
              </div>
            </div>

            {/* Mobile Quick Live Total Bar */}
            <div className="flex items-center justify-between rounded-xl bg-green-700 px-4 py-3 text-white lg:hidden">
              <div>
                <p className="text-[11px] text-emerald-100">
                  {qtyNum} L × {formatINR(rateNum)}/L • SNF {snfValue.toFixed(1)}%
                </p>
                <p className="text-lg font-extrabold">{formatINR(totalAmount)}</p>
              </div>
              <span className="rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-semibold">
                Payable
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:justify-end">
              <button
                type="button"
                onClick={() => {
                  setQuantityText('');
                  handleFatOrLrChange(animalType === 'Cow' ? '4.0' : '6.0', '28');
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
              <button
                type="button"
                onClick={(e) => handleSave(e as unknown as React.FormEvent, true)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-green-700 bg-green-50 px-4 py-2.5 text-xs font-bold text-green-800 hover:bg-green-100 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
              >
                <Printer className="h-4 w-4" />
                Save & Print
              </button>
              <button
                type="submit"
                className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-green-700 px-6 py-3 text-xs font-bold text-white shadow-xs hover:bg-green-800 sm:col-span-1 sm:py-2.5"
              >
                <CheckCircle2 className="h-4 w-4" />
                Save Collection
              </button>
            </div>
          </form>
        </Card>

        {/* Live Calculation Summary Card */}
        <Card title="Rate & Total Summary" className="hidden lg:block lg:col-span-4">
          <div className="space-y-4">
            <div className="rounded-2xl bg-gradient-to-br from-green-700 to-emerald-900 p-4 text-white">
              <p className="text-xs text-emerald-100">Total Amount Payable</p>
              <p className="mt-1 text-3xl font-extrabold">{formatINR(totalAmount)}</p>
              <p className="mt-1 text-xs font-medium text-emerald-100">
                {qtyNum} Litres × {formatINR(rateNum)} / Litre
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
                <p className="text-slate-400">Per Litre Price</p>
                <p className="mt-0.5 text-base font-bold text-green-700 dark:text-emerald-400">
                  {formatINR(rateNum)}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
                <p className="text-slate-400">SNF %</p>
                <p className="mt-0.5 text-base font-bold">{snfValue.toFixed(1)}%</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
                <p className="text-slate-400">FAT %</p>
                <p className="mt-0.5 font-bold">{fatNum.toFixed(1)}%</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
                <p className="text-slate-400">LR</p>
                <p className="mt-0.5 font-bold">{lrNum}</p>
              </div>
            </div>
          </div>
        </Card>
      </div>
      )}

      {/* Collection History Table */}
      <Card
        title="Milk Collection List"
        action={
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Badge variant="green">Today Morning: {shiftSummary.morningL.toFixed(1)} L</Badge>
            <Badge variant="blue">Today Evening: {shiftSummary.eveningL.toFixed(1)} L</Badge>
          </div>
        }
      >
        <DataTable
          data={filteredCollections}
          searchKeys={(c) => `${c.receiptNo} ${c.farmerName} ${c.farmerCode} ${c.milkType} ${c.shift}`}
          searchPlaceholder="Search farmer, slip, or animal..."
          exportConfig={{
            filename: 'milk-collection-records',
            title: 'Milk Collection Records',
            headers: ['Slip', 'Date', 'Shift', 'Farmer', 'Animal', 'Qty (L)', 'FAT %', 'LR', 'SNF %', 'Rate/L', 'Total ₹'],
            getRows: (rows) =>
              rows.map((r) => [
                r.receiptNo,
                r.date,
                r.shift,
                r.farmerName,
                r.milkType,
                r.quantityL,
                r.fat,
                r.clr,
                r.snf,
                r.ratePerL,
                r.totalAmount,
              ]),
          }}
          filterSlot={
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              <div className="flex flex-1 items-center justify-between gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs sm:flex-initial dark:border-slate-700 dark:bg-slate-800">
                <input
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="bg-transparent font-medium outline-none"
                />
                <div className="flex items-center gap-1">
                  {dateFilter !== TODAY && (
                    <button
                      type="button"
                      onClick={() => setDateFilter(TODAY)}
                      className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-green-700 hover:bg-emerald-100 dark:bg-emerald-950 dark:text-emerald-300"
                    >
                      Today
                    </button>
                  )}
                  {dateFilter && (
                    <button
                      type="button"
                      onClick={() => setDateFilter('')}
                      title="Show All Dates"
                      className="rounded px-1 text-[10px] font-semibold text-slate-400 hover:text-slate-700"
                    >
                      All
                    </button>
                  )}
                </div>
              </div>
              <select
                value={shiftFilter}
                onChange={(e) => setShiftFilter(e.target.value as 'ALL' | Shift)}
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium sm:flex-initial dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="Morning">Morning Shift</option>
                <option value="Evening">Evening Shift</option>
                <option value="ALL">All Shifts</option>
              </select>
            </div>
          }
          columns={[
            {
              key: 'receipt',
              label: 'Slip',
              render: (c) => (
                <div>
                  <span className="font-mono text-xs font-bold text-green-700 dark:text-emerald-400">
                    {c.receiptNo}
                  </span>
                  <p className="text-[11px] text-slate-400">
                    {c.date} • {c.time}
                  </p>
                </div>
              ),
            },
            {
              key: 'farmer',
              label: 'Farmer',
              render: (c) => (
                <div>
                  <p className="font-semibold">{c.farmerName}</p>
                  <p className="text-xs text-slate-400">{c.farmerCode}</p>
                </div>
              ),
            },
            {
              key: 'animal',
              label: 'Animal / Shift',
              render: (c) => (
                <Badge variant={c.milkType === 'Buffalo' ? 'blue' : 'green'}>
                  {c.milkType} • {c.shift}
                </Badge>
              ),
            },
            {
              key: 'qty',
              label: 'Litres',
              align: 'right',
              render: (c) => <span className="font-bold">{c.quantityL} L</span>,
            },
            {
              key: 'quality',
              label: 'FAT / LR / SNF',
              align: 'right',
              render: (c) => (
                <span className="text-xs">
                  {c.fat}% / LR {c.clr} / {c.snf}%
                </span>
              ),
            },
            {
              key: 'rate',
              label: 'Rate / L',
              align: 'right',
              render: (c) => formatINR(c.ratePerL),
            },
            {
              key: 'amt',
              label: 'Total',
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
                    onClick={() => setReceiptModal(c)}
                    title="Print Slip"
                    aria-label="Print Slip"
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-green-600 hover:text-green-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    <Printer className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCollection(c.id)}
                    title="Delete Entry"
                    aria-label="Delete Entry"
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

      {/* Slip Print Modal */}
      <Modal
        open={!!receiptModal}
        onClose={() => setReceiptModal(null)}
        title="Collection Slip"
        maxWidth="max-w-md"
      >
        {receiptModal && (
          <div>
            <PrintPreviewHeader title="Milk Collection Slip" />
            <div className="mx-auto max-w-[300px] rounded-xl border border-dashed border-slate-300 bg-white p-4 font-mono text-xs text-slate-900">
              <div className="border-b border-dashed border-slate-300 pb-2 text-center">
                <Droplets className="mx-auto h-5 w-5 text-green-700" />
                <p className="text-sm font-bold">{business.name}</p>
                <p className="text-[10px] text-slate-500">MILK COLLECTION SLIP</p>
              </div>
              <div className="mt-2 space-y-1 border-b border-dashed border-slate-300 pb-2">
                <div className="flex justify-between">
                  <span>Slip No:</span>
                  <strong>{receiptModal.receiptNo}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Date / Shift:</span>
                  <span>
                    {receiptModal.date} ({receiptModal.shift})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Farmer:</span>
                  <span>
                    {receiptModal.farmerName} ({receiptModal.farmerCode})
                  </span>
                </div>
              </div>
              <div className="mt-2 space-y-1 border-b border-dashed border-slate-300 pb-2">
                <div className="flex justify-between">
                  <span>Animal Milk:</span>
                  <strong>{receiptModal.milkType}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Quantity:</span>
                  <strong>{receiptModal.quantityL} Litres</strong>
                </div>
                <div className="flex justify-between">
                  <span>FAT / LR / SNF:</span>
                  <span>
                    {receiptModal.fat}% / {receiptModal.clr} / {receiptModal.snf}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Rate / Litre:</span>
                  <span>{formatINR(receiptModal.ratePerL)}</span>
                </div>
              </div>
              <div className="mt-2 flex justify-between text-sm font-bold">
                <span>TOTAL PAYABLE:</span>
                <span>{formatINR(receiptModal.totalAmount)}</span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
