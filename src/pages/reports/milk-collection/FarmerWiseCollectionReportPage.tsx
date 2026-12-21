import React, { useMemo, useState } from 'react';
import { useDairy } from '../../../context/DairyContext';
import { ReportPageLayout, type ReportPageProps } from '../../../components/reports/ReportPageLayout';
import { formatINR } from '../../../components/ui/Common';

export const FarmerWiseCollectionReportPage: React.FC<ReportPageProps> = (props) => {
  const { farmers } = useDairy();
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const filtered = useMemo(
    () => farmers.filter((f) => categoryFilter === 'ALL' || f.category === categoryFilter),
    [farmers, categoryFilter]
  );

  const totalSupplied = useMemo(() => filtered.reduce((s, f) => s + f.totalSuppliedL, 0), [filtered]);
  const totalPending = useMemo(() => filtered.reduce((s, f) => s + f.pendingBalance, 0), [filtered]);

  return (
    <ReportPageLayout
      {...props}
      title="Farmer-wise Collection Report"
      showDateRange={false}
      headers={['Farmer Code', 'Name', 'Village', 'Category', 'Total Supplied (L)', 'Pending Payout (₹)', 'Status']}
      rows={filtered.map((f) => [
        f.code,
        f.name,
        f.village,
        f.category,
        f.totalSuppliedL,
        f.pendingBalance,
        f.active ? 'Active' : 'Inactive',
      ])}
      summaryItems={[
        { label: 'Farmers', value: filtered.length, variant: 'slate' },
        { label: 'Total Supplied', value: `${totalSupplied.toFixed(1)} L`, variant: 'green' },
        { label: 'Pending Payout', value: formatINR(totalPending), variant: 'amber' },
      ]}
      filterSlot={
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="ALL">All Categories</option>
          <option value="Commercial">Commercial</option>
          <option value="Co-op Member">Co-op Member</option>
          <option value="Medium">Medium</option>
          <option value="Small">Small</option>
        </select>
      }
    />
  );
};
