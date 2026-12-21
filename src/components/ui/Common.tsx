import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  FileText,
  Info,
  Printer,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import { useDairy, type ToastMessage } from '../../context/DairyContext';

export const formatINR = (val: number) =>
  `₹${Number(val || 0).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

export const formatDate = (value?: string | Date | null): string => {
  if (!value) return '-';
  if (value instanceof Date) {
    const d = String(value.getDate()).padStart(2, '0');
    const m = String(value.getMonth() + 1).padStart(2, '0');
    const y = value.getFullYear();
    return `${d}/${m}/${y}`;
  }
  const str = String(value).trim();
  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  }
  return str;
};

export const DateInput: React.FC<{
  value: string;
  onChange: (val: string) => void;
  className?: string;
}> = ({ value, onChange, className = '' }) => (
  <div
    className={`relative inline-flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 ${className}`}
  >
    <span>{formatDate(value)}</span>
    <span className="text-slate-400">📅</span>
    <input
      type="date"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
    />
  </div>
);

const escapeHtml = (val: string | number) => {
  const raw = String(val ?? '');
  const formatted = /^\d{4}-\d{2}-\d{2}/.test(raw) ? formatDate(raw) : raw;
  return formatted
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
};

export const exportToExcel = (
  filename: string,
  title: string,
  headers: string[],
  rows: (string | number)[][]
) => {
  const xlsName = filename.replace(/\.(csv|xlsx?)$/i, '') + '.xls';
  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
      <head><meta charset="utf-8" /></head>
      <body>
        <table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:12px;">
          <tr>
            <th colspan="${headers.length}" style="background:#14532d;color:#ffffff;font-size:14px;text-align:left;padding:8px;">
              ${escapeHtml(title)}
            </th>
          </tr>
          <tr>
            ${headers
              .map(
                (h) =>
                  `<th style="background:#15803d;color:#ffffff;font-weight:bold;text-align:left;padding:6px;">${escapeHtml(h)}</th>`
              )
              .join('')}
          </tr>
          ${rows
            .map(
              (r) =>
                `<tr>${r
                  .map((c) => `<td style="padding:5px;border:1px solid #cbd5e1;">${escapeHtml(c)}</td>`)
                  .join('')}</tr>`
            )
            .join('')}
        </table>
      </body>
    </html>
  `;
  const blob = new Blob(['\ufeff' + html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = xlsName;
  a.click();
  URL.revokeObjectURL(url);
};

export const exportToPdf = (
  title: string,
  headers: string[],
  rows: (string | number)[][]
) => {
  const win = window.open('', '_blank', 'width=980,height=720');
  if (!win) {
    window.print();
    return;
  }
  const nowStr = new Date().toLocaleString('en-IN');
  win.document.write(`
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>${escapeHtml(title)}</title>
        <style>
          body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; padding: 24px; color: #0f172a; }
          .head { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #15803d; padding-bottom: 10px; margin-bottom: 16px; }
          h1 { margin: 0; font-size: 18px; color: #14532d; }
          .meta { font-size: 11px; color: #64748b; }
          table { width: 100%; border-collapse: collapse; font-size: 11.5px; }
          th { background: #15803d; color: #ffffff; text-align: left; padding: 8px 10px; font-weight: 600; text-transform: capitalize; font-size: 10.5px; }
          td { padding: 7px 10px; border-bottom: 1px solid #e2e8f0; }
          tr:nth-child(even) td { background: #f8fafc; }
          @media print { body { padding: 8px; } }
        </style>
      </head>
      <body>
        <div class="head">
          <div>
            <h1>${escapeHtml(title)}</h1>
            <div class="meta">Smart Dairy ERP • Exported on ${escapeHtml(nowStr)}</div>
          </div>
          <div class="meta">Total Records: ${rows.length}</div>
        </div>
        <table>
          <thead>
            <tr>${headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr>
          </thead>
          <tbody>
            ${rows
              .map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`)
              .join('')}
          </tbody>
        </table>
      </body>
    </html>
  `);
  win.document.close();
  win.focus();
  setTimeout(() => {
    win.print();
  }, 250);
};

export const downloadCSV = (filename: string, headers: string[], rows: (string | number)[][]) => {
  exportToExcel(filename, filename.replace(/\.[^.]+$/, ''), headers, rows);
};

export const ExportMenuButton: React.FC<{
  onExportExcel: () => void;
  onExportPdf: () => void;
  label?: string;
  className?: string;
}> = ({ onExportExcel, onExportPdf, label = 'Export', className = '' }) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-950"
      >
        <Download className="h-3.5 w-3.5" />
        <span>{label}</span>
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-40 mt-1.5 w-44 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onExportExcel();
              setOpen(false);
            }}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-emerald-800 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950/60"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" />
            <span>Download Excel</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onExportPdf();
              setOpen(false);
            }}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-950/50"
          >
            <FileText className="h-3.5 w-3.5 shrink-0" />
            <span>Download PDF</span>
          </button>
        </div>
      )}
    </div>
  );
};

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
}> = ({ children, className = '', title, subtitle, action }) => (
  <div
    className={`rounded-2xl border border-slate-200/80 bg-white shadow-xs transition-colors dark:border-slate-800 dark:bg-slate-900 ${className}`}
  >
    {(title || action) && (
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 sm:px-5 sm:py-3.5 dark:border-slate-800">
        <div>
          {title && <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>}
          {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
        </div>
        {action && <div>{action}</div>}
      </div>
    )}
    <div className="p-4 sm:p-5">{children}</div>
  </div>
);

export const Badge: React.FC<{
  children: React.ReactNode;
  variant?: 'green' | 'amber' | 'red' | 'blue' | 'slate';
}> = ({ children, variant = 'slate' }) => {
  const styles = {
    green: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    amber: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    red: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
    blue: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
    slate: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles[variant]}`}>
      {children}
    </span>
  );
};

