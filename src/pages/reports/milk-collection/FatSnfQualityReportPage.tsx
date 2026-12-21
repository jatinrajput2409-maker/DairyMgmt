import React, { useMemo, useState } from 'react';
import { useDairy } from '../../../context/DairyContext';
import { ReportPageLayout, type ReportPageProps } from '../../../components/reports/ReportPageLayout';
import { formatDate } from '../../../components/ui/Common';

export const FatSnfQualityReportPage: React.FC<ReportPageProps> = (props) => {
  const { collections } = useDairy();
  const [gradeFilter, setGradeFilter] = useState('ALL');

  const filtered = useMemo(
    () =>
      collections.filter((c) => {
        if (props.fromDate && c.date < props.fromDate) return false;
        if (props.toDate && c.date > props.toDate) return false;
        if (gradeFilter !== 'ALL' && c.qualityGrade !== gradeFilter) return false;
        return true;
      }),
    [collections, props.fromDate, props.toDate, gradeFilter]
  );

  const avgFat = useMemo(
    () => (filtered.length ? filtered.reduce((s, c) => s + c.fat, 0) / filtered.length : 0),
    [filtered]
  );
  const avgSnf = useMemo(
    () => (filtered.length ? filtered.reduce((s, c) => s + c.snf, 0) / filtered.length : 0),
    [filtered]
  );
  const aPlusCount = useMemo(
    () => filtered.filter((c) => c.qualityGrade === 'A+').length,
    [filtered]
  );

  return (
    <ReportPageLayout
      {...props}
      title="FAT & SNF Quality Report"
      headers={['Receipt', 'Date', 'Farmer', 'Milk Type', 'Qty (L)', 'FAT %', 'SNF %', 'CLR / LR', 'Grade', 'Rate/L']}
      rows={filtered.map((c) => [
        c.receiptNo,
        formatDate(c.date),
        c.farmerName,
        c.milkType,
        c.quantityL,
        c.fat,
        c.snf,
        c.clr,
        c.qualityGrade,
        c.ratePerL,
      ])}
      summaryItems={[
        { label: 'Avg FAT', value: `${avgFat.toFixed(2)}%`, variant: 'green' },
        { label: 'Avg SNF', value: `${avgSnf.toFixed(2)}%`, variant: 'blue' },
        { label: 'A+ Grade Slips', value: aPlusCount, variant: 'amber' },
      ]}
      filterSlot={
        <select
          value={gradeFilter}
          onChange={(e) => setGradeFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="ALL">All Grades</option>
          <option value="A+">Grade A+</option>
          <option value="A">Grade A</option>
          <option value="B">Grade B</option>
          <option value="Rejected">Rejected</option>
        </select>
      }
    />
  );
};
