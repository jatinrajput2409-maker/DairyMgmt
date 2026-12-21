import React, { useMemo, useState } from 'react';
import { useDairy } from '../../../context/DairyContext';
import { ReportPageLayout, type ReportPageProps } from '../../../components/reports/ReportPageLayout';
import { formatINR } from '../../../components/ui/Common';

export const FeedPurchaseReportPage: React.FC<ReportPageProps> = (props) => {
  const { farmerPurchases } = useDairy();
  const [paymentTypeFilter, setPaymentTypeFilter] = useState('ALL');

  const filtered = useMemo(
    () =>
      farmerPurchases.filter((p) => {
        if (props.fromDate && p.purchaseDate < props.fromDate) return false;
        if (props.toDate && p.purchaseDate > props.toDate) return false;
        if (paymentTypeFilter !== 'ALL' && p.paymentType !== paymentTypeFilter) return false;
        return true;
      }),
    [farmerPurchases, props.fromDate, props.toDate, paymentTypeFilter]
  );

  const totalAmount = useMemo(() => filtered.reduce((s, p) => s + p.totalAmount, 0), [filtered]);

  return (
    <ReportPageLayout
      {...props}
      title="Feed Purchase Report"
      headers={[
        'Purchase No',
        'Date',
        'Farmer ID',
        'Farmer Name',
        'Category',
        'Product',
        'Qty',
        'Unit',
        'Unit Price ₹',
        'Total ₹',
        'Payment Type',
        'Khata Deducted',
        'Status',
      ]}
      rows={filtered.map((p) => [
        p.purchaseNo,
        p.purchaseDate,
        p.farmerCode,
        p.farmerName,
        p.category,
        p.productName,
        p.quantity,
        p.unit,
        p.unitPrice,
        p.totalAmount,
        p.paymentType,
        p.deductedFromBalance ? 'Yes' : 'No',
        p.status,
      ])}
      summaryItems={[
        { label: 'Purchases', value: filtered.length, variant: 'slate' },
        { label: 'Total Value', value: formatINR(totalAmount), variant: 'green' },
      ]}
      filterSlot={
        <select
          value={paymentTypeFilter}
          onChange={(e) => setPaymentTypeFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="ALL">All Payment Types</option>
          <option value="Deduct From Milk Balance">Deduct From Milk Balance</option>
          <option value="Cash">Cash</option>
          <option value="UPI">UPI</option>
          <option value="Credit">Credit</option>
        </select>
      }
    />
  );
};
