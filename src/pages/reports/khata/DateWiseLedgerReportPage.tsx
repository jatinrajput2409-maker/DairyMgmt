import React, { useMemo, useState } from 'react';
import { useDairy } from '../../../context/DairyContext';
import { ReportPageLayout, type ReportPageProps } from '../../../components/reports/ReportPageLayout';
import { buildLedgerWithRunningBalance } from '../../../utils/farmerLedger';

export const DateWiseLedgerReportPage: React.FC<ReportPageProps> = (props) => {
  const { farmers, farmerLedgerEntries } = useDairy();
  const [farmerFilter, setFarmerFilter] = useState('ALL');

  const rows = useMemo(() => {
    const targetFarmers =
      farmerFilter === 'ALL' ? farmers : farmers.filter((f) => f.id === farmerFilter);

    return targetFarmers.flatMap((f) =>
      buildLedgerWithRunningBalance(
        farmerLedgerEntries.filter((e) => e.farmerId === f.id)
      )
        .filter((e) => {
          if (props.fromDate && e.date < props.fromDate) return false;
          if (props.toDate && e.date > props.toDate) return false;
          return true;
        })
        .map((e) => [
          e.dateTime,
          e.transactionId,
          f.name,
          e.transactionType,
          e.description,
          e.creditAmount,
          e.debitAmount,
          e.runningBalance < 0
            ? `${Math.abs(e.runningBalance)} (Adv)`
            : `${e.runningBalance} (Pay)`,
          e.paymentMethod,
          e.status,
          e.addedBy,
        ])
    );
  }, [farmers, farmerLedgerEntries, farmerFilter, props.fromDate, props.toDate]);

  return (
    <ReportPageLayout
      {...props}
      title="Date-wise Ledger Report"
      headers={[
        'Date & Time',
        'Transaction ID',
        'Farmer',
        'Type',
        'Description',
        'Credit ₹',
        'Debit ₹',
        'Running Balance ₹',
        'Method',
        'Status',
        'Added By',
      ]}
      rows={rows}
      summaryItems={[{ label: 'Ledger Entries', value: rows.length, variant: 'blue' }]}
      filterSlot={
        <select
          value={farmerFilter}
          onChange={(e) => setFarmerFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="ALL">All Farmers</option>
          {farmers.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name} ({f.code})
            </option>
          ))}
        </select>
      }
    />
  );
};
