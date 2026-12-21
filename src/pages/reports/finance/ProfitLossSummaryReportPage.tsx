import React, { useMemo } from 'react';
import { useDairy } from '../../../context/DairyContext';
import { ReportPageLayout, type ReportPageProps } from '../../../components/reports/ReportPageLayout';
import { formatINR } from '../../../components/ui/Common';

export const ProfitLossSummaryReportPage: React.FC<ReportPageProps> = (props) => {
  const { posInvoices, deliveries, collections, purchases, expenses } = useDairy();

  const summary = useMemo(() => {
    const inRange = (d: string) => {
      const dateOnly = d.slice(0, 10);
      if (props.fromDate && dateOnly < props.fromDate) return false;
      if (props.toDate && dateOnly > props.toDate) return false;
      return true;
    };

    const posSales = posInvoices
      .filter((i) => i.status !== 'Returned' && inRange(i.dateTime))
      .reduce((s, i) => s + i.grandTotal, 0);
    const deliverySales = deliveries
      .filter((d) => inRange(d.date))
      .reduce((s, d) => s + d.amount, 0);
    const milkColCost = collections
      .filter((c) => inRange(c.date))
      .reduce((s, c) => s + c.totalAmount, 0);
    const bulkPurchaseCost = purchases
      .filter((p) => inRange(p.date))
      .reduce((s, p) => s + p.totalAmount, 0);
    const expCost = expenses
      .filter((e) => inRange(e.date))
      .reduce((s, e) => s + e.amount, 0);

    const grossSales = posSales + deliverySales;
    const totalProcurement = milkColCost + bulkPurchaseCost;
    const netProfit = grossSales - totalProcurement - expCost;

    return { posSales, deliverySales, grossSales, milkColCost, bulkPurchaseCost, expCost, netProfit };
  }, [posInvoices, deliveries, collections, purchases, expenses, props.fromDate, props.toDate]);

  const period = `${props.fromDate} to ${props.toDate}`;

  return (
    <ReportPageLayout
      {...props}
      title="Profit & Loss Summary"
      headers={['Line Item', 'Period', 'Amount (INR)']}
      rows={[
        ['POS Counter Sales', period, formatINR(summary.posSales)],
        ['Route & Home Delivery Sales', period, formatINR(summary.deliverySales)],
        ['Gross Sales (POS + Delivery)', period, formatINR(summary.grossSales)],
        ['Farmer Milk Collection Cost', period, formatINR(summary.milkColCost)],
        ['Bulk Milk Purchase Cost', period, formatINR(summary.bulkPurchaseCost)],
        ['Operating Expenses', period, formatINR(summary.expCost)],
        ['Estimated Net Profit / Margin', period, formatINR(summary.netProfit)],
      ]}
      summaryItems={[
        { label: 'Gross Sales', value: formatINR(summary.grossSales), variant: 'green' },
        {
          label: 'Total Costs',
          value: formatINR(summary.milkColCost + summary.bulkPurchaseCost + summary.expCost),
          variant: 'amber',
        },
        {
          label: 'Net Margin',
          value: formatINR(summary.netProfit),
          variant: summary.netProfit >= 0 ? 'blue' : 'red',
        },
      ]}
    />
  );
};
