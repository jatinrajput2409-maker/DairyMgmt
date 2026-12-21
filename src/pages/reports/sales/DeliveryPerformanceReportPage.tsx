import React, { useMemo, useState } from 'react';
import { useDairy } from '../../../context/DairyContext';
import { ReportPageLayout, type ReportPageProps } from '../../../components/reports/ReportPageLayout';
import { formatDate, formatINR } from '../../../components/ui/Common';

export const DeliveryPerformanceReportPage: React.FC<ReportPageProps> = (props) => {
  const { deliveries } = useDairy();
  const [statusFilter, setStatusFilter] = useState('ALL');

  const filtered = useMemo(
    () =>
      deliveries.filter((d) => {
        if (props.fromDate && d.date < props.fromDate) return false;
        if (props.toDate && d.date > props.toDate) return false;
        if (statusFilter !== 'ALL' && d.status !== statusFilter) return false;
        return true;
      }),
    [deliveries, props.fromDate, props.toDate, statusFilter]
  );

  const scheduledL = useMemo(() => filtered.reduce((s, d) => s + d.scheduledQtyL, 0), [filtered]);
  const deliveredL = useMemo(() => filtered.reduce((s, d) => s + d.deliveredQtyL, 0), [filtered]);
  const totalAmount = useMemo(() => filtered.reduce((s, d) => s + d.amount, 0), [filtered]);

  return (
    <ReportPageLayout
      {...props}
      title="Delivery Performance Report"
      headers={['Date', 'Shift', 'Route', 'Executive', 'Customer', 'Scheduled L', 'Delivered L', 'Amount ₹', 'Status']}
      rows={filtered.map((d) => [
        formatDate(d.date),
        d.shift,
        d.route,
        d.deliveryPerson,
        d.customerName,
        d.scheduledQtyL,
        d.deliveredQtyL,
        d.amount,
        d.status,
      ])}
      summaryItems={[
        { label: 'Scheduled', value: `${scheduledL.toFixed(1)} L`, variant: 'slate' },
        { label: 'Delivered', value: `${deliveredL.toFixed(1)} L`, variant: 'green' },
        { label: 'Route Revenue', value: formatINR(totalAmount), variant: 'blue' },
      ]}
      filterSlot={
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="ALL">All Delivery Status</option>
          <option value="Delivered">Delivered</option>
          <option value="Partial">Partial</option>
          <option value="Pending">Pending</option>
          <option value="Paused">Paused</option>
          <option value="Holiday">Holiday</option>
        </select>
      }
    />
  );
};
