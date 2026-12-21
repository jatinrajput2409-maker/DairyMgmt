import React, { useMemo, useState } from 'react';
import { Factory, Flame, Plus } from 'lucide-react';
import { useDairy } from '../../context/DairyContext';
import { Badge, Card, DataTable, formatINR } from '../../components/ui/Common';
import type { ProductCategory } from '../../types/erp';
import { TODAY } from '../../data/mockData';

const CONVERSION_PRESETS: {
  product: string;
  category: ProductCategory;
  defaultYieldPct: number;
  unit: string;
  lossPct: number;
}[] = [
  { product: 'Malai Fresh Paneer (500g)', category: 'Paneer', defaultYieldPct: 19, unit: 'Kg', lossPct: 2.5 },
  { product: 'Thick Matka Curd / Dahi (400g)', category: 'Curd', defaultYieldPct: 92, unit: 'Kg', lossPct: 2.0 },
  { product: 'Desi Bilona Cow Ghee (1L)', category: 'Ghee', defaultYieldPct: 4.2, unit: 'Litre', lossPct: 2.0 },
  { product: 'Farm Salted Table Butter (500g)', category: 'Butter', defaultYieldPct: 6.5, unit: 'Kg', lossPct: 2.2 },
];

export const ProcessingPage: React.FC = () => {
  const { processingBatches, addProcessingBatch, branches, selectedBranchId } = useDairy();

  const [rawMilkType, setRawMilkType] = useState<'Cow' | 'Buffalo' | 'Mixed'>('Buffalo');
  const [inputMilkL, setInputMilkL] = useState<number>(200);
  const [pasteurizationTempC, setPasteurizationTempC] = useState<number>(72.5);
  const [presetIdx, setPresetIdx] = useState<number>(0);
  const [yieldPct, setYieldPct] = useState<number>(CONVERSION_PRESETS[0].defaultYieldPct);
  const [lossPct, setLossPct] = useState<number>(CONVERSION_PRESETS[0].lossPct);
  const [processingCost, setProcessingCost] = useState<number>(1200);

  const selectedPreset = CONVERSION_PRESETS[presetIdx];

  const preview = useMemo(() => {
    const usableMilk = inputMilkL * (1 - lossPct / 100);
    const outputQty = Number(((usableMilk * yieldPct) / 100).toFixed(2));
    const lossL = Number(((inputMilkL * lossPct) / 100).toFixed(2));
    return { outputQty, lossL };
  }, [inputMilkL, yieldPct, lossPct]);

  const handleStartBatch = (e: React.FormEvent) => {
    e.preventDefault();
    const branchId = selectedBranchId === 'ALL' ? branches[0]?.id || 'br-1' : selectedBranchId;
    addProcessingBatch({
      date: TODAY,
      rawMilkType,
      inputMilkL,
      pasteurizationTempC,
      qualityStatus: 'Passed',
      targetProduct: selectedPreset.product,
      targetCategory: selectedPreset.category,
      expectedYieldPct: yieldPct,
      outputQty: preview.outputQty,
      outputUnit: selectedPreset.unit,
      processingLossL: preview.lossL,
      processingCost,
      branchId,
    });
  };

  return (
    <div className="space-y-5">
      <span className="block text-xs font-bold uppercase tracking-wider text-slate-400">Processing & Conversion Batches</span>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Make Products from Milk" className="lg:col-span-2">
          <form onSubmit={handleStartBatch} className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="text-xs font-medium text-slate-500">Raw Milk Intake Type</label>
              <select
                value={rawMilkType}
                onChange={(e) => setRawMilkType(e.target.value as 'Cow' | 'Buffalo' | 'Mixed')}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option>Buffalo</option>
                <option>Cow</option>
                <option>Mixed</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Input Quantity (Litres)</label>
              <input
                type="number"
                min="10"
                value={inputMilkL}
                onChange={(e) => setInputMilkL(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Pasteurization Temp (°C)</label>
              <input
                type="number"
                step="0.5"
                value={pasteurizationTempC}
                onChange={(e) => setPasteurizationTempC(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-medium text-slate-500">Target Conversion Product</label>
              <select
                value={presetIdx}
                onChange={(e) => {
                  const idx = Number(e.target.value);
                  setPresetIdx(idx);
                  setYieldPct(CONVERSION_PRESETS[idx].defaultYieldPct);
                  setLossPct(CONVERSION_PRESETS[idx].lossPct);
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                {CONVERSION_PRESETS.map((p, i) => (
                  <option key={p.product} value={i}>
                    Milk → {p.product}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Processing Cost (₹)</label>
              <input
                type="number"
                value={processingCost}
                onChange={(e) => setProcessingCost(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-500">Configurable Yield (%)</label>
              <input
                type="number"
                step="0.1"
                value={yieldPct}
                onChange={(e) => setYieldPct(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Expected Loss (%)</label>
              <input
                type="number"
                step="0.1"
                value={lossPct}
                onChange={(e) => setLossPct(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-green-700 py-2.5 text-xs font-bold text-white hover:bg-green-800"
              >
                <Plus className="h-4 w-4" />
                Complete Batch
              </button>
            </div>
          </form>
        </Card>

        <Card title="Yield & Loss Projection" subtitle="Calculated dynamically">
          <div className="space-y-3 text-xs">
            <div className="rounded-2xl bg-gradient-to-br from-emerald-700 to-green-900 p-4 text-white">
              <div className="flex items-center justify-between">
                <span>Estimated Output</span>
                <Factory className="h-4 w-4 text-emerald-200" />
              </div>
              <p className="mt-1 text-2xl font-extrabold">
                {preview.outputQty} {selectedPreset.unit}
              </p>
              <p className="mt-0.5 text-emerald-100">{selectedPreset.product}</p>
            </div>
            <div className="flex justify-between rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
              <span className="flex items-center gap-1.5 text-slate-500">
                <Flame className="h-3.5 w-3.5 text-amber-500" />
                Pasteurization
              </span>
              <strong>{pasteurizationTempC}°C • Passed</strong>
            </div>
            <div className="flex justify-between rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
              <span className="text-slate-500">Processing Loss / Wastage</span>
              <strong className="text-rose-600">{preview.lossL} L</strong>
            </div>
          </div>
        </Card>
      </div>

      <Card title="Processing Batch History">
        <DataTable
          data={processingBatches.filter((b) => selectedBranchId === 'ALL' || b.branchId === selectedBranchId)}
          searchKeys={(b) => `${b.batchNo} ${b.targetProduct} ${b.rawMilkType}`}
          searchPlaceholder="Search batch number or target product..."
          columns={[
            {
              key: 'batch',
              label: 'Batch No',
              render: (b) => (
                <div>
                  <span className="font-mono text-xs font-bold text-green-700 dark:text-emerald-400">{b.batchNo}</span>
                  <p className="text-[11px] text-slate-400">{b.date}</p>
                </div>
              ),
            },
            {
              key: 'input',
              label: 'Raw Intake',
              render: (b) => (
                <span className="text-xs font-semibold">
                  {b.inputMilkL} L ({b.rawMilkType}) • {b.pasteurizationTempC}°C
                </span>
              ),
            },
            {
              key: 'target',
              label: 'Converted Product',
              render: (b) => (
                <div>
                  <p className="font-semibold">{b.targetProduct}</p>
                  <p className="text-[11px] text-slate-400">Yield: {b.expectedYieldPct}%</p>
                </div>
              ),
            },
            {
              key: 'out',
              label: 'Output Qty',
              align: 'right',
              render: (b) => (
                <span className="font-bold text-emerald-700 dark:text-emerald-400">
                  {b.outputQty} {b.outputUnit}
                </span>
              ),
            },
            {
              key: 'loss',
              label: 'Loss / Cost',
              align: 'right',
              render: (b) => (
                <div className="text-xs">
                  <span className="text-rose-600">{b.processingLossL} L loss</span>
                  <p className="text-slate-400">{formatINR(b.processingCost)}</p>
                </div>
              ),
            },
            {
              key: 'status',
              label: 'QC',
              render: (b) => <Badge variant="green">{b.qualityStatus}</Badge>,
            },
          ]}
        />
      </Card>
    </div>
  );
};
