import React, { useMemo } from 'react';
import { useDairy } from '../../../context/DairyContext';
import { ReportPageLayout, type ReportPageProps } from '../../../components/reports/ReportPageLayout';
import { formatINR } from '../../../components/ui/Common';
import { buildPendingBalanceReport } from '../../../utils/farmerLedger';

export const PendingBalanceReportPage: React.FC<ReportPageProps> = (props) => {
  const { farmers, farmerLedgerEntries, farmerPurchases } = useDairy();

  const reportRows = useMemo(
    () => buildPendingBalanceReport(farmers, farmerLedgerEntries, farmerPurchases),
    [farmers, farmerLedgerEntries, farmerPurchases]
  );

  const totalPayable = useMemo(
    () => reportRows.reduce((s, r) => s + r.netPayable, 0),
    [reportRows]
  );
  const totalAdvance = useMemo(
    () => reportRows.reduce((s, r) => s + r.advanceReceivable, 0),
    [reportRows]
  );

  return (
    <ReportPageLayout
      {...props}
      title="Pending Balance Report"
      showDateRange={false}
      headers={[
        'Farmer ID',
        'Farmer Name',
        'Village',
        'Mobile',
        'Milk Earnings ₹',
        'Payments Made ₹',
        'Khata Purchases ₹',
        'Other Deductions ₹',
        'Credit Pending ₹',
        'Net Payable ₹',
        'Advance Receivable ₹',
      ]}
      rows={reportRows.map((r) => [
        r.code,
        r.name,
        r.village,
        r.mobile,
        r.milkEarnings,
        r.paymentsMade,
        r.balanceDeductedPurchases,
        r.otherDeductions,
        r.creditPendingPurchases,
        r.netPayable,
        r.advanceReceivable,
      ])}
      summaryItems={[
        { label: 'Farmers', value: reportRows.length, variant: 'slate' },
        { label: 'Net Payable', value: formatINR(totalPayable), variant: 'green' },
        { label: 'Advance Receivable', value: formatINR(totalAdvance), variant: 'amber' },
      ]}
    />
  );
};
