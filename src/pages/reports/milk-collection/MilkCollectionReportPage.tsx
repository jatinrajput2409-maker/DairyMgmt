import React, { useMemo, useState } from 'react';
import { useDairy } from '../../../context/DairyContext';
import { ReportPageLayout, type ReportPageProps } from '../../../components/reports/ReportPageLayout';
import { formatDate, formatINR } from '../../../components/ui/Common';

export const MilkCollectionReportPage: React.FC<ReportPageProps> = (props) => {
  const { collections } = useDairy();
  const [milkTypeFilter, setMilkTypeFilter] = useState<'ALL' | 'Cow' | 'Buffalo'>('ALL');

  const filtered = useMemo(
    () =>
      collections.filter((c) => {
        if (props.fromDate && c.date < props.fromDate) return false;
        if (props.toDate && c.date > props.toDate) return false;
        if (milkTypeFilter !== 'ALL' && c.milkType !== milkTypeFilter) return false;
        return true;
      }),
    [collections, props.fromDate, props.toDate, milkTypeFilter]
  );

  const totalLitres = useMemo(() => filtered.reduce((s, c) => s + c.quantityL, 0), [filtered]);
  const totalAmount = useMemo(() => filtered.reduce((s, c) => s + c.totalAmount, 0), [filtered]);
  const avgFat = useMemo(
    () => (filtered.length ? filtered.reduce((s, c) => s + c.fat, 0) / filtered.length : 0),
    [filtered]
  );

  return (
    <ReportPageLayout
      {...props}
      title="Milk Collection Report"
      headers={['Receipt', 'Date', 'Shift', 'Farmer', 'Type', 'Qty (L)', 'FAT %', 'SNF %', 'Rate/L', 'Total ₹']}
      rows={filtered.map((c) => [
        c.receiptNo,
        formatDate(c.date),
        c.shift,
        c.farmerName,
        c.milkType,
        c.quantityL,
        c.fat,
        c.snf,
        c.ratePerL,
        c.totalAmount,
      ])}
      summaryItems={[
        { label: 'Total Milk', value: `${totalLitres.toFixed(1)} L`, variant: 'green' },
        { label: 'Total Payout', value: formatINR(totalAmount), variant: 'blue' },
        { label: 'Avg FAT', value: `${avgFat.toFixed(2)}%`, variant: 'amber' },
      ]}
      filterSlot={
        <select
          value={milkTypeFilter}
          onChange={(e) => setMilkTypeFilter(e.target.value as 'ALL' | 'Cow' | 'Buffalo')}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="ALL">All Milk Types</option>
          <option value="Cow">Cow Milk</option>
          <option value="Buffalo">Buffalo Milk</option>
        </select>
      }
    />
  );
};
