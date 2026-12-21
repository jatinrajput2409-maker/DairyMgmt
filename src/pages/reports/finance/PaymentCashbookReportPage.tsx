import React, { useMemo, useState } from 'react';
import { useDairy } from '../../../context/DairyContext';
import { ReportPageLayout, type ReportPageProps } from '../../../components/reports/ReportPageLayout';
import { formatDate, formatINR } from '../../../components/ui/Common';

export const PaymentCashbookReportPage: React.FC<ReportPageProps> = (props) => {
  const { payments } = useDairy();
  const [directionFilter, setDirectionFilter] = useState<'ALL' | 'Inflow' | 'Outflow'>('ALL');

  const filtered = useMemo(
    () =>
      payments.filter((p) => {
        if (props.fromDate && p.date < props.fromDate) return false;
        if (props.toDate && p.date > props.toDate) return false;
        if (directionFilter !== 'ALL' && p.direction !== directionFilter) return false;
        return true;
      }),
    [payments, props.fromDate, props.toDate, directionFilter]
  );

  const inflow = useMemo(
    () => filtered.filter((p) => p.direction === 'Inflow').reduce((s, p) => s + p.amount, 0),
    [filtered]
  );
  const outflow = useMemo(
    () => filtered.filter((p) => p.direction === 'Outflow').reduce((s, p) => s + p.amount, 0),
    [filtered]
  );

  return (
    <ReportPageLayout
      {...props}
      title="Payment & Cashbook Report"
      headers={['Voucher', 'Date', 'Party Type', 'Party', 'Direction', 'Mode', 'Type', 'Amount ₹']}
      rows={filtered.map((p) => [
        p.voucherNo,
        formatDate(p.date),
        p.partyType,
        p.partyName,
        p.direction,
        p.mode,
        p.paymentType,
        p.amount,
      ])}
      summaryItems={[
        { label: 'Inflow', value: formatINR(inflow), variant: 'green' },
        { label: 'Outflow', value: formatINR(outflow), variant: 'red' },
        { label: 'Net Cashflow', value: formatINR(inflow - outflow), variant: 'blue' },
      ]}
      filterSlot={
        <select
          value={directionFilter}
          onChange={(e) => setDirectionFilter(e.target.value as 'ALL' | 'Inflow' | 'Outflow')}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="ALL">All Directions</option>
          <option value="Inflow">Inflow Only</option>
          <option value="Outflow">Outflow Only</option>
        </select>
      }
    />
  );
};
