import React, { useMemo, useState } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  Wallet,
} from 'lucide-react';
import { useDairy } from '../../context/DairyContext';
import { Card, formatINR } from '../../components/ui/Common';
import type { MilkCollection, Shift } from '../../types/erp';
import { TODAY } from '../../data/mockData';
import { FarmerSelectorDropdown } from '../../components/manager/FarmerSelectorDropdown';

type PeriodMode = 'WEEKLY' | 'MONTHLY' | 'THIS_MONTH' | 'ALL' | 'CUSTOM';

const shiftDateDays = (baseIso: string, deltaDays: number) => {
  const d = new Date(`${baseIso}T00:00:00`);
  d.setDate(d.getDate() + deltaDays);
  return d.toISOString().slice(0, 10);
};

export const ManagerFarmerHistoryPage: React.FC = () => {
  const {
    farmers,
    collections,
    selectedBranchId,
    openModule,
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
  const [shiftFilter, setShiftFilter] = useState<'ALL' | Shift>('ALL');
  const [customFrom, setCustomFrom] = useState<string>(() => shiftDateDays(TODAY, -29));
  const [customTo, setCustomTo] = useState<string>(TODAY);
  const [showBreakdown, setShowBreakdown] = useState(true);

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

  return (
    <div className="space-y-5">
      {/* Farmer Selector & Period Controls */}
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
                  History Period & Shift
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

          <div className="no-print flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400">
              {selectedFarmer && (
                <>
                  <strong className="text-slate-700 dark:text-slate-200">{selectedFarmer.name}</strong> ({selectedFarmer.code}) • Lifetime Supplied:{' '}
                  <strong>{selectedFarmer.totalSuppliedL.toFixed(1)} L</strong>
                </>
              )}
            </span>
            <button
              type="button"
              onClick={() => openModule('farmer_khata')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-green-700 bg-green-50 px-3.5 py-1.5 text-xs font-bold text-green-800 hover:bg-green-100 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
            >
              <Wallet className="h-3.5 w-3.5" />
              Open Khata, Advances & Purchases →
            </button>
          </div>
        </div>
      </Card>

      {/* Complete Farmer Milk Summary KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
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
            Period Milk Value
          </p>
          <p className="mt-1 text-xl font-bold text-emerald-700 dark:text-emerald-400">
            {formatINR(summary.totalAmount)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">{dateRange.label}</p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Lifetime Milk Supplied
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
            {selectedFarmer?.totalSuppliedL.toFixed(1) || 0} L
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">All recorded shifts</p>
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
              <thead className="bg-green-700 text-xs font-semibold uppercase tracking-wider text-white dark:bg-emerald-800">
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
    </div>
  );
};
