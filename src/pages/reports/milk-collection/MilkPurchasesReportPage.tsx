import React, { useMemo, useState } from 'react';
import { useDairy } from '../../../context/DairyContext';
import { ReportPageLayout, type ReportPageProps } from '../../../components/reports/ReportPageLayout';
import { formatDate, formatINR } from '../../../components/ui/Common';

export const MilkPurchasesReportPage: React.FC<ReportPageProps> = (props) => {
  const { purchases } = useDairy();
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Paid' | 'Partial' | 'Pending'>('ALL');

  const filtered = useMemo(
    () =>
      purchases.filter((p) => {
        if (props.fromDate && p.date < props.fromDate) return false;
        if (props.toDate && p.date > props.toDate) return false;
        if (statusFilter !== 'ALL' && p.paymentStatus !== statusFilter) return false;
        return true;
      }),
    [purchases, props.fromDate, props.toDate, statusFilter]
  );

  const totalQty = useMemo(() => filtered.reduce((s, p) => s + p.quantityL, 0), [filtered]);
  const totalAmount = useMemo(() => filtered.reduce((s, p) => s + p.totalAmount, 0), [filtered]);
  const totalPaid = useMemo(() => filtered.reduce((s, p) => s + p.paidAmount, 0), [filtered]);

  return (
    <ReportPageLayout
      {...props}
      title="Milk Purchases Report"
      headers={['Invoice', 'Date', 'Supplier', 'Supplier Type', 'Milk Type', 'Qty (L)', 'Total ₹', 'Paid ₹', 'Status']}
      rows={filtered.map((p) => [
        p.invoiceNo,
        formatDate(p.date),
        p.supplierName,
        p.supplierType,
        p.milkType,
        p.quantityL,
        p.totalAmount,
        p.paidAmount,
        p.paymentStatus,
      ])}
      summaryItems={[
        { label: 'Total Purchased', value: `${totalQty.toFixed(1)} L`, variant: 'green' },
        { label: 'Total Bill', value: formatINR(totalAmount), variant: 'blue' },
        { label: 'Balance Due', value: formatINR(Math.max(0, totalAmount - totalPaid)), variant: 'amber' },
      ]}
      filterSlot={
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'Paid' | 'Partial' | 'Pending')}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="ALL">All Status</option>
          <option value="Paid">Paid</option>
          <option value="Partial">Partial</option>
          <option value="Pending">Pending</option>
        </select>
      }
    />
  );
};
