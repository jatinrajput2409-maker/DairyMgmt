import React, { useMemo, useState } from 'react';
import { useDairy } from '../../../context/DairyContext';
import { ReportPageLayout, type ReportPageProps } from '../../../components/reports/ReportPageLayout';
import { formatDate, formatINR } from '../../../components/ui/Common';

export const ExpensesBreakdownReportPage: React.FC<ReportPageProps> = (props) => {
  const { expenses } = useDairy();
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const categories = useMemo(
    () => Array.from(new Set(expenses.map((e) => e.category))),
    [expenses]
  );

  const filtered = useMemo(
    () =>
      expenses.filter((e) => {
        if (props.fromDate && e.date < props.fromDate) return false;
        if (props.toDate && e.date > props.toDate) return false;
        if (categoryFilter !== 'ALL' && e.category !== categoryFilter) return false;
        return true;
      }),
    [expenses, props.fromDate, props.toDate, categoryFilter]
  );

  const totalExpenses = useMemo(() => filtered.reduce((s, e) => s + e.amount, 0), [filtered]);

  return (
    <ReportPageLayout
      {...props}
      title="Expenses Breakdown Report"
      headers={['Receipt', 'Date', 'Category', 'Description', 'Mode', 'Amount ₹']}
      rows={filtered.map((e) => [
        e.receiptNo,
        formatDate(e.date),
        e.category,
        e.title,
        e.mode,
        e.amount,
      ])}
      summaryItems={[
        { label: 'Entries', value: filtered.length, variant: 'slate' },
        { label: 'Total Expense', value: formatINR(totalExpenses), variant: 'red' },
      ]}
      filterSlot={
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="ALL">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      }
    />
  );
};
