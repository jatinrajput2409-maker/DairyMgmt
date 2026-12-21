import React, { useMemo, useState } from 'react';
import { useDairy } from '../../../context/DairyContext';
import { ReportPageLayout, type ReportPageProps } from '../../../components/reports/ReportPageLayout';
import { formatDate, formatINR } from '../../../components/ui/Common';

export const MilkProcessingYieldReportPage: React.FC<ReportPageProps> = (props) => {
  const { processingBatches } = useDairy();
  const [qualityFilter, setQualityFilter] = useState<'ALL' | 'Passed' | 'Hold'>('ALL');

  const filtered = useMemo(
    () =>
      processingBatches.filter((b) => {
        if (props.fromDate && b.date < props.fromDate) return false;
        if (props.toDate && b.date > props.toDate) return false;
        if (qualityFilter !== 'ALL' && b.qualityStatus !== qualityFilter) return false;
        return true;
      }),
    [processingBatches, props.fromDate, props.toDate, qualityFilter]
  );

  const totalInput = useMemo(() => filtered.reduce((s, b) => s + b.inputMilkL, 0), [filtered]);
  const totalLoss = useMemo(() => filtered.reduce((s, b) => s + b.processingLossL, 0), [filtered]);
  const totalCost = useMemo(() => filtered.reduce((s, b) => s + b.processingCost, 0), [filtered]);

  return (
    <ReportPageLayout
      {...props}
      title="Milk Processing Yield Report"
      headers={['Batch', 'Date', 'Raw Milk', 'Input L', 'Product', 'Yield %', 'Output Qty', 'Loss L', 'Cost ₹', 'QC']}
      rows={filtered.map((b) => [
        b.batchNo,
        formatDate(b.date),
        b.rawMilkType,
        b.inputMilkL,
        b.targetProduct,
        b.expectedYieldPct,
        `${b.outputQty} ${b.outputUnit}`,
        b.processingLossL,
        b.processingCost,
        b.qualityStatus,
      ])}
      summaryItems={[
        { label: 'Input Milk', value: `${totalInput.toFixed(1)} L`, variant: 'green' },
        { label: 'Processing Loss', value: `${totalLoss.toFixed(1)} L`, variant: 'amber' },
        { label: 'Batch Cost', value: formatINR(totalCost), variant: 'blue' },
      ]}
      filterSlot={
        <select
          value={qualityFilter}
          onChange={(e) => setQualityFilter(e.target.value as 'ALL' | 'Passed' | 'Hold')}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="ALL">All QC Status</option>
          <option value="Passed">Passed</option>
          <option value="Hold">Hold</option>
        </select>
      }
    />
  );
};
