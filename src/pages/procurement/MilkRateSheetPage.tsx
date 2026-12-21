import React, { useMemo, useState } from 'react';
import {
  Download,
  Edit3,
  FileSpreadsheet,
  FileText,
  Plus,
  Printer,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { useDairy } from '../../context/DairyContext';
import {
  Badge,
  Card,
  DataTable,
  Modal,
  exportToExcel,
  exportToPdf,
} from '../../components/ui/Common';
import type { SavedRateSheet } from '../../types/erp';
import { TODAY } from '../../data/mockData';

const computeSnf = (fat: number, lr: number) =>
  Number((lr / 4 + 0.21 * fat + 0.36).toFixed(2));

const defaultFormulaRate = (fat: number, lr: number) => {
  const snf = computeSnf(fat, lr);
  return Number((16 + fat * 6.0 * 0.6 + snf * 2.0 * 0.4).toFixed(2));
};

const STARTER_FATS = [3.0, 3.2, 3.4, 3.6, 3.8, 4.0, 4.5, 5.0, 5.5, 6.0];
const STARTER_LRS = [24, 25, 26, 27, 28, 29, 30];

const buildStarterRates = (fats: number[], lrs: number[]) => {
  const rates: Record<string, number> = {};
  fats.forEach((f) => {
    lrs.forEach((lr) => {
      rates[`${f.toFixed(1)}-${lr}`] = defaultFormulaRate(f, lr);
    });
  });
  return rates;
};

export const MilkRateSheetPage: React.FC<{
  viewMode?: 'list' | 'sheet';
  onViewModeChange?: (mode: 'list' | 'sheet') => void;
}> = ({ viewMode: controlledViewMode, onViewModeChange }) => {
  const {
    savedRateSheets,
    saveRateSheet,
    deleteRateSheet,
    activateRateSheet,
    business,
    branches,
    selectedBranchId,
    notify,
  } = useDairy();

  const [internalViewMode, setInternalViewMode] = useState<'list' | 'sheet'>('list');
  const viewMode = controlledViewMode ?? internalViewMode;
  const setViewMode = (mode: 'list' | 'sheet') => {
    setInternalViewMode(mode);
    onViewModeChange?.(mode);
  };
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [deleteTarget, setDeleteTarget] = useState<SavedRateSheet | null>(null);
  const [exportMenuOpen, setExportMenuOpen] = useState<boolean>(false);
  const [cellTextMap, setCellTextMap] = useState<Record<string, string>>({});
  const [snfTextMap, setSnfTextMap] = useState<Record<string, string>>({});

  const [draft, setDraft] = useState<Omit<SavedRateSheet, 'id' | 'updatedAt'>>({
    name: '',
    createdDate: TODAY,
    fatRows: STARTER_FATS,
    lrColumns: STARTER_LRS,
    cellRates: buildStarterRates(STARTER_FATS, STARTER_LRS),
    cellSnf: {},
    active: true,
  });

  const [newFatInput, setNewFatInput] = useState<string>('6.2');
  const [newLrInput, setNewLrInput] = useState<string>('31');

  const openCreateSheet = () => {
    setEditingId(undefined);
    setDraft({
      name: `Milk Rate Sheet ${savedRateSheets.length + 1}`,
      createdDate: TODAY,
      fatRows: [...STARTER_FATS],
      lrColumns: [...STARTER_LRS],
      cellRates: buildStarterRates(STARTER_FATS, STARTER_LRS),
      cellSnf: {},
      active: true,
    });
    setNewFatInput('6.2');
    setNewLrInput('31');
    setCellTextMap({});
    setSnfTextMap({});
    setViewMode('sheet');
  };

  const openExistingSheet = (sheet: SavedRateSheet) => {
    setEditingId(sheet.id);
    setDraft({
      name: sheet.name,
      createdDate: sheet.createdDate,
      fatRows: [...sheet.fatRows],
      lrColumns: [...sheet.lrColumns],
      cellRates: { ...sheet.cellRates },
      cellSnf: { ...(sheet.cellSnf || {}) },
      active: sheet.active,
    });
    const lastFat = sheet.fatRows[sheet.fatRows.length - 1] ?? 6.0;
    const lastLr = sheet.lrColumns[sheet.lrColumns.length - 1] ?? 30;
    setNewFatInput((lastFat + 0.2).toFixed(1));
    setNewLrInput(String(lastLr + 1));
    setCellTextMap({});
    setSnfTextMap({});
    setViewMode('sheet');
  };

  const handleAddFatRow = () => {
    const val = Number(Number(newFatInput).toFixed(1));
    if (!val || val <= 0 || val > 15) {
      notify('Invalid FAT %', 'Enter a valid FAT % (e.g. 6.2).', 'warning');
      return;
    }
    if (draft.fatRows.some((f) => Math.abs(f - val) < 0.05)) {
      notify('Row Exists', `FAT ${val.toFixed(1)}% row already exists.`, 'info');
      return;
    }
    const nextRows = [...draft.fatRows, val].sort((a, b) => a - b);
    const nextRates = { ...draft.cellRates };
    draft.lrColumns.forEach((lr) => {
      const k = `${val.toFixed(1)}-${lr}`;
      if (nextRates[k] === undefined) nextRates[k] = defaultFormulaRate(val, lr);
    });
    setDraft((d) => ({ ...d, fatRows: nextRows, cellRates: nextRates }));
    setNewFatInput((val + 0.2).toFixed(1));
  };

  const handleRemoveFatRow = (fat: number) => {
    if (draft.fatRows.length <= 1) return;
    setDraft((d) => ({
      ...d,
      fatRows: d.fatRows.filter((f) => Math.abs(f - fat) >= 0.05),
    }));
  };

  const handleAddLrCol = () => {
    const val = Math.round(Number(newLrInput));
    if (!val || val < 10 || val > 45) {
      notify('Invalid LR', 'Enter a valid LR reading (e.g. 31).', 'warning');
      return;
    }
    if (draft.lrColumns.includes(val)) {
      notify('Column Exists', `LR ${val} column already exists.`, 'info');
      return;
    }
    const nextCols = [...draft.lrColumns, val].sort((a, b) => a - b);
    const nextRates = { ...draft.cellRates };
    draft.fatRows.forEach((fat) => {
      const k = `${fat.toFixed(1)}-${val}`;
      if (nextRates[k] === undefined) nextRates[k] = defaultFormulaRate(fat, val);
    });
    setDraft((d) => ({ ...d, lrColumns: nextCols, cellRates: nextRates }));
    setNewLrInput(String(val + 1));
  };

  const handleRemoveLrCol = (lr: number) => {
    if (draft.lrColumns.length <= 1) return;
    setDraft((d) => ({
      ...d,
      lrColumns: d.lrColumns.filter((c) => c !== lr),
    }));
  };

  const activeBranchName = useMemo(
    () =>
      selectedBranchId === 'ALL'
        ? business.name
        : branches.find((b) => b.id === selectedBranchId)?.name || business.name,
    [selectedBranchId, branches, business.name]
  );

  const handleSaveSheet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) {
      notify('Sheet Name Required', 'Please enter a sheet name.', 'warning');
      return;
    }
    saveRateSheet({ ...draft, name: draft.name.trim(), id: editingId });
    setViewMode('list');
  };

  const buildSheetExportPayload = () => {
    const headers = ['FAT % \\ LR', ...draft.lrColumns.map((lr) => `LR ${lr}`)];
    const rows = draft.fatRows.map((fat) => [
      `${fat.toFixed(1)}%`,
      ...draft.lrColumns.map((lr) => {
        const key = `${fat.toFixed(1)}-${lr}`;
        const val = draft.cellRates[key] ?? defaultFormulaRate(fat, lr);
        const snfVal = draft.cellSnf?.[key] ?? computeSnf(fat, lr);
        return `₹${val.toFixed(2)} (SNF ${snfVal.toFixed(1)})`;
      }),
    ]);
    return {
      filename: (draft.name || 'milk-rate-sheet').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      title: `${draft.name || 'Milk Rate Sheet'} (${draft.createdDate})`,
      headers,
      rows,
    };
  };

  // =========================================================================
  // VIEW 1: SAVED MILK RATE SHEETS LIST (MAIN PAGE)
  // =========================================================================
  if (viewMode === 'list') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Milk Rate Sheets
            </h2>
            <Badge variant="green">{savedRateSheets.length} Sheets</Badge>
          </div>

          <button
            type="button"
            onClick={openCreateSheet}
            className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-green-800"
          >
            <Plus className="h-4 w-4" />
            Create Rate Sheet
          </button>
        </div>

        <Card>
          <DataTable
            data={savedRateSheets}
            searchKeys={(s) => `${s.name} ${s.createdDate}`}
            searchPlaceholder="Search rate sheet name or date..."
            exportConfig={{
              filename: 'milk-rate-sheets-list',
              title: 'Milk Rate Sheets',
              headers: ['Sheet Name', 'Created Date', 'Rows (FAT)', 'Columns (LR)', 'Status'],
              getRows: (rows) =>
                rows.map((r) => [
                  r.name,
                  r.createdDate,
                  r.fatRows.length,
                  r.lrColumns.length,
                  r.active ? 'Active' : 'Inactive',
                ]),
            }}
            columns={[
              {
                key: 'name',
                label: 'Sheet Name',
                render: (s) => (
                  <button
                    type="button"
                    onClick={() => openExistingSheet(s)}
                    className="group text-left"
                  >
                    <p className="font-semibold text-slate-900 group-hover:text-green-700 dark:text-white dark:group-hover:text-emerald-400">
                      {s.name}
                    </p>
                    <p className="text-[11px] text-slate-400">Updated: {s.updatedAt}</p>
                  </button>
                ),
              },
              {
                key: 'created',
                label: 'Created Date',
                render: (s) => <span className="text-xs font-medium">{s.createdDate}</span>,
              },
              {
                key: 'size',
                label: 'Grid Size',
                render: (s) => (
                  <span className="text-xs font-medium">
                    {s.fatRows.length} FAT × {s.lrColumns.length} LR
                  </span>
                ),
              },
              {
                key: 'status',
                label: 'Status',
                render: (s) => (
                  <button
                    type="button"
                    onClick={() => activateRateSheet(s.id)}
                    title={s.active ? 'Currently Active Sheet' : 'Click to Activate this Sheet'}
                    className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-semibold transition-all ${s.active
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'border-slate-200 bg-slate-100 text-slate-600 hover:border-green-500 hover:bg-green-50 hover:text-green-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                  >
                    <span
                      className={`inline-flex h-4 w-7 items-center rounded-full p-0.5 transition-colors ${s.active ? 'bg-green-600 justify-end' : 'bg-slate-300 justify-start dark:bg-slate-600'
                        }`}
                    >
                      <span className="h-3 w-3 rounded-full bg-white shadow-xs" />
                    </span>
                    <span>{s.active ? 'Active' : 'Inactive'}</span>
                  </button>
                ),
              },
              {
                key: 'action',
                label: 'Action',
                align: 'right',
                render: (s) => (
                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => openExistingSheet(s)}
                      title="Edit Rate Sheet"
                      aria-label="Edit Rate Sheet"
                      className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-green-600 hover:bg-green-50 hover:text-green-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(s)}
                      title="Delete Rate Sheet"
                      aria-label="Delete Rate Sheet"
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

        <Modal
          open={!!deleteTarget}
          onClose={() => setDeleteTarget(null)}
          title="Delete Rate Sheet"
          maxWidth="max-w-sm"
        >
          {deleteTarget && (
            <div className="space-y-4">
              <p className="text-sm text-slate-700 dark:text-slate-200">
                Delete <strong>{deleteTarget.name}</strong>?
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold dark:border-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteRateSheet(deleteTarget.id);
                    setDeleteTarget(null);
                  }}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
                >
                  Yes, Delete
                </button>
              </div>
            </div>
          )}
        </Modal>
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: CREATE / EDIT RATE SHEET (ONLY 2 FIELDS + DYNAMIC SCROLLABLE TABLE)
  // =========================================================================
  return (
    <form onSubmit={handleSaveSheet} className="space-y-5">
      {/* Sheet Name, Created Date, Export, Print & Save all in ONE line */}
      <Card className="no-print">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[220px] flex-1">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Sheet Name *
            </label>
            <input
              required
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              placeholder="e.g. Sanchi Standard Milk Rate Chart 2026"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div className="w-full sm:w-48">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Created Date *
            </label>
            <input
              required
              type="date"
              value={draft.createdDate}
              onChange={(e) => setDraft({ ...draft, createdDate: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <button
                type="button"
                onClick={() => setExportMenuOpen((o) => !o)}
                title="Export (Excel / PDF)"
                aria-label="Export (Excel / PDF)"
                className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-700 hover:border-green-600 hover:text-green-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Download className="h-4 w-4" />
              </button>
              {exportMenuOpen && (
                <div className="absolute right-0 z-30 mt-2 w-40 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                  <button
                    type="button"
                    onClick={() => {
                      const p = buildSheetExportPayload();
                      exportToExcel(p.filename, p.title, p.headers, p.rows);
                      setExportMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-emerald-800 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950/60"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    Export Excel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const p = buildSheetExportPayload();
                      exportToPdf(p.title, p.headers, p.rows);
                      setExportMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-950/50"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Export PDF
                  </button>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              title="Print Rate Sheet"
              aria-label="Print Rate Sheet"
              className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-700 hover:border-green-600 hover:text-green-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Printer className="h-4 w-4" />
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-green-800"
            >
              <Save className="h-4 w-4" />
              Save Rate Sheet
            </button>
          </div>
        </div>
      </Card>

      {/* Scrollable FAT x LR Rate Matrix Table (Add Row & Add Col inside table) */}
      <Card
        title={`${activeBranchName} — ${draft.name || 'Milk Rate Sheet'} (FAT × LR)`}
        action={
          <span className="text-xs font-medium text-slate-500">
            Created: {draft.createdDate}
          </span>
        }
      >
        <div className="max-h-[480px] overflow-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
          <table className="w-full min-w-[720px] border-collapse text-center text-xs">
            <thead className="sticky top-0 z-20 bg-green-700 text-white dark:bg-emerald-800 dark:text-white">
              <tr>
                <th className="sticky left-0 z-30 border-r border-green-600 bg-green-800 px-3 py-2.5 text-left font-bold whitespace-nowrap dark:border-emerald-700 dark:bg-emerald-900">
                  FAT % \ LR
                </th>
                {draft.lrColumns.map((lr) => (
                  <th key={lr} className="px-3 py-2.5 font-bold whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <span>LR {lr}</span>
                      {draft.lrColumns.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveLrCol(lr)}
                          title={`Remove LR ${lr} column`}
                          className="rounded bg-white/20 p-0.5 text-white hover:bg-rose-500"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </th>
                ))}
                {/* Add Column Button inside Table Header */}
                <th className="no-print border-l border-green-600 bg-green-800 px-2.5 py-2 whitespace-nowrap dark:border-emerald-700 dark:bg-emerald-900">
                  <div className="inline-flex items-center gap-1">
                    <input
                      type="number"
                      step="any"
                      value={newLrInput}
                      onChange={(e) => setNewLrInput(e.target.value)}
                      title="New LR Value"
                      className="w-12 rounded-md bg-white/95 px-1.5 py-1 text-center text-[11px] font-bold text-slate-900 outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddLrCol}
                      title="Add LR Column"
                      className="inline-flex items-center gap-0.5 rounded-md bg-white px-2 py-1 text-[11px] font-bold text-green-800 hover:bg-emerald-50"
                    >
                      <Plus className="h-3 w-3" />
                      Col
                    </button>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {draft.fatRows.map((fat) => (
                <tr key={fat} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                  <td className="sticky left-0 z-10 border-r border-slate-200 bg-white px-3 py-2 text-left font-bold text-green-800 whitespace-nowrap dark:border-slate-800 dark:bg-slate-900 dark:text-emerald-400">
                    <div className="inline-flex items-center gap-1.5">
                      <span>{fat.toFixed(1)}%</span>
                      {draft.fatRows.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveFatRow(fat)}
                          title={`Remove FAT ${fat.toFixed(1)}% row`}
                          className="rounded p-0.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </td>
                  {draft.lrColumns.map((lr) => {
                    const key = `${fat.toFixed(1)}-${lr}`;
                    const rate = draft.cellRates[key] ?? defaultFormulaRate(fat, lr);
                    const snf = draft.cellSnf?.[key] ?? computeSnf(fat, lr);
                    return (
                      <td key={lr} className="px-2 py-2 whitespace-nowrap">
                        <div className="flex flex-col items-center gap-1">
                          <input
                            type="number"
                            step="any"
                            min="0"
                            title="Rate (₹)"
                            value={cellTextMap[key] !== undefined ? cellTextMap[key] : String(rate)}
                            onChange={(e) => {
                              const raw = e.target.value;
                              setCellTextMap((prev) => ({ ...prev, [key]: raw }));
                              const parsed = parseFloat(raw);
                              if (!Number.isNaN(parsed) && parsed >= 0) {
                                setDraft((d) => ({
                                  ...d,
                                  cellRates: { ...d.cellRates, [key]: parsed },
                                }));
                              }
                            }}
                            onBlur={() => {
                              const raw = cellTextMap[key];
                              if (raw !== undefined) {
                                const parsed = Math.max(0, parseFloat(raw) || 0);
                                setDraft((d) => ({
                                  ...d,
                                  cellRates: { ...d.cellRates, [key]: parsed },
                                }));
                                setCellTextMap((prev) => {
                                  const next = { ...prev };
                                  delete next[key];
                                  return next;
                                });
                              }
                            }}
                            className="w-20 rounded-lg border border-slate-200 bg-white px-1.5 py-1 text-center font-mono text-xs font-bold text-slate-900 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                          />
                          <div className="inline-flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                            <span>SNF</span>
                            <input
                              type="number"
                              step="any"
                              min="0"
                              title="SNF %"
                              value={snfTextMap[key] !== undefined ? snfTextMap[key] : String(snf)}
                              onChange={(e) => {
                                const raw = e.target.value;
                                setSnfTextMap((prev) => ({ ...prev, [key]: raw }));
                                const parsed = parseFloat(raw);
                                if (!Number.isNaN(parsed) && parsed >= 0) {
                                  setDraft((d) => ({
                                    ...d,
                                    cellSnf: { ...(d.cellSnf || {}), [key]: parsed },
                                  }));
                                }
                              }}
                              onBlur={() => {
                                const raw = snfTextMap[key];
                                if (raw !== undefined) {
                                  const parsed = Math.max(0, parseFloat(raw) || 0);
                                  setDraft((d) => ({
                                    ...d,
                                    cellSnf: { ...(d.cellSnf || {}), [key]: parsed },
                                  }));
                                  setSnfTextMap((prev) => {
                                    const next = { ...prev };
                                    delete next[key];
                                    return next;
                                  });
                                }
                              }}
                              className="w-12 rounded border border-slate-200 bg-slate-50 px-1 py-0.5 text-center font-mono text-[10px] font-semibold text-slate-700 outline-none focus:border-green-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            />
                          </div>
                        </div>
                      </td>
                    );
                  })}
                  <td className="no-print bg-slate-50/40 dark:bg-slate-900/40" />
                </tr>
              ))}
              {/* Add Row (FAT %) directly inside bottom of Table */}
              <tr className="no-print bg-emerald-50/70 dark:bg-emerald-950/30">
                <td className="sticky left-0 z-10 border-r border-slate-200 bg-emerald-50 px-2.5 py-2 text-left whitespace-nowrap dark:border-slate-800 dark:bg-emerald-950/80">
                  <div className="inline-flex items-center gap-1">
                    <input
                      type="number"
                      step="any"
                      value={newFatInput}
                      onChange={(e) => setNewFatInput(e.target.value)}
                      title="New FAT % Value"
                      className="w-14 rounded-md border border-emerald-300 bg-white px-1.5 py-1 text-center text-[11px] font-bold text-slate-900 outline-none dark:border-emerald-700 dark:bg-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={handleAddFatRow}
                      title="Add FAT Row"
                      className="inline-flex items-center gap-0.5 rounded-md bg-green-700 px-2 py-1 text-[11px] font-bold text-white hover:bg-green-800"
                    >
                      <Plus className="h-3 w-3" />
                      Row
                    </button>
                  </div>
                </td>
                <td
                  colSpan={draft.lrColumns.length + 1}
                  className="px-3 py-2 text-left text-[11px] font-medium text-emerald-800 dark:text-emerald-300"
                >
                  Enter FAT % and click + Row to add a row, or enter LR in top-right header and click + Col
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>
    </form>
  );
};
