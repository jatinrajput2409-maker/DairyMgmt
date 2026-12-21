import React, { useMemo, useState } from 'react';
import { useDairy } from '../../../context/DairyContext';
import { ReportPageLayout, type ReportPageProps } from '../../../components/reports/ReportPageLayout';
import { formatDate, formatINR } from '../../../components/ui/Common';

export const GstTaxSummaryReportPage: React.FC<ReportPageProps> = (props) => {
  const { posInvoices } = useDairy();
  const [taxFilter, setTaxFilter] = useState<'ALL' | 'TAXABLE' | 'EXEMPT'>('ALL');

  const filtered = useMemo(
    () =>
      posInvoices.filter((i) => {
        const d = i.dateTime.slice(0, 10);
        if (props.fromDate && d < props.fromDate) return false;
        if (props.toDate && d > props.toDate) return false;
        if (taxFilter === 'TAXABLE' && i.gstAmount <= 0) return false;
        if (taxFilter === 'EXEMPT' && i.gstAmount > 0) return false;
        return true;
      }),
    [posInvoices, props.fromDate, props.toDate, taxFilter]
  );

  const taxableTotal = useMemo(() => filtered.reduce((s, i) => s + i.subtotal, 0), [filtered]);
  const gstTotal = useMemo(() => filtered.reduce((s, i) => s + i.gstAmount, 0), [filtered]);
  const grandTotal = useMemo(() => filtered.reduce((s, i) => s + i.grandTotal, 0), [filtered]);

  return (
    <ReportPageLayout
      {...props}
      title="GST Tax Summary Report"
      headers={['Invoice No', 'Date/Time', 'Customer', 'Taxable Subtotal ₹', 'Discount ₹', 'GST Tax ₹', 'Grand Total ₹', 'Mode']}
      rows={filtered.map((i) => [
        i.invoiceNo,
        formatDate(i.dateTime),
        i.customerName,
        i.subtotal,
        i.discount,
        i.gstAmount,
        i.grandTotal,
        i.paymentMode,
      ])}
      summaryItems={[
        { label: 'Taxable Value', value: formatINR(taxableTotal), variant: 'slate' },
        { label: 'Total GST', value: formatINR(gstTotal), variant: 'blue' },
        { label: 'Invoice Total', value: formatINR(grandTotal), variant: 'green' },
      ]}
      filterSlot={
        <select
          value={taxFilter}
          onChange={(e) => setTaxFilter(e.target.value as 'ALL' | 'TAXABLE' | 'EXEMPT')}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="ALL">All Invoices</option>
          <option value="TAXABLE">GST Taxable Only</option>
          <option value="EXEMPT">0% GST / Exempt</option>
        </select>
      }
    />
  );
};
