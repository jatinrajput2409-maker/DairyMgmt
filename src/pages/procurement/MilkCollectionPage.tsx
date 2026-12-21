import React, { useMemo, useRef, useState } from 'react';
import { CheckCircle2, Droplets, Keyboard, Printer, Sun, Sunset, Trash2 } from 'lucide-react';
import { useDairy } from '../../context/DairyContext';
import { Badge, Card, DataTable, Modal, PrintPreviewHeader, formatINR } from '../../components/ui/Common';
import { TODAY } from '../../data/mockData';
import type { MilkCollection, Shift } from '../../types/erp';

export const MilkCollectionPage: React.FC = () => {
  const {
    farmers,
    collections,
    selectedBranchId,
    calculateMilkRate,
    addCollection,
    deleteCollection,
    business,
  } = useDairy();

  const activeFarmers = useMemo(
    () => farmers.filter((f) => f.active && (selectedBranchId === 'ALL' || f.branchId === selectedBranchId)),
    [farmers, selectedBranchId]
  );

  const [collectionDate, setCollectionDate] = useState<string>(TODAY);
  const [shift, setShift] = useState<Shift>(() => (new Date().getHours() < 13 ? 'Morning' : 'Evening'));
  const [farmerId, setFarmerId] = useState<string>(activeFarmers[0]?.id || farmers[0]?.id || '');
  const [milkType, setMilkType] = useState<'Cow' | 'Buffalo'>('Buffalo');
  const [quantityL, setQuantityL] = useState<string>('25');
  const [fat, setFat] = useState<string>('6.5');
  const [snf, setSnf] = useState<string>('8.9');
  const [clr, setClr] = useState<string>('29');
  const [shiftFilter, setShiftFilter] = useState<'ALL' | Shift>('ALL');
  const [receiptModal, setReceiptModal] = useState<MilkCollection | null>(null);

  const qtyRef = useRef<HTMLInputElement>(null);
  const fatRef = useRef<HTMLInputElement>(null);
  const snfRef = useRef<HTMLInputElement>(null);

  const selectedFarmer = farmers.find((f) => f.id === farmerId) || activeFarmers[0];

  const liveCalc = useMemo(() => {
    const q = Math.max(0, Number(quantityL) || 0);
    const f = Math.max(0, Number(fat) || 0);
    const s = Math.max(0, Number(snf) || 0);
    return calculateMilkRate(milkType, f, s, q, selectedFarmer);
  }, [milkType, fat, snf, quantityL, selectedFarmer, calculateMilkRate]);

  const handleSave = (e: React.FormEvent, openReceipt = false) => {
    e.preventDefault();
    if (!selectedFarmer) return;
    const saved = addCollection({
      farmerId: selectedFarmer.id,
      milkType,
      shift,
      date: collectionDate,
      quantityL: Number(quantityL) || 0,
      fat: Number(fat) || 0,
      snf: Number(snf) || 0,
      clr: Number(clr) || 28,
    });
    if (openReceipt) setReceiptModal(saved);
    setQuantityL('');
    qtyRef.current?.focus();
  };

  const filteredCollections = useMemo(() => {
    return collections.filter((c) => {
      if (selectedBranchId !== 'ALL' && c.branchId !== selectedBranchId) return false;
      if (shiftFilter !== 'ALL' && c.shift !== shiftFilter) return false;
      return true;
    });
  }, [collections, selectedBranchId, shiftFilter]);

  const shiftTotals = useMemo(() => {
    const m = filteredCollections.filter((c) => c.shift === 'Morning');
    const e = filteredCollections.filter((c) => c.shift === 'Evening');
    return {
      morningL: m.reduce((s, c) => s + c.quantityL, 0),
      morningAmt: m.reduce((s, c) => s + c.totalAmount, 0),
      eveningL: e.reduce((s, c) => s + c.quantityL, 0),
      eveningAmt: e.reduce((s, c) => s + c.totalAmount, 0),
    };
  }, [filteredCollections]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Collection Entry</span>
        <div className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
          <Keyboard className="h-3.5 w-3.5" />
          Enter: Qty → FAT → SNF
        </div>
      </div>

      {/* Fast Entry Desk + Live Price Breakdown */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card
          title="Quick Milk Collection Entry"
          subtitle="Minimal fields for collection center operators"
          className="lg:col-span-2"
          action={
            <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setShift('Morning')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  shift === 'Morning' ? 'bg-green-700 text-white' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                Morning
              </button>
              <button
                type="button"
                onClick={() => setShift('Evening')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  shift === 'Evening' ? 'bg-green-700 text-white' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Sunset className="h-3.5 w-3.5" />
                Evening
              </button>
            </div>
          }
        >
          <form onSubmit={(e) => handleSave(e, false)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Select Farmer</label>
                <select
                  value={selectedFarmer?.id || ''}
                  onChange={(e) => {
                    setFarmerId(e.target.value);
                    const f = farmers.find((x) => x.id === e.target.value);
                    if (f?.milkTypes[0] === 'Cow' || f?.milkTypes[0] === 'Buffalo') {
                      setMilkType(f.milkTypes[0]);
                    }
                  }}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                >
                  {activeFarmers.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.code} — {f.name} ({f.village})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Collection Date *</label>
                <input
                  type="date"
                  required
                  value={collectionDate}
                  onChange={(e) => setCollectionDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Milk Type</label>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  {(['Cow', 'Buffalo'] as const).map((mt) => (
                    <button
                      key={mt}
                      type="button"
                      onClick={() => {
                        setMilkType(mt);
                        if (mt === 'Cow') {
                          setFat('4.2');
                          setSnf('8.5');
                        } else {
                          setFat('6.8');
                          setSnf('9.0');
                        }
                      }}
                      className={`rounded-xl border py-2.5 text-sm font-semibold transition-all ${
                        milkType === mt
                          ? 'border-green-700 bg-green-700 text-white shadow-xs'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {mt} Milk
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Quantity (Litres)</label>
                <input
                  ref={qtyRef}
                  type="number"
                  required
                  min="0.5"
                  step="0.1"
                  value={quantityL}
                  onChange={(e) => setQuantityL(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      fatRef.current?.focus();
                    }
                  }}
                  placeholder="0.0"
                  className="mt-1 w-full rounded-xl border-2 border-slate-200 px-3 py-2.5 text-lg font-bold outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">FAT %</label>
                <input
                  ref={fatRef}
                  type="number"
                  required
                  min="1"
                  max="12"
                  step="0.1"
                  value={fat}
                  onChange={(e) => setFat(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      snfRef.current?.focus();
                    }
                  }}
                  className="mt-1 w-full rounded-xl border-2 border-slate-200 px-3 py-2.5 text-lg font-bold outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">SNF %</label>
                <input
                  ref={snfRef}
                  type="number"
                  required
                  min="5"
                  max="12"
                  step="0.1"
                  value={snf}
                  onChange={(e) => setSnf(e.target.value)}
                  className="mt-1 w-full rounded-xl border-2 border-slate-200 px-3 py-2.5 text-lg font-bold outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">LR (CLR)</label>
                <input
                  type="number"
                  value={clr}
                  onChange={(e) => {
                    const lrVal = e.target.value;
                    setClr(lrVal);
                    const f = Number(fat) || 0;
                    const l = Number(lrVal) || 0;
                    if (l >= 15) {
                      setSnf((l / 4 + 0.21 * f + 0.36).toFixed(1));
                    }
                  }}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-lg font-semibold outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-500">Quality Grade:</span>
                <Badge variant={liveCalc.grade === 'Rejected' ? 'red' : liveCalc.grade === 'B' ? 'amber' : 'green'}>
                  Grade {liveCalc.grade}
                </Badge>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={(e) => handleSave(e as unknown as React.FormEvent, true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-green-700 bg-green-50 px-4 py-2.5 text-xs font-bold text-green-800 hover:bg-green-100 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                >
                  <Printer className="h-4 w-4" />
                  Save & Print Slip
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-6 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-green-800"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Save Collection
                </button>
              </div>
            </div>
          </form>
        </Card>

        {/* Transparent Calculation Panel */}
        <Card title="Transparent Rate Calculation" subtitle="Live breakdown before saving">
          <div className="space-y-4">
            <div className="rounded-2xl bg-gradient-to-br from-green-700 to-emerald-900 p-4 text-white">
              <p className="text-xs text-emerald-100">Calculated Total Payable</p>
              <p className="mt-1 text-3xl font-extrabold">{formatINR(liveCalc.totalAmount)}</p>
              <p className="mt-1 text-xs font-medium text-emerald-100">
                {Number(quantityL) || 0} Litres × {formatINR(liveCalc.ratePerL)} / Litre
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-3 text-xs space-y-2 dark:bg-slate-800/70">
              <p className="font-semibold text-slate-700 dark:text-slate-200">Formula Breakdown:</p>
              <p className="font-mono text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                {liveCalc.breakdown}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                <p className="text-slate-400">Morning Shift</p>
                <p className="mt-0.5 font-bold text-slate-900 dark:text-white">{shiftTotals.morningL.toFixed(1)} L</p>
                <p className="text-[11px] text-emerald-600">{formatINR(shiftTotals.morningAmt)}</p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                <p className="text-slate-400">Evening Shift</p>
                <p className="mt-0.5 font-bold text-slate-900 dark:text-white">{shiftTotals.eveningL.toFixed(1)} L</p>
                <p className="text-[11px] text-emerald-600">{formatINR(shiftTotals.eveningAmt)}</p>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Collection History Table */}
      <Card title="Collection History">
        <DataTable
          data={filteredCollections}
          searchKeys={(c) => `${c.receiptNo} ${c.farmerName} ${c.farmerCode} ${c.milkType} ${c.shift}`}
          searchPlaceholder="Search receipt, farmer, or milk type..."
          exportConfig={{
            filename: 'milk-collections',
            title: 'Milk Collection History',
            headers: ['Receipt', 'Date', 'Shift', 'Farmer', 'Milk Type', 'Qty (L)', 'FAT', 'SNF', 'Rate/L', 'Amount'],
            getRows: (rows) =>
              rows.map((r) => [r.receiptNo, r.date, r.shift, r.farmerName, r.milkType, r.quantityL, r.fat, r.snf, r.ratePerL, r.totalAmount]),
          }}
          filterSlot={
            <select
              value={shiftFilter}
              onChange={(e) => setShiftFilter(e.target.value as 'ALL' | Shift)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="ALL">All Shifts</option>
              <option value="Morning">Morning Shift</option>
              <option value="Evening">Evening Shift</option>
            </select>
          }
          columns={[
            {
              key: 'receipt',
              label: 'Receipt',
              render: (c) => (
                <div>
                  <span className="font-mono text-xs font-bold text-green-700 dark:text-emerald-400">{c.receiptNo}</span>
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
              key: 'shift',
              label: 'Shift & Type',
              render: (c) => (
                <Badge variant={c.milkType === 'Buffalo' ? 'blue' : 'green'}>
                  {c.shift} • {c.milkType}
                </Badge>
              ),
            },
            {
              key: 'qty',
              label: 'Qty (L)',
              align: 'right',
              render: (c) => <span className="font-bold">{c.quantityL} L</span>,
            },
            {
              key: 'quality',
              label: 'FAT / SNF / Grade',
              align: 'right',
              render: (c) => (
                <span className="text-xs">
                  {c.fat}% / {c.snf}% • <strong>{c.qualityGrade}</strong>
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
              label: 'Amount',
              align: 'right',
              render: (c) => <span className="font-bold text-emerald-700 dark:text-emerald-400">{formatINR(c.totalAmount)}</span>,
            },
            {
              key: 'actions',
              label: 'Actions',
              align: 'right',
              render: (c) => (
                <div className="flex justify-end gap-1">
                  <button
                    onClick={() => setReceiptModal(c)}
                    title="Print Receipt"
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Printer className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => deleteCollection(c.id)}
                    title="Authorized Delete"
                    className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ),
            },
          ]}
        />
      </Card>

      {/* Thermal Collection Receipt Modal */}
      <Modal
        open={!!receiptModal}
        onClose={() => setReceiptModal(null)}
        title="Collection Slip (80mm Thermal Preview)"
        maxWidth="max-w-md"
      >
        {receiptModal && (
          <div>
            <PrintPreviewHeader title="Collection Thermal Slip" />
            <div className="mx-auto max-w-[300px] rounded-xl border border-dashed border-slate-300 bg-white p-4 font-mono text-xs text-slate-900">
              <div className="text-center border-b border-dashed border-slate-300 pb-2">
                <Droplets className="mx-auto h-5 w-5 text-green-700" />
                <p className="text-sm font-bold">{business.name}</p>
                <p className="text-[10px] text-slate-500">MILK COLLECTION RECEIPT</p>
              </div>
              <div className="mt-2 space-y-1 border-b border-dashed border-slate-300 pb-2">
                <div className="flex justify-between">
                  <span>Slip No:</span>
                  <strong>{receiptModal.receiptNo}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Date/Shift:</span>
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
                  <span>Milk Type:</span>
                  <strong>{receiptModal.milkType}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Quantity:</span>
                  <strong>{receiptModal.quantityL} Litres</strong>
                </div>
                <div className="flex justify-between">
                  <span>FAT / SNF / CLR:</span>
                  <span>
                    {receiptModal.fat}% / {receiptModal.snf}% / {receiptModal.clr}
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
              <p className="mt-2 text-[10px] text-slate-500">{receiptModal.rateBreakdown}</p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
