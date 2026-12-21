import React, { useMemo, useState } from 'react';
import { CalendarOff, CheckCircle2, PauseCircle, Plus, Sun, Sunset, Truck } from 'lucide-react';
import { useDairy } from '../../context/DairyContext';
import { Badge, Card, DataTable, Modal, StatCard, formatINR } from '../../components/ui/Common';
import type { Shift } from '../../types/erp';
import { TODAY } from '../../data/mockData';

export const DeliveryPage: React.FC = () => {
  const { deliveries, customers, employees, selectedBranchId, updateDeliveryStatus, addDelivery, branches } = useDairy();

  const [shiftFilter, setShiftFilter] = useState<'ALL' | Shift>('ALL');
  const [routeFilter, setRouteFilter] = useState<string>('ALL');
  const [addOpen, setAddOpen] = useState(false);

  const [form, setForm] = useState({
    customerId: customers[0]?.id || '',
    shift: 'Morning' as Shift,
    deliveryPerson: employees.find((e) => e.role === 'Delivery Executive')?.name || 'Sanjay Parmar',
    scheduledQtyL: 10,
    ratePerL: 62,
  });

  const routes = useMemo(() => Array.from(new Set(deliveries.map((d) => d.route))), [deliveries]);

  const filtered = useMemo(
    () =>
      deliveries.filter((d) => {
        if (selectedBranchId !== 'ALL' && d.branchId !== selectedBranchId) return false;
        if (shiftFilter !== 'ALL' && d.shift !== shiftFilter) return false;
        if (routeFilter !== 'ALL' && d.route !== routeFilter) return false;
        return true;
      }),
    [deliveries, selectedBranchId, shiftFilter, routeFilter]
  );

  const totals = useMemo(() => {
    const scheduled = filtered.reduce((s, d) => s + d.scheduledQtyL, 0);
    const delivered = filtered.reduce((s, d) => s + d.deliveredQtyL, 0);
    const undelivered = filtered.reduce((s, d) => s + d.undeliveredQtyL, 0);
    const revenue = filtered.reduce((s, d) => s + d.amount, 0);
    return { scheduled, delivered, undelivered, revenue };
  }, [filtered]);

  const handleSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    const cust = customers.find((c) => c.id === form.customerId);
    if (!cust) return;
    addDelivery({
      date: TODAY,
      shift: form.shift,
      route: cust.route,
      deliveryPerson: form.deliveryPerson,
      customerId: cust.id,
      customerName: cust.name,
      mobile: cust.mobile,
      milkType: cust.preferredMilk,
      scheduledQtyL: form.scheduledQtyL,
      deliveredQtyL: 0,
      undeliveredQtyL: form.scheduledQtyL,
      status: 'Pending',
      ratePerL: cust.customRatePerL || form.ratePerL,
      amount: 0,
      branchId: selectedBranchId === 'ALL' ? cust.branchId || branches[0].id : selectedBranchId,
    });
    setAddOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Route Dispatch Sheet</span>
        <button
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800"
        >
          <Plus className="h-4 w-4" />
          Schedule Delivery
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Scheduled Quantity" value={`${totals.scheduled} L`} icon={<Truck className="h-5 w-5" />} />
        <StatCard label="Delivered Quantity" value={`${totals.delivered} L`} accent="emerald" icon={<CheckCircle2 className="h-5 w-5" />} />
        <StatCard label="Undelivered / Pending" value={`${totals.undelivered} L`} accent="amber" icon={<PauseCircle className="h-5 w-5" />} />
        <StatCard label="Delivery Billing Value" value={formatINR(totals.revenue)} accent="green" icon={<Truck className="h-5 w-5" />} />
      </div>

      <Card>
        <DataTable
          data={filtered}
          searchKeys={(d) => `${d.customerName} ${d.route} ${d.deliveryPerson} ${d.status}`}
          searchPlaceholder="Search customer, route, or delivery person..."
          exportConfig={{
            filename: 'daily-deliveries',
            title: 'Daily Milk Deliveries',
            headers: ['Date', 'Shift', 'Route', 'Delivery Boy', 'Customer', 'Scheduled L', 'Delivered L', 'Status', 'Amount'],
            getRows: (rows) =>
              rows.map((r) => [r.date, r.shift, r.route, r.deliveryPerson, r.customerName, r.scheduledQtyL, r.deliveredQtyL, r.status, r.amount]),
          }}
          filterSlot={
            <div className="flex flex-wrap gap-2">
              <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-800">
                {(['ALL', 'Morning', 'Evening'] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => setShiftFilter(s)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                      shiftFilter === s ? 'bg-green-700 text-white' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {s === 'Morning' && <Sun className="h-3 w-3" />}
                    {s === 'Evening' && <Sunset className="h-3 w-3" />}
                    {s}
                  </button>
                ))}
              </div>
              <select
                value={routeFilter}
                onChange={(e) => setRouteFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="ALL">All Routes</option>
                {routes.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          }
          columns={[
            {
              key: 'route',
              label: 'Route & Driver',
              render: (d) => (
                <div>
                  <p className="font-semibold text-xs">{d.route}</p>
                  <p className="text-[11px] text-slate-400">
                    {d.deliveryPerson} • {d.shift}
                  </p>
                </div>
              ),
            },
            {
              key: 'cust',
              label: 'Customer',
              render: (d) => (
                <div>
                  <p className="font-semibold">{d.customerName}</p>
                  <p className="text-xs text-slate-400">
                    {d.milkType} Milk • ₹{d.ratePerL}/L
                  </p>
                </div>
              ),
            },
            {
              key: 'qty',
              label: 'Sched / Deliv',
              align: 'right',
              render: (d) => (
                <span className="font-semibold">
                  {d.deliveredQtyL} / {d.scheduledQtyL} L
                </span>
              ),
            },
            {
              key: 'amt',
              label: 'Amount',
              align: 'right',
              render: (d) => <span className="font-bold">{formatINR(d.amount)}</span>,
            },
            {
              key: 'status',
              label: 'Status',
              render: (d) => (
                <Badge
                  variant={
                    d.status === 'Delivered'
                      ? 'green'
                      : d.status === 'Partial' || d.status === 'Pending'
                        ? 'amber'
                        : 'slate'
                  }
                >
                  {d.status}
                </Badge>
              ),
            },
            {
              key: 'actions',
              label: 'Quick Update',
              align: 'right',
              render: (d) => (
                <div className="flex justify-end gap-1.5">
                  <button
                    onClick={() => updateDeliveryStatus(d.id, d.scheduledQtyL, 'Delivered')}
                    className="rounded-lg bg-green-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-green-800"
                  >
                    Mark Delivered
                  </button>
                  <button
                    onClick={() => updateDeliveryStatus(d.id, 0, 'Holiday')}
                    title="Mark Holiday"
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                  >
                    <CalendarOff className="h-3.5 w-3.5" />
                  </button>
                </div>
              ),
            },
          ]}
        />
      </Card>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Schedule Milk Delivery">
        <form onSubmit={handleSchedule} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-slate-500">Customer</label>
            <select
              value={form.customerId}
              onChange={(e) => setForm({ ...form, customerId: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.route})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-500">Shift</label>
              <select
                value={form.shift}
                onChange={(e) => setForm({ ...form, shift: e.target.value as Shift })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option>Morning</option>
                <option>Evening</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Delivery Executive</label>
              <select
                value={form.deliveryPerson}
                onChange={(e) => setForm({ ...form, deliveryPerson: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                {employees
                  .filter((e) => e.role === 'Delivery Executive')
                  .map((e) => (
                    <option key={e.id}>{e.name}</option>
                  ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-500">Quantity (L)</label>
              <input
                type="number"
                step="0.5"
                value={form.scheduledQtyL}
                onChange={(e) => setForm({ ...form, scheduledQtyL: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Rate (₹/L)</label>
              <input
                type="number"
                value={form.ratePerL}
                onChange={(e) => setForm({ ...form, ratePerL: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>
          <button type="submit" className="w-full rounded-xl bg-green-700 py-2.5 text-xs font-semibold text-white hover:bg-green-800">
            Add to Delivery Sheet
          </button>
        </form>
      </Modal>
    </div>
  );
};
