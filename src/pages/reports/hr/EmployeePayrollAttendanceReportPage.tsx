import React, { useMemo, useState } from 'react';
import { useDairy } from '../../../context/DairyContext';
import { ReportPageLayout, type ReportPageProps } from '../../../components/reports/ReportPageLayout';
import { formatINR } from '../../../components/ui/Common';

export const EmployeePayrollAttendanceReportPage: React.FC<ReportPageProps> = (props) => {
  const { employees } = useDairy();
  const [attendanceFilter, setAttendanceFilter] = useState('ALL');

  const filtered = useMemo(
    () =>
      employees.filter(
        (e) => attendanceFilter === 'ALL' || e.attendanceToday === attendanceFilter
      ),
    [employees, attendanceFilter]
  );

  const totalPayroll = useMemo(() => filtered.reduce((s, e) => s + e.salaryMonthly, 0), [filtered]);
  const presentCount = useMemo(
    () =>
      filtered.filter((e) => e.attendanceToday === 'Present' || e.attendanceToday === 'On Route')
        .length,
    [filtered]
  );

  return (
    <ReportPageLayout
      {...props}
      title="Employee Payroll & Attendance"
      showDateRange={false}
      headers={['Code', 'Name', 'Mobile', 'Role', 'Desk / Route', 'Monthly Salary ₹', 'Attendance']}
      rows={filtered.map((e) => [
        e.empCode,
        e.name,
        e.mobile,
        e.role,
        e.assignedRouteOrDesk,
        e.salaryMonthly,
        e.attendanceToday,
      ])}
      summaryItems={[
        { label: 'Employees', value: filtered.length, variant: 'slate' },
        { label: 'Present / On Route', value: presentCount, variant: 'green' },
        { label: 'Monthly Payroll', value: formatINR(totalPayroll), variant: 'blue' },
      ]}
      filterSlot={
        <select
          value={attendanceFilter}
          onChange={(e) => setAttendanceFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="ALL">All Attendance</option>
          <option value="Present">Present</option>
          <option value="On Route">On Route</option>
          <option value="Half Day">Half Day</option>
          <option value="Absent">Absent</option>
        </select>
      }
    />
  );
};
