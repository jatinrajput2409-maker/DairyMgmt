import React, { useMemo, useState } from 'react';
import { useDairy } from '../../../context/DairyContext';
import { ReportPageLayout, type ReportPageProps } from '../../../components/reports/ReportPageLayout';
import { formatDate, formatINR } from '../../../components/ui/Common';

export const MilkPosSalesReportPage: React.FC<ReportPageProps> = (props) => {
  const { posInvoices } = useDairy();
  const [modeFilter, setModeFilter] = useState('ALL');

  const filtered = useMemo(
    () =>
      posInvoices.filter((inv) => {
        const d = inv.dateTime.slice(0, 10);
        if (props.fromDate && d < props.fromDate) return false;
        if (props.toDate && d > props.toDate) return false;
        if (modeFilter !== 'ALL' && inv.paymentMode !== modeFilter) return false;
        return true;
      }),
    [posInvoices, props.fromDate, props.toDate, modeFilter]
  );

  const grandTotal = useMemo(() => filtered.reduce((s, i) => s + i.grandTotal, 0), [filtered]);
  const gstTotal = useMemo(() => filtered.reduce((s, i) => s + i.gstAmount, 0), [filtered]);
  const dueTotal = useMemo(() => filtered.reduce((s, i) => s + i.dueAmount, 0), [filtered]);

  return (
    <ReportPageLayout
      {...props}
      title="Milk & POS Sales Report"
      headers={['Invoice No', 'Date/Time', 'Customer', 'Subtotal ₹', 'Discount ₹', 'GST ₹', 'Grand Total ₹', 'Mode', 'Status']}
      rows={filtered.map((i) => [
        i.invoiceNo,
        formatDate(i.dateTime),
        i.customerName,
        i.subtotal,
        i.discount,
        i.gstAmount,
        i.grandTotal,
        i.paymentMode,
        i.status,
      ])}
      summaryItems={[
        { label: 'Total Sales', value: formatINR(grandTotal), variant: 'green' },
        { label: 'Total GST', value: formatINR(gstTotal), variant: 'blue' },
        { label: 'Pending Dues', value: formatINR(dueTotal), variant: 'amber' },
      ]}
      filterSlot={
        <select
          value={modeFilter}
          onChange={(e) => setModeFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="ALL">All Payment Modes</option>
          <option value="Cash">Cash</option>
          <option value="UPI">UPI</option>
          <option value="Online">Online</option>
          <option value="Credit">Credit</option>
          <option value="Partial">Partial</option>
        </select>
      }
    />
  );
};
