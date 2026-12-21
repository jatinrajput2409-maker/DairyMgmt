import React, { useMemo, useState } from 'react';
import { useDairy } from '../../../context/DairyContext';
import { ReportPageLayout, type ReportPageProps } from '../../../components/reports/ReportPageLayout';
import { formatINR } from '../../../components/ui/Common';

export const CustomerSalesDuesReportPage: React.FC<ReportPageProps> = (props) => {
  const { customers } = useDairy();
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const filtered = useMemo(
    () => customers.filter((c) => categoryFilter === 'ALL' || c.category === categoryFilter),
    [customers, categoryFilter]
  );

  const dailyCommitment = useMemo(() => filtered.reduce((s, c) => s + c.dailyQtyL, 0), [filtered]);
  const totalDues = useMemo(() => filtered.reduce((s, c) => s + c.pendingDues, 0), [filtered]);

  return (
    <ReportPageLayout
      {...props}
      title="Customer-wise Sales & Dues"
      showDateRange={false}
      headers={['Code', 'Customer', 'Mobile', 'Route', 'Category', 'Daily Qty (L)', 'Pending Dues (₹)', 'Subscription']}
      rows={filtered.map((c) => [
        c.code,
        c.name,
        c.mobile,
        c.route,
        c.category,
        c.dailyQtyL,
        c.pendingDues,
        c.subscriptionActive ? 'Active' : 'Paused',
      ])}
      summaryItems={[
        { label: 'Customers', value: filtered.length, variant: 'slate' },
        { label: 'Daily Qty', value: `${dailyCommitment.toFixed(1)} L`, variant: 'green' },
        { label: 'Pending Dues', value: formatINR(totalDues), variant: 'amber' },
      ]}
      filterSlot={
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="ALL">All Categories</option>
          <option value="Household">Household</option>
          <option value="Hotel / Cafe">Hotel / Cafe</option>
          <option value="Sweet Shop">Sweet Shop</option>
          <option value="Wholesale">Wholesale</option>
        </select>
      }
    />
  );
};
