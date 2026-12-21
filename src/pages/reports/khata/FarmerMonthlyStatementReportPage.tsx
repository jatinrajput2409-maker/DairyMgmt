import React, { useMemo } from 'react';
import { useDairy } from '../../../context/DairyContext';
import { ReportPageLayout, type ReportPageProps } from '../../../components/reports/ReportPageLayout';
import { formatINR } from '../../../components/ui/Common';
import { TODAY } from '../../../data/mockData';
import { computeFarmerFinancialSummary } from '../../../utils/farmerLedger';

export const FarmerMonthlyStatementReportPage: React.FC<ReportPageProps> = (props) => {
  const { farmers, farmerLedgerEntries, farmerPurchases } = useDairy();

  const monthValue = (props.fromDate || TODAY).slice(0, 7);

  const statementRows = useMemo(() => {
    const mFrom = `${monthValue}-01`;
    const mTo = `${monthValue}-31`;
    return farmers.map((f) => {
      const fEntries = farmerLedgerEntries.filter((e) => e.farmerId === f.id);
      const fPurchases = farmerPurchases.filter((p) => p.farmerId === f.id);
      const monthSum = computeFarmerFinancialSummary(fEntries, fPurchases, mFrom, mTo);
      const lifeSum = computeFarmerFinancialSummary(fEntries, fPurchases);
      return {
        row: [
          f.code,
          f.name,
          f.village,
          monthSum.totalMilkEarnings,
          monthSum.totalPaymentsMade,
          monthSum.balanceDeductedPurchases,
          monthSum.totalOtherDeductions,
          monthSum.cashUpiPurchases,
          lifeSum.netBalancePayable,
          lifeSum.advanceReceivable,
        ],
        milkEarnings: monthSum.totalMilkEarnings,
        payable: lifeSum.netBalancePayable,
      };
    });
  }, [farmers, farmerLedgerEntries, farmerPurchases, monthValue]);

  const totalEarnings = useMemo(
    () => statementRows.reduce((s, r) => s + r.milkEarnings, 0),
    [statementRows]
  );
  const totalPayable = useMemo(
    () => statementRows.reduce((s, r) => s + r.payable, 0),
    [statementRows]
  );

  return (
    <ReportPageLayout
      {...props}
      title="Farmer Monthly Statement"
      headers={[
        'Farmer ID',
        'Farmer Name',
        'Village',
        'Milk Earnings ₹',
        'Payments Made ₹',
        'Khata Purchases ₹',
        'Other Deductions ₹',
        'Cash/UPI Purchases ₹',
        'Closing Payable ₹',
        'Advance Receivable ₹',
      ]}
      rows={statementRows.map((r) => r.row)}
      summaryItems={[
        { label: 'Month', value: monthValue, variant: 'slate' },
        { label: 'Month Milk Earnings', value: formatINR(totalEarnings), variant: 'green' },
        { label: 'Closing Payable', value: formatINR(totalPayable), variant: 'amber' },
      ]}
    />
  );
};
