import React, { useMemo, useState } from 'react';
import { useDairy } from '../../../context/DairyContext';
import { ReportPageLayout, type ReportPageProps } from '../../../components/reports/ReportPageLayout';
import { formatINR } from '../../../components/ui/Common';

export const ProductMilkStockReportPage: React.FC<ReportPageProps> = (props) => {
  const { products } = useDairy();
  const [statusFilter, setStatusFilter] = useState('ALL');

  const filtered = useMemo(
    () => products.filter((p) => statusFilter === 'ALL' || p.status === statusFilter),
    [products, statusFilter]
  );

  const stockValue = useMemo(
    () => filtered.reduce((s, p) => s + p.stockQty * p.purchasePrice, 0),
    [filtered]
  );
  const lowStockCount = useMemo(
    () => filtered.filter((p) => p.stockQty <= p.minStockAlert).length,
    [filtered]
  );

  return (
    <ReportPageLayout
      {...props}
      title="Product & Milk Stock Report"
      showDateRange={false}
      headers={['SKU', 'Product', 'Category', 'Batch', 'Expiry', 'Stock', 'Cost ₹', 'Selling ₹', 'Status']}
      rows={filtered.map((p) => [
        p.sku,
        p.name,
        p.category,
        p.batchNo,
        p.expiryDate,
        `${p.stockQty} ${p.unit}`,
        p.purchasePrice,
        p.sellingPrice,
        p.status,
      ])}
      summaryItems={[
        { label: 'SKUs', value: filtered.length, variant: 'slate' },
        { label: 'Stock Cost Value', value: formatINR(stockValue), variant: 'green' },
        { label: 'Low Stock Alerts', value: lowStockCount, variant: 'red' },
      ]}
      filterSlot={
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="ALL">All Stock Status</option>
          <option value="Active">Active</option>
          <option value="Low Stock">Low Stock</option>
          <option value="Inactive">Inactive</option>
        </select>
      }
    />
  );
};
