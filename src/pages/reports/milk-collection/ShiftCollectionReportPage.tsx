import React, { useMemo, useState } from 'react';
import { useDairy } from '../../../context/DairyContext';
import { ReportPageLayout, type ReportPageProps } from '../../../components/reports/ReportPageLayout';
import { formatDate, formatINR } from '../../../components/ui/Common';

export const ShiftCollectionReportPage: React.FC<ReportPageProps> = (props) => {
  const { collections } = useDairy();
  const [shiftFilter, setShiftFilter] = useState<'ALL' | 'Morning' | 'Evening'>('ALL');

  const filtered = useMemo(
    () =>
      collections.filter((c) => {
        if (props.fromDate && c.date < props.fromDate) return false;
        if (props.toDate && c.date > props.toDate) return false;
        if (shiftFilter !== 'ALL' && c.shift !== shiftFilter) return false;
        return true;
      }),
    [collections, props.fromDate, props.toDate, shiftFilter]
  );

  const morningL = useMemo(
    () => filtered.filter((c) => c.shift === 'Morning').reduce((s, c) => s + c.quantityL, 0),
    [filtered]
  );
  const eveningL = useMemo(
    () => filtered.filter((c) => c.shift === 'Evening').reduce((s, c) => s + c.quantityL, 0),
    [filtered]
  );
  const totalAmt = useMemo(() => filtered.reduce((s, c) => s + c.totalAmount, 0), [filtered]);

  return (
    <ReportPageLayout
      {...props}
      title="Morning / Evening Shift Report"
      headers={['Receipt', 'Date', 'Time', 'Shift', 'Farmer', 'Type', 'Qty (L)', 'FAT %', 'Rate/L', 'Total ₹']}
      rows={filtered.map((c) => [
        c.receiptNo,
        formatDate(c.date),
        c.time,
        c.shift,
        c.farmerName,
        c.milkType,
        c.quantityL,
        c.fat,
        c.ratePerL,
        c.totalAmount,
      ])}
      summaryItems={[
        { label: 'Morning', value: `${morningL.toFixed(1)} L`, variant: 'green' },
        { label: 'Evening', value: `${eveningL.toFixed(1)} L`, variant: 'blue' },
        { label: 'Shift Payout', value: formatINR(totalAmt), variant: 'amber' },
      ]}
      filterSlot={
        <select
          value={shiftFilter}
          onChange={(e) => setShiftFilter(e.target.value as 'ALL' | 'Morning' | 'Evening')}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="ALL">All Shifts</option>
          <option value="Morning">Morning Shift</option>
          <option value="Evening">Evening Shift</option>
        </select>
      }
    />
  );
};
