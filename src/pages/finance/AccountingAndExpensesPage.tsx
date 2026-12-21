import React, { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Plus, Receipt, Wallet } from 'lucide-react';
import { useDairy } from '../../context/DairyContext';
import { Badge, Card, DataTable, Modal, StatCard, formatINR } from '../../components/ui/Common';
import { DonutBreakdown } from '../../components/ui/Charts';
import type { ExpenseCategory, PaymentTransaction } from '../../types/erp';
import { TODAY } from '../../data/mockData';

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Electricity',
  'Employee Salary',
  'Transportation',
  'Animal Feed',
  'Packaging',
  'Maintenance',
  'Equipment',
  'Fuel',
  'Rent',
  'Other',
];

export const AccountingAndExpensesPage: React.FC = () => {
  const {
    payments,
    expenses,
    farmers,
    customers,
    employees,
    posInvoices,
    selectedBranchId,
    branches,
    addPayment,
    addExpense,
  } = useDairy();

  const [tab, setTab] = useState<'payments' | 'expenses' | 'cashbook'>('payments');
  const [payModal, setPayModal] = useState(false);
  const [expModal, setExpModal] = useState(false);

  const [payForm, setPayForm] = useState({
    partyType: 'Farmer' as PaymentTransaction['partyType'],
    partyId: farmers[0]?.id || '',
    amount: 2500,
    mode: 'UPI' as PaymentTransaction['mode'],
    paymentType: 'Settlement' as PaymentTransaction['paymentType'],
    reference: '',
  });

  const [expForm, setExpForm] = useState({
    category: 'Electricity' as ExpenseCategory,
    title: '',
    amount: 1500,
    mode: 'Cash' as 'Cash' | 'UPI' | 'Bank',
    notes: '',
  });

  const branchPayments = useMemo(
    () => payments.filter((p) => selectedBranchId === 'ALL' || p.branchId === selectedBranchId),
    [payments, selectedBranchId]
  );

  const branchExpenses = useMemo(
    () => expenses.filter((e) => selectedBranchId === 'ALL' || e.branchId === selectedBranchId),
    [expenses, selectedBranchId]
  );

  const totals = useMemo(() => {
    const inflow =
      branchPayments.filter((p) => p.direction === 'Inflow').reduce((s, p) => s + p.amount, 0) +
      posInvoices.filter((i) => selectedBranchId === 'ALL' || i.branchId === selectedBranchId).reduce((s, i) => s + i.paidAmount, 0);
    const outflow = branchPayments.filter((p) => p.direction === 'Outflow').reduce((s, p) => s + p.amount, 0);
    const expenseSum = branchExpenses.reduce((s, e) => s + e.amount, 0);
    return { inflow, outflow, expenseSum, netCash: inflow - outflow - expenseSum };
  }, [branchPayments, branchExpenses, posInvoices, selectedBranchId]);

  const expenseMix = useMemo(() => {
    const colors = ['#15803d', '#0ea5e9', '#f59e0b', '#8b5cf6', '#ef4444', '#14b8a6'];
    const map = new Map<string, number>();
    branchExpenses.forEach((e) => map.set(e.category, (map.get(e.category) || 0) + e.amount));
    return Array.from(map.entries()).map(([label, value], i) => ({
      label,
      value,
      color: colors[i % colors.length],
    }));
  }, [branchExpenses]);

  const partyOptions = useMemo(() => {
    if (payForm.partyType === 'Farmer') return farmers.map((f) => ({ id: f.id, name: f.name }));
    if (payForm.partyType === 'Customer') return customers.map((c) => ({ id: c.id, name: c.name }));
    if (payForm.partyType === 'Employee') return employees.map((e) => ({ id: e.id, name: e.name }));
    return [{ id: 'sup-1', name: 'Kheda Milk Producers Society' }];
  }, [payForm.partyType, farmers, customers, employees]);

  const handleAddPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const party = partyOptions.find((p) => p.id === payForm.partyId) || partyOptions[0];
    if (!party) return;
    addPayment({
      date: TODAY,
      partyType: payForm.partyType,
      partyId: party.id,
      partyName: party.name,
      direction: payForm.partyType === 'Customer' ? 'Inflow' : 'Outflow',
      amount: payForm.amount,
      mode: payForm.mode,
      paymentType: payForm.paymentType,
      reference: payForm.reference || `TXN-${Date.now().toString().slice(-5)}`,
      branchId: selectedBranchId === 'ALL' ? branches[0]?.id || 'br-1' : selectedBranchId,
    });
    setPayModal(false);
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    addExpense({
      date: TODAY,
      category: expForm.category,
      title: expForm.title,
      amount: expForm.amount,
      mode: expForm.mode,
      notes: expForm.notes,
      branchId: selectedBranchId === 'ALL' ? branches[0]?.id || 'br-1' : selectedBranchId,
    });
    setExpModal(false);
    setExpForm({ ...expForm, title: '', notes: '' });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Payments, Cashbook & Expenses</span>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setExpModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Receipt className="h-4 w-4 text-amber-600" />
            Add Expense
          </button>
          <button
            onClick={() => setPayModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800"
          >
            <Plus className="h-4 w-4" />
            Record Payment
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Money Received" value={formatINR(totals.inflow)} accent="emerald" icon={<ArrowDownLeft className="h-5 w-5" />} />
        <StatCard label="Money Paid" value={formatINR(totals.outflow)} accent="sky" icon={<ArrowUpRight className="h-5 w-5" />} />
        <StatCard label="Expenses" value={formatINR(totals.expenseSum)} accent="amber" icon={<Receipt className="h-5 w-5" />} />
        <StatCard label="Cash Balance" value={formatINR(totals.netCash)} accent="green" icon={<Wallet className="h-5 w-5" />} />
      </div>

      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
        {[
          { id: 'payments', label: `Payments (${branchPayments.length})` },
          { id: 'expenses', label: `Expenses (${branchExpenses.length})` },
          { id: 'cashbook', label: 'Cashbook & Profit' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as typeof tab)}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold ${
              tab === t.id ? 'bg-green-700 text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'payments' && (
        <Card>
          <DataTable
            data={branchPayments}
            searchKeys={(p) => `${p.voucherNo} ${p.partyName} ${p.partyType} ${p.mode} ${p.reference}`}
            searchPlaceholder="Search voucher, party, mode, or reference..."
            exportConfig={{
              filename: 'payment-transactions',
              title: 'Payment Transactions',
              headers: ['Voucher', 'Date', 'Party Type', 'Party', 'Direction', 'Mode', 'Amount', 'Reference'],
              getRows: (rows) =>
                rows.map((r) => [r.voucherNo, r.date, r.partyType, r.partyName, r.direction, r.mode, r.amount, r.reference]),
            }}
            columns={[
              {
                key: 'vch',
                label: 'Voucher',
                render: (p) => (
                  <div>
                    <span className="font-mono text-xs font-bold text-green-700 dark:text-emerald-400">{p.voucherNo}</span>
                    <p className="text-[11px] text-slate-400">{p.date}</p>
                  </div>
                ),
              },
              {
                key: 'party',
                label: 'Party',
                render: (p) => (
                  <div>
                    <p className="font-semibold">{p.partyName}</p>
                    <p className="text-xs text-slate-400">
                      {p.partyType} • {p.paymentType}
                    </p>
                  </div>
                ),
              },
              {
                key: 'mode',
                label: 'Mode & Ref',
                render: (p) => (
                  <div className="text-xs">
                    <Badge variant="blue">{p.mode}</Badge>
                    <span className="ml-2 font-mono text-slate-400">{p.reference}</span>
                  </div>
                ),
              },
              {
                key: 'dir',
                label: 'Type',
                render: (p) => (
                  <Badge variant={p.direction === 'Inflow' ? 'green' : 'amber'}>
                    {p.direction === 'Inflow' ? 'Credit (+)' : 'Debit (-)'}
                  </Badge>
                ),
              },
              {
                key: 'amt',
                label: 'Amount',
                align: 'right',
                render: (p) => (
                  <span className={`font-bold ${p.direction === 'Inflow' ? 'text-emerald-600' : 'text-slate-900 dark:text-white'}`}>
                    {formatINR(p.amount)}
                  </span>
                ),
              },
            ]}
          />
        </Card>
      )}

      {tab === 'expenses' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2" title="Operating Expense Ledger">
            <DataTable
              data={branchExpenses}
              searchKeys={(e) => `${e.receiptNo} ${e.title} ${e.category} ${e.mode}`}
              searchPlaceholder="Search expense title, category, or receipt..."
              exportConfig={{
                filename: 'dairy-expenses',
                title: 'Operating Expenses',
                headers: ['Receipt', 'Date', 'Category', 'Title', 'Mode', 'Amount'],
                getRows: (rows) =>
                  rows.map((r) => [r.receiptNo, r.date, r.category, r.title, r.mode, r.amount]),
              }}
              columns={[
                { key: 'rec', label: 'Receipt', render: (e) => <span className="font-mono text-xs font-bold">{e.receiptNo}</span> },
                {
                  key: 'title',
                  label: 'Expense',
                  render: (e) => (
                    <div>
                      <p className="font-semibold">{e.title}</p>
                      <p className="text-[11px] text-slate-400">{e.date}</p>
                    </div>
                  ),
                },
                { key: 'cat', label: 'Category', render: (e) => <Badge variant="amber">{e.category}</Badge> },
                { key: 'mode', label: 'Mode', render: (e) => <span className="text-xs">{e.mode}</span> },
                { key: 'amt', label: 'Amount', align: 'right', render: (e) => <span className="font-bold">{formatINR(e.amount)}</span> },
              ]}
            />
          </Card>

          <Card title="Category-wise Expense Analytics">
            {expenseMix.length > 0 ? (
              <DonutBreakdown segments={expenseMix} centerTitle="Total" centerValue={formatINR(totals.expenseSum)} />
            ) : (
              <p className="text-xs text-slate-400">No expenses logged for selected branch.</p>
            )}
          </Card>
        </div>
      )}

      {tab === 'cashbook' && (
        <Card title="Daily Cashbook & Profit/Loss Summary" subtitle="Consolidated debit & credit overview">
          <div className="grid gap-4 md:grid-cols-3 text-sm">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 dark:border-emerald-900 dark:bg-emerald-950/30">
              <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">Total Credits (Income + Collections)</p>
              <p className="mt-1 text-2xl font-extrabold">{formatINR(totals.inflow)}</p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 dark:border-amber-900 dark:bg-amber-950/30">
              <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">Total Debits (Payouts + Expenses)</p>
              <p className="mt-1 text-2xl font-extrabold">{formatINR(totals.outflow + totals.expenseSum)}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Closing Cash / Bank Position</p>
              <p className="mt-1 text-2xl font-extrabold text-green-700 dark:text-emerald-400">{formatINR(totals.netCash)}</p>
            </div>
          </div>
        </Card>
      )}

      {/* Payment Modal */}
      <Modal open={payModal} onClose={() => setPayModal(false)} title="Record Payment Transaction">
        <form onSubmit={handleAddPayment} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-500">Party Type</label>
              <select
                value={payForm.partyType}
                onChange={(e) => {
                  const pt = e.target.value as PaymentTransaction['partyType'];
                  setPayForm({ ...payForm, partyType: pt, partyId: '' });
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="Farmer">Farmer</option>
                <option value="Customer">Customer</option>
                <option value="Supplier">Supplier</option>
                <option value="Employee">Employee</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Select Party</label>
              <select
                value={payForm.partyId || partyOptions[0]?.id || ''}
                onChange={(e) => setPayForm({ ...payForm, partyId: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                {partyOptions.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-500">Amount (₹)</label>
              <input
                type="number"
                required
                min="1"
                value={payForm.amount}
                onChange={(e) => setPayForm({ ...payForm, amount: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Mode</label>
              <select
                value={payForm.mode}
                onChange={(e) => setPayForm({ ...payForm, mode: e.target.value as PaymentTransaction['mode'] })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option>UPI</option>
                <option>Cash</option>
                <option>Bank</option>
                <option>Online</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Type</label>
              <select
                value={payForm.paymentType}
                onChange={(e) => setPayForm({ ...payForm, paymentType: e.target.value as PaymentTransaction['paymentType'] })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option>Settlement</option>
                <option>Advance</option>
                <option>Partial</option>
                <option>Salary</option>
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Reference / UTR</label>
            <input
              value={payForm.reference}
              onChange={(e) => setPayForm({ ...payForm, reference: e.target.value })}
              placeholder="Optional UTR / receipt note"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <button type="submit" className="w-full rounded-xl bg-green-700 py-2.5 text-xs font-bold text-white hover:bg-green-800">
            Save Payment Voucher
          </button>
        </form>
      </Modal>

      {/* Expense Modal */}
      <Modal open={expModal} onClose={() => setExpModal(false)} title="Record Dairy Expense">
        <form onSubmit={handleAddExpense} className="space-y-3.5">
          <div>
            <label className="text-xs font-medium text-slate-500">Category</label>
            <select
              value={expForm.category}
              onChange={(e) => setExpForm({ ...expForm, category: e.target.value as ExpenseCategory })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Expense Description *</label>
            <input
              required
              value={expForm.title}
              onChange={(e) => setExpForm({ ...expForm, title: e.target.value })}
              placeholder="e.g. Chilling compressor servicing"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-500">Amount (₹)</label>
              <input
                type="number"
                required
                min="1"
                value={expForm.amount}
                onChange={(e) => setExpForm({ ...expForm, amount: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Payment Mode</label>
              <select
                value={expForm.mode}
                onChange={(e) => setExpForm({ ...expForm, mode: e.target.value as 'Cash' | 'UPI' | 'Bank' })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option>Cash</option>
                <option>UPI</option>
                <option>Bank</option>
              </select>
            </div>
          </div>
          <button type="submit" className="w-full rounded-xl bg-green-700 py-2.5 text-xs font-bold text-white hover:bg-green-800">
            Save Expense Entry
          </button>
        </form>
      </Modal>
    </div>
  );
};
