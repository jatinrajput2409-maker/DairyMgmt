import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Badge, Card, DateInput, ExportMenuButton, exportToExcel, exportToPdf } from '../ui/Common';

export interface ReportSummaryItem {
  label: string;
  value: string | number;
  variant?: 'green' | 'amber' | 'red' | 'blue' | 'slate';
}

export interface ReportPageProps {
  fromDate: string;
  toDate: string;
  onFromDateChange: (val: string) => void;
  onToDateChange: (val: string) => void;
  reportOptions?: readonly string[];
  selectedReport?: string;
  onSelectReport?: (rep: string) => void;
}

interface ReportPageLayoutProps {
  title: string;
  exportFilename?: string;
  headers: string[];
  rows: (string | number)[][];
  fromDate: string;
  toDate: string;
  onFromDateChange: (val: string) => void;
  onToDateChange: (val: string) => void;
  showDateRange?: boolean;
  summaryItems?: ReportSummaryItem[];
  filterSlot?: React.ReactNode;
  reportOptions?: readonly string[];
  selectedReport?: string;
  onSelectReport?: (rep: string) => void;
  searchPlaceholder?: string;
  emptyText?: string;
}

export const ReportPageLayout: React.FC<ReportPageLayoutProps> = ({
  title,
  exportFilename,
  headers,
  rows,
  fromDate,
  toDate,
  onFromDateChange,
  onToDateChange,
  showDateRange = true,
  summaryItems = [],
  filterSlot,
  reportOptions,
  selectedReport,
  onSelectReport,
  searchPlaceholder = 'Search in report rows...',
  emptyText = 'No matching records found for selected filters.',
}) => {
  const [query, setQuery] = useState('');

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) => row.some((cell) => String(cell ?? '').toLowerCase().includes(q)));
  }, [rows, query]);

  const fileSlug = exportFilename || title.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  return (
    <div className="space-y-4">
      {summaryItems.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {summaryItems.map((item) => (
            <Badge key={item.label} variant={item.variant || 'slate'}>
              <span className="font-normal opacity-80">{item.label}:</span>
              <span className="font-bold">{item.value}</span>
            </Badge>
          ))}
        </div>
      )}

      <Card
        title={title}
        subtitle={
          showDateRange
            ? `Date range: ${fromDate} to ${toDate} • ${filteredRows.length} records`
            : `${filteredRows.length} records`
        }
        action={
          <div className="no-print flex flex-wrap items-center gap-2 text-xs">
            <ExportMenuButton
              onExportExcel={() => exportToExcel(fileSlug, title, headers, filteredRows)}
              onExportPdf={() => exportToPdf(title, headers, filteredRows)}
            />
          </div>
        }
      >
        <div className="space-y-3">
          <div className="no-print flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <div className="relative w-full sm:min-w-[200px] sm:flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 outline-none focus:border-green-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {filterSlot}
              {reportOptions && reportOptions.length > 1 && onSelectReport && (
                <select
                  value={selectedReport || title}
                  onChange={(e) => onSelectReport(e.target.value)}
                  aria-label="Select Report"
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {reportOptions.map((rep) => (
                    <option key={rep} value={rep}>
                      {rep}
                    </option>
                  ))}
                </select>
              )}
              {showDateRange && (
                <div className="flex items-center gap-1.5">
                  <DateInput value={fromDate} onChange={onFromDateChange} />
                  <span>to</span>
                  <DateInput value={toDate} onChange={onToDateChange} />
                </div>
              )}
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-green-700 capitalize text-white dark:bg-emerald-800 dark:text-white">
                <tr>
                  {headers.map((h) => (
                    <th key={h} className="whitespace-nowrap px-3.5 py-2.5 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={headers.length}
                      className="px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400"
                    >
                      {emptyText}
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      {row.map((cell, ci) => (
                        <td
                          key={ci}
                          className="whitespace-nowrap px-3.5 py-2.5 text-slate-700 dark:text-slate-200"
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </Card>
    </div>
  );
};
