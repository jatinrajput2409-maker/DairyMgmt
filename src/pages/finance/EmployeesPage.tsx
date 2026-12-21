import React, { useMemo, useState } from 'react';
import { UserCheck, UserPlus, Wallet } from 'lucide-react';
import { useDairy } from '../../context/DairyContext';
import { Badge, Card, DataTable, Modal, StatCard, formatINR } from '../../components/ui/Common';
import type { Employee } from '../../types/erp';
import { TODAY } from '../../data/mockData';

export const EmployeesPage: React.FC = () => {
  const { employees, selectedBranchId, branches, addEmployee, updateEmployeeAttendance, addPayment } = useDairy();
  const [addOpen, setAddOpen] = useState(false);

  const [form, setForm] = useState({
    name: '',
    mobile: '',
    role: 'Collection Operator' as Employee['role'],
    salaryMonthly: 18000,
    assignedRouteOrDesk: 'Counter 2',
  });

  const filtered = useMemo(
    () => employees.filter((e) => selectedBranchId === 'ALL' || e.branchId === selectedBranchId),
    [employees, selectedBranchId]
  );

  const totalPayroll = useMemo(() => filtered.reduce((s, e) => s + e.salaryMonthly, 0), [filtered]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    addEmployee({
      ...form,
      branchId: selectedBranchId === 'ALL' ? branches[0]?.id || 'br-1' : selectedBranchId,
      attendanceToday: 'Present',
      active: true,
      joinedDate: TODAY,
    });
    setAddOpen(false);
    setForm({ ...form, name: '', mobile: '' });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Staff, Attendance & Payroll</span>
        <button
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800"
        >
          <UserPlus className="h-4 w-4" />
          Add Employee
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total Active Staff" value={filtered.length} icon={<UserCheck className="h-5 w-5" />} />
        <StatCard
          label="Present / On Route Today"
          value={filtered.filter((e) => e.attendanceToday === 'Present' || e.attendanceToday === 'On Route').length}
          accent="emerald"
          icon={<UserCheck className="h-5 w-5" />}
        />
        <StatCard label="Monthly Payroll Commitment" value={formatINR(totalPayroll)} accent="sky" icon={<Wallet className="h-5 w-5" />} />
      </div>

      <Card>
        <DataTable
          data={filtered}
          searchKeys={(e) => `${e.empCode} ${e.name} ${e.role} ${e.assignedRouteOrDesk}`}
          searchPlaceholder="Search employee code, name, role, or route..."
          exportConfig={{
            filename: 'employees',
            title: 'Staff & Payroll',
            headers: ['Code', 'Name', 'Role', 'Assignment', 'Monthly Salary', 'Attendance'],
            getRows: (rows) =>
              rows.map((r) => [r.empCode, r.name, r.role, r.assignedRouteOrDesk, r.salaryMonthly, r.attendanceToday]),
          }}
          columns={[
            { key: 'code', label: 'Emp ID', render: (e) => <span className="font-mono text-xs font-bold text-green-700 dark:text-emerald-400">{e.empCode}</span> },
            {
              key: 'name',
              label: 'Employee',
              render: (e) => (
                <div>
                  <p className="font-semibold">{e.name}</p>
                  <p className="text-xs text-slate-400">{e.mobile}</p>
                </div>
              ),
            },
            { key: 'role', label: 'Role & Desk/Route', render: (e) => (
              <div className="text-xs">
                <Badge variant="green">{e.role}</Badge>
                <p className="mt-1 text-slate-500">{e.assignedRouteOrDesk}</p>
              </div>
            )},
            { key: 'sal', label: 'Monthly Salary', align: 'right', render: (e) => <span className="font-bold">{formatINR(e.salaryMonthly)}</span> },
            {
              key: 'att',
              label: 'Today Attendance',
              render: (e) => (
                <select
                  value={e.attendanceToday}
                  onChange={(ev) => updateEmployeeAttendance(e.id, ev.target.value as Employee['attendanceToday'])}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                >
                  <option>Present</option>
                  <option>On Route</option>
                  <option>Half Day</option>
                  <option>Absent</option>
                </select>
              ),
            },
            {
              key: 'pay',
              label: 'Salary Action',
              align: 'right',
              render: (e) => (
                <button
                  onClick={() =>
                    addPayment({
                      date: TODAY,
                      partyType: 'Employee',
                      partyId: e.id,
                      partyName: e.name,
                      direction: 'Outflow',
                      amount: e.salaryMonthly,
                      mode: 'Bank',
                      paymentType: 'Salary',
                      reference: `SAL-${TODAY.slice(0, 7)}`,
                      branchId: e.branchId,
                    })
                  }
                  className="rounded-lg border border-green-200 bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-800 hover:bg-green-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                >
                  Pay Salary
                </button>
              ),
            },
          ]}
        />
      </Card>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Dairy Employee">
        <form onSubmit={handleAdd} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-500">Full Name *</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Mobile *</label>
              <input required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-500">Role</label>
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Employee['role'] })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                <option>Dairy Manager</option>
                <option>Collection Operator</option>
                <option>Delivery Executive</option>
                <option>Plant Technician</option>
                <option>Cashier / POS</option>
                <option>Accountant</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Monthly Salary (₹)</label>
              <input type="number" value={form.salaryMonthly} onChange={(e) => setForm({ ...form, salaryMonthly: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Assigned Route / Desk</label>
            <input value={form.assignedRouteOrDesk} onChange={(e) => setForm({ ...form, assignedRouteOrDesk: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <button type="submit" className="w-full rounded-xl bg-green-700 py-2.5 text-xs font-bold text-white hover:bg-green-800">
            Onboard Employee
          </button>
        </form>
      </Modal>
    </div>
  );
};
