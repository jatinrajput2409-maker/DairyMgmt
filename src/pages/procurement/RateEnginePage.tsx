import React, { useMemo, useState } from 'react';
import { Calculator, History, Save } from 'lucide-react';
import { useDairy } from '../../context/DairyContext';
import { Badge, Card, formatINR } from '../../components/ui/Common';
import type { MilkRateConfig } from '../../types/erp';
import { TODAY } from '../../data/mockData';

export const RateEnginePage: React.FC = () => {
  const { rateConfigs, rateHistory, updateRateConfig, calculateMilkRate, farmers } = useDairy();

  const [activeMilkType, setActiveMilkType] = useState<'Cow' | 'Buffalo'>('Buffalo');
  const currentCfg = rateConfigs.find((r) => r.milkType === activeMilkType) || rateConfigs[0];
  const [draft, setDraft] = useState<MilkRateConfig>(currentCfg);

  const [simFat, setSimFat] = useState(activeMilkType === 'Buffalo' ? 6.8 : 4.3);
  const [simSnf, setSimSnf] = useState(activeMilkType === 'Buffalo' ? 9.0 : 8.5);
  const [simQty, setSimQty] = useState(40);

  const switchMilkType = (mt: 'Cow' | 'Buffalo') => {
    setActiveMilkType(mt);
    const next = rateConfigs.find((r) => r.milkType === mt) || rateConfigs[0];
    setDraft(next);
    setSimFat(mt === 'Buffalo' ? 6.8 : 4.3);
    setSimSnf(mt === 'Buffalo' ? 9.0 : 8.5);
  };

  const fatSteps = activeMilkType === 'Buffalo' ? [5.5, 6.0, 6.5, 7.0, 7.5] : [3.2, 3.6, 4.0, 4.4, 4.8];
  const snfSteps = activeMilkType === 'Buffalo' ? [8.4, 8.8, 9.0, 9.2] : [8.0, 8.3, 8.6, 8.9];

  const simResult = useMemo(
    () => calculateMilkRate(activeMilkType, simFat, simSnf, simQty),
    [activeMilkType, simFat, simSnf, simQty, calculateMilkRate]
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateRateConfig({ ...draft, effectiveDate: draft.effectiveDate || TODAY });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Pricing Formula & Rate Chart</span>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          {(['Cow', 'Buffalo'] as const).map((mt) => (
            <button
              key={mt}
              onClick={() => switchMilkType(mt)}
              className={`rounded-lg px-4 py-1.5 text-xs font-bold transition-all ${
                activeMilkType === mt
                  ? 'bg-green-700 text-white'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {mt} Milk Rate Chart
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card
          title={`${activeMilkType} Milk Formula Configuration`}
          subtitle="Changes immediately apply to Quick Collection & Rate Matrix"
          className="lg:col-span-2"
        >
          <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="text-xs font-medium text-slate-500">Pricing Formula Mode</label>
              <select
                value={draft.formulaType}
                onChange={(e) => setDraft({ ...draft, formulaType: e.target.value as MilkRateConfig['formulaType'] })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="FAT_SNF_MIX">FAT + SNF Weighted Formula</option>
                <option value="FAT_ONLY">FAT-Only Multiplier Formula</option>
                <option value="FLAT_PLUS_BONUS">Flat Base + Quality Bonus</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Effective Date</label>
              <input
                type="date"
                value={draft.effectiveDate}
                onChange={(e) => setDraft({ ...draft, effectiveDate: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-500">Base Rate (₹/L)</label>
              <input
                type="number"
                step="0.5"
                value={draft.baseRate}
                onChange={(e) => setDraft({ ...draft, baseRate: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">FAT Multiplier (₹/unit)</label>
              <input
                type="number"
                step="0.1"
                value={draft.fatMultiplier}
                onChange={(e) => setDraft({ ...draft, fatMultiplier: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">SNF Multiplier (₹/unit)</label>
              <input
                type="number"
                step="0.1"
                value={draft.snfMultiplier}
                onChange={(e) => setDraft({ ...draft, snfMultiplier: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-500">FAT Weight (%)</label>
              <input
                type="number"
                value={draft.fatWeightPct}
                onChange={(e) =>
                  setDraft({ ...draft, fatWeightPct: Number(e.target.value), snfWeightPct: 100 - Number(e.target.value) })
                }
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">SNF Weight (%)</label>
              <input
                type="number"
                value={draft.snfWeightPct}
                onChange={(e) => setDraft({ ...draft, snfWeightPct: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Qty Bonus Threshold (L)</label>
              <input
                type="number"
                value={draft.qtyBonusThresholdL}
                onChange={(e) => setDraft({ ...draft, qtyBonusThresholdL: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Qty Bonus (₹/L)</label>
              <input
                type="number"
                step="0.25"
                value={draft.qtyBonusPerL}
                onChange={(e) => setDraft({ ...draft, qtyBonusPerL: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Min Accepted FAT %</label>
              <input
                type="number"
                step="0.1"
                value={draft.minFat}
                onChange={(e) => setDraft({ ...draft, minFat: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Min Accepted SNF %</label>
              <input
                type="number"
                step="0.1"
                value={draft.minSnf}
                onChange={(e) => setDraft({ ...draft, minSnf: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div className="sm:col-span-3 flex justify-end pt-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-green-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-green-800"
              >
                <Save className="h-4 w-4" />
                Apply & Publish Rate Chart
              </button>
            </div>
          </form>
        </Card>

        {/* Live Simulator */}
        <Card title="Live Rate Simulator" subtitle="Test before publishing">
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] text-slate-500">FAT %</label>
                <input
                  type="number"
                  step="0.1"
                  value={simFat}
                  onChange={(e) => setSimFat(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm font-bold dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500">SNF %</label>
                <input
                  type="number"
                  step="0.1"
                  value={simSnf}
                  onChange={(e) => setSimSnf(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm font-bold dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500">Litres</label>
                <input
                  type="number"
                  value={simQty}
                  onChange={(e) => setSimQty(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm font-bold dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="rounded-xl bg-emerald-50 p-4 dark:bg-emerald-950/50">
              <div className="flex items-center justify-between">
                <span className="text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-1">
                  <Calculator className="h-3.5 w-3.5" />
                  Calculated Rate
                </span>
                <Badge variant="green">Grade {simResult.grade}</Badge>
              </div>
              <p className="mt-1 text-2xl font-extrabold text-green-800 dark:text-emerald-300">
                {formatINR(simResult.ratePerL)} / L
              </p>
              <p className="mt-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                Total for {simQty}L: {formatINR(simResult.totalAmount)}
              </p>
              <p className="mt-2 font-mono text-[11px] text-slate-500 dark:text-slate-400">{simResult.breakdown}</p>
            </div>

            <div className="rounded-xl border border-slate-100 p-3 text-xs dark:border-slate-800">
              <p className="font-semibold mb-1.5">Farmer-Specific Overrides</p>
              {farmers
                .filter((f) => f.customRatePerLitre)
                .map((f) => (
                  <div key={f.id} className="flex justify-between py-1">
                    <span>{f.name}</span>
                    <span className="font-bold text-amber-600">{formatINR(f.customRatePerLitre!)}/L</span>
                  </div>
                ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Generated Rate Matrix + History */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={`${activeMilkType} FAT × SNF Rate Matrix (₹/Litre)`} subtitle="Live preview from active configuration">
          <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
            <table className="w-full text-center text-xs">
              <thead className="bg-green-700 text-white dark:bg-emerald-800 dark:text-white">
                <tr>
                  <th className="p-2.5 text-left">FAT \ SNF</th>
                  {snfSteps.map((s) => (
                    <th key={s} className="p-2.5">
                      {s.toFixed(1)}%
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {fatSteps.map((f) => (
                  <tr key={f}>
                    <td className="p-2 text-left font-bold text-green-700 dark:text-emerald-400">{f.toFixed(1)}%</td>
                    {snfSteps.map((s) => {
                      const r = calculateMilkRate(activeMilkType, f, s, 10);
                      return (
                        <td key={s} className="p-2 font-mono font-semibold">
                          ₹{r.ratePerL.toFixed(2)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card
          title="Historical Rate Changes"
          subtitle="Audit trail of rate revisions"
          action={<History className="h-4 w-4 text-slate-400" />}
        >
          <div className="space-y-2.5">
            {rateHistory.map((h) => (
              <div
                key={h.id}
                className="flex items-center justify-between rounded-xl border border-slate-100 p-3 text-xs dark:border-slate-800"
              >
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {h.milkType} Milk — {h.formulaLabel}
                  </p>
                  <p className="text-slate-500">
                    Effective {h.effectiveDate} • Updated by {h.changedBy}
                  </p>
                </div>
                <div className="text-right font-mono">
                  <p className="font-bold text-green-700 dark:text-emerald-400">Base ₹{h.baseRate}</p>
                  <p className="text-[11px] text-slate-400">
                    F×{h.fatMultiplier} / S×{h.snfMultiplier}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};