export const StatCard: React.FC<{
  label: string;
  value: string | number;
  subtext?: string;
  icon: React.ReactNode;
  trend?: string;
  trendPositive?: boolean;
  accent?: 'green' | 'emerald' | 'amber' | 'rose' | 'sky';
  onClick?: () => void;
}> = ({ label, value, subtext, icon, trend, trendPositive = true, accent = 'green', onClick }) => {
  const iconBg = {
    green: 'bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-400',
    emerald: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400',
    amber: 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-400',
    rose: 'bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-400',
    sky: 'bg-sky-50 text-sky-700 dark:bg-sky-950 dark:text-sky-400',
  };

  return (
    <div
      onClick={onClick}
      className={`group rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs transition-all hover:border-green-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-green-700 ${
        onClick ? 'cursor-pointer' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-1.5 text-xl font-bold tracking-tight text-slate-900 dark:text-white">{value}</p>
          {(subtext || trend) && (
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
              {trend && (
                <span
                  className={`font-semibold ${
                    trendPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {trend}
                </span>
              )}
              {subtext && <span className="truncate text-slate-500 dark:text-slate-400">{subtext}</span>}
            </div>
          )}
        </div>
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconBg[accent]}`}>
          {icon}
        </div>
      </div>
    </div>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, maxWidth = 'max-w-xl', children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs">
      <div
        className={`max-h-[90vh] w-full ${maxWidth} overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900`}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h3>
            {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="max-h-[calc(90vh-72px)] overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
};

export interface ColumnDef<T> {
  key: string;
  label: string;
  render: (row: T) => React.ReactNode;
  align?: 'left' | 'right' | 'center';
}

export function DataTable<T>({
  data,
  columns,
  searchKeys,
  searchPlaceholder = 'Search records...',
  filterSlot,
  rightSlot,
  pageSize = 7,
  onExportCsv,
  exportConfig,
  emptyText = 'No matching records found.',
}: {
  data: T[];
  columns: ColumnDef<T>[];
  searchKeys: (row: T) => string;
  searchPlaceholder?: string;
  filterSlot?: React.ReactNode;
  rightSlot?: React.ReactNode;
  pageSize?: number;
  onExportCsv?: (filtered: T[]) => void;
  exportConfig?: {
    filename: string;
    title: string;
    headers: string[];
    getRows: (filtered: T[]) => (string | number)[][];
  };
  emptyText?: string;
}) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return data;
    return data.filter((r) => searchKeys(r).toLowerCase().includes(q));
  }, [data, query, searchKeys]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
        <div className="relative w-full sm:min-w-[220px] sm:flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={searchPlaceholder}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-green-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {filterSlot}
          {exportConfig ? (
            <ExportMenuButton
              onExportExcel={() =>
                exportToExcel(
                  exportConfig.filename,
                  exportConfig.title,
                  exportConfig.headers,
                  exportConfig.getRows(filtered)
                )
              }
              onExportPdf={() =>
                exportToPdf(
                  exportConfig.title,
                  exportConfig.headers,
                  exportConfig.getRows(filtered)
                )
              }
            />
          ) : (
            onExportCsv && (
              <button
                type="button"
                onClick={() => onExportCsv(filtered)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Download className="h-3.5 w-3.5" />
                Export
              </button>
            )
          )}
          {rightSlot}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="bg-green-700 text-xs font-semibold capitalize tracking-wider text-white dark:bg-emerald-800 dark:text-white">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`whitespace-nowrap px-3 py-2.5 sm:px-4 sm:py-3 ${
                    col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                  }`}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
            {paginated.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  {emptyText}
                </td>
              </tr>
            ) : (
              paginated.map((row, idx) => (
                <tr key={idx} className="transition-colors hover:bg-green-50/40 dark:hover:bg-slate-800/50">
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-3 py-2.5 text-slate-700 sm:px-4 sm:py-3 dark:text-slate-200 ${
                        col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                      }`}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>
          Showing {filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
          {Math.min(safePage * pageSize, filtered.length)} of {filtered.length} records
        </span>
        <div className="flex items-center gap-1.5">
          <button
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <span className="px-2 font-medium text-slate-700 dark:text-slate-200">
            Page {safePage} / {totalPages}
          </span>
          <button
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useDairy();

  const iconFor = (type: ToastMessage['type']) => {
    if (type === 'success') return <CheckCircle2 className="h-5 w-5 text-emerald-600" />;
    if (type === 'error') return <XCircle className="h-5 w-5 text-rose-600" />;
    if (type === 'warning') return <AlertTriangle className="h-5 w-5 text-amber-600" />;
    return <Info className="h-5 w-5 text-sky-600" />;
  };

  return (
    <div className="no-print fixed bottom-4 right-4 z-[60] flex max-w-sm flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xl dark:border-slate-700 dark:bg-slate-900"
        >
          <div className="mt-0.5 shrink-0">{iconFor(t.type)}</div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">{t.title}</p>
            {t.description && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t.description}</p>}
          </div>
          <button onClick={() => dismissToast(t.id)} className="text-slate-400 hover:text-slate-600">
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
};

export const PrintPreviewHeader: React.FC<{
  title: string;
  onPrint?: () => void;
}> = ({ title, onPrint }) => (
  <div className="no-print mb-4 flex items-center justify-between rounded-xl bg-slate-100 px-4 py-2.5 dark:bg-slate-800">
    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">{title}</span>
    <button
      onClick={onPrint || (() => window.print())}
      className="inline-flex items-center gap-1.5 rounded-lg bg-green-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-800"
    >
      <Printer className="h-3.5 w-3.5" />
      Print / Save PDF
    </button>
  </div>
);
