import React, { useMemo, useState } from 'react';
import { useDairy } from '../../../context/DairyContext';
import { ReportPageLayout, type ReportPageProps } from '../../../components/reports/ReportPageLayout';
import { formatINR } from '../../../components/ui/Common';

export const FarmerPaymentReportPage: React.FC<ReportPageProps> = (props) => {
  const { farmerPayments } = useDairy();
  const [methodFilter, setMethodFilter] = useState('ALL');

  const filtered = useMemo(
    () =>
      farmerPayments.filter((p) => {
        if (props.fromDate && p.paymentDate < props.fromDate) return false;
        if (props.toDate && p.paymentDate > props.toDate) return false;
        if (methodFilter !== 'ALL' && p.method !== methodFilter) return false;
        return true;
      }),
    [farmerPayments, props.fromDate, props.toDate, methodFilter]
  );

  const totalPaid = useMemo(() => filtered.reduce((s, p) => s + p.amount, 0), [filtered]);

  return (
    <ReportPageLayout
      {...props}
      title="Farmer Payment Report"
      headers={[
        'Receipt No',
        'Voucher',
        'Date',
        'Farmer ID',
        'Farmer Name',
        'Method',
        'Reference',
        'Amount ₹',
        'Remaining Bal ₹',
        'Status',
        'Added By',
      ]}
      rows={filtered.map((p) => [
        p.receiptNo,
        p.voucherNo,
        p.paymentDate,
        p.farmerCode,
        p.farmerName,
        p.method,
        p.reference,
        p.amount,
        p.remainingBalance,
        p.status,
        p.addedBy,
      ])}
      summaryItems={[
        { label: 'Payments', value: filtered.length, variant: 'slate' },
        { label: 'Total Disbursed', value: formatINR(totalPaid), variant: 'green' },
      ]}
      filterSlot={
        <select
          value={methodFilter}
          onChange={(e) => setMethodFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="ALL">All Methods</option>
          <option value="Cash">Cash</option>
          <option value="UPI">UPI</option>
          <option value="Bank Transfer">Bank Transfer</option>
          <option value="Cheque">Cheque</option>
        </select>
      }
    />
  );
};
