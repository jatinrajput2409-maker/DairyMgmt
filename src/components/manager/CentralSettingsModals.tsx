import React from 'react';
import { AlertTriangle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { Modal } from '../ui/Common';

export interface SafeEditConfirmState {
  title: string;
  subtitle?: string;
  changes: Array<{ label: string; previous: string; next: string }>;
  affectedSections: string[];
  confirmLabel?: string;
  isRestoreWarning?: boolean;
  onConfirm: () => void;
}

export const SafeEditConfirmationModal: React.FC<{
  pending: SafeEditConfirmState | null;
  onClose: () => void;
}> = ({ pending, onClose }) => {
  if (!pending) return null;

  return (
    <Modal
      open={!!pending}
      onClose={onClose}
      title={pending.title}
      subtitle={pending.subtitle}
      maxWidth="max-w-lg"
    >
      <div className="space-y-4">
        {/* Before / After Diff Preview */}
        {pending.changes.length > 0 && (
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Current vs New Values
            </p>
            <div className="space-y-1.5 text-xs">
              {pending.changes.map((c) => (
                <div
                  key={c.label}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 dark:bg-slate-900"
                >
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {c.label}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400 line-through">{c.previous}</span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                      → {c.next}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Affected Sections */}
        {pending.affectedSections.length > 0 && (
          <div className="rounded-xl border border-sky-200/80 bg-sky-50/60 p-3 text-xs dark:border-sky-900 dark:bg-sky-950/30">
            <p className="font-bold text-sky-900 dark:text-sky-300">
              Sections Synchronized Automatically:
            </p>
            <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-sky-800 dark:text-sky-200">
              {pending.affectedSections.map((sec) => (
                <li key={sec}>{sec}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Historical Protection Notice */}
        <div
          className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs ${
            pending.isRestoreWarning
              ? 'border-rose-200 bg-rose-50/80 text-rose-900 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200'
              : 'border-emerald-200 bg-emerald-50/80 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200'
          }`}
        >
          {pending.isRestoreWarning ? (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          ) : (
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          )}
          <span>
            {pending.isRestoreWarning
              ? 'Restoring will replace current live data with the selected backup snapshot. A Pre-Restore Safety Backup will be created automatically before restoring.'
              : 'Historical Transaction Protection: Previously saved invoices, farmer purchases, milk collections, khata ledger entries, and payment vouchers remain 100% unchanged.'}
          </span>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              pending.onConfirm();
              onClose();
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white ${
              pending.isRestoreWarning
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-green-700 hover:bg-green-800'
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
            {pending.confirmLabel || 'Confirm & Save'}
          </button>
        </div>
      </div>
    </Modal>
  );
};
