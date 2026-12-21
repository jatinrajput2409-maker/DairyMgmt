import React, { useMemo, useState } from 'react';
import { ExternalLink, FileText, MessageCircle, PauseCircle, PlayCircle, UserPlus, Wallet } from 'lucide-react';
import { useDairy } from '../../context/DairyContext';
import { Badge, Card, DataTable, Modal, formatINR } from '../../components/ui/Common';
import type { Customer, MilkType } from '../../types/erp';
import { TODAY } from '../../data/mockData';

export const CustomersPage: React.FC = () => {
  const {
    customers,
    selectedBranchId,
    branches,
    posInvoices,
    payments,
    addCustomer,
    updateCustomer,
    addPayment,
    business,
  } = useDairy();

  const [addOpen, setAddOpen] = useState(false);
  const [ledgerCust, setLedgerCust] = useState<Customer | null>(null);
  const [payCust, setPayCust] = useState<Customer | null>(null);
  const [payAmt, setPayAmt] = useState('');
  const [payMode, setPayMode] = useState<'Cash' | 'UPI' | 'Bank'>('UPI');
  const [waPreviewCust, setWaPreviewCust] = useState<Customer | null>(null);

  const [form, setForm] = useState({
    name: '',
    mobile: '',
    address: '',
    route: 'Route A — Town Center',
    category: 'Household' as Customer['category'],
    preferredMilk: 'Cow' as MilkType,
    preferredShift: 'Morning' as Customer['preferredShift'],
    dailyQtyL: 2,
    customRatePerL: '',
  });

  const filtered = useMemo(
    () => customers.filter((c) => selectedBranchId === 'ALL' || c.branchId === selectedBranchId),
    [customers, selectedBranchId]
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    addCustomer({
      name: form.name,
      mobile: form.mobile,
      address: form.address,
      route: form.route,
      category: form.category,
      preferredMilk: form.preferredMilk,
      preferredShift: form.preferredShift,
      dailyQtyL: Number(form.dailyQtyL) || 1,
      subscriptionActive: true,
      customRatePerL: form.customRatePerL ? Number(form.customRatePerL) : undefined,
      pendingDues: 0,
      branchId: selectedBranchId === 'ALL' ? branches[0]?.id || 'br-1' : selectedBranchId,
    });
    setAddOpen(false);
    setForm({ ...form, name: '', mobile: '', address: '', customRatePerL: '' });
  };

  const handleCollectDue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payCust) return;
    const amt = Number(payAmt);
    if (!amt || amt <= 0) return;
    addPayment({
      partyType: 'Customer',
      partyId: payCust.id,
      partyName: payCust.name,
      date: TODAY,
      direction: 'Inflow',
      amount: amt,
      mode: payMode,
      paymentType: amt >= payCust.pendingDues ? 'Settlement' : 'Partial',
      reference: `CUS-REC-${Date.now().toString().slice(-4)}`,
      branchId: payCust.branchId,
    });
    setPayCust(null);
    setPayAmt('');
  };

  const buildWaMessage = (c: Customer) =>
    `Namaste ${c.name}, this is ${business.name}. Your monthly dairy subscription (${c.dailyQtyL}L/day ${c.preferredMilk} milk) has pending dues of ${formatINR(c.pendingDues)}. Thank you!`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Customer Directory ({filtered.length})</span>
        <button
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800"
        >
          <UserPlus className="h-4 w-4" />
          Add Customer
        </button>
      </div>

      <Card>
        <DataTable
          data={filtered}
          searchKeys={(c) => `${c.code} ${c.name} ${c.mobile} ${c.route} ${c.category}`}
          searchPlaceholder="Search customer ID, name, mobile, or route..."
          exportConfig={{
            filename: 'customers',
            title: 'Customers Directory',
            headers: ['Code', 'Name', 'Mobile', 'Category', 'Route', 'Daily Qty (L)', 'Pending Dues'],
            getRows: (rows) =>
              rows.map((r) => [r.code, r.name, r.mobile, r.category, r.route, r.dailyQtyL, r.pendingDues]),
          }}
          columns={[
            {
              key: 'code',
              label: 'Customer ID',
              render: (c) => (
                <div>
                  <span className="font-mono text-xs font-bold text-green-700 dark:text-emerald-400">{c.code}</span>
                  <p className="text-[11px] text-slate-400">{c.category}</p>
                </div>
              ),
            },
            {
              key: 'name',
              label: 'Customer & Route',
              render: (c) => (
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{c.name}</p>
                  <p className="text-xs text-slate-500">
                    {c.mobile} • {c.route}
                  </p>
                </div>
              ),
            },
            {
              key: 'pref',
              label: 'Daily Subscription',
              render: (c) => (
                <div className="text-xs">
                  <span className="font-semibold">
                    {c.dailyQtyL} L/day • {c.preferredMilk}
                  </span>
                  <p className="text-slate-400">
                    {c.preferredShift} {c.customRatePerL ? `• Custom ₹${c.customRatePerL}/L` : ''}
                  </p>
                </div>
              ),
            },
            {
              key: 'sub',
              label: 'Status',
              render: (c) => (
                <Badge variant={c.subscriptionActive ? 'green' : 'amber'}>
                  {c.subscriptionActive ? 'Active Sub' : 'Paused'}
                </Badge>
              ),
            },
            {
              key: 'dues',
              label: 'Pending Dues',
              align: 'right',
              render: (c) => (
                <span className={`font-bold ${c.pendingDues > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600'}`}>
                  {formatINR(c.pendingDues)}
                </span>
              ),
            },
            {
              key: 'actions',
              label: 'Actions',
              align: 'right',
              render: (c) => (
                <div className="flex items-center justify-end gap-1">
                  <button
                    onClick={() =>
                      updateCustomer(c.id, { subscriptionActive: !c.subscriptionActive })
                    }
                    title={c.subscriptionActive ? 'Pause Subscription' : 'Resume Subscription'}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    {c.subscriptionActive ? <PauseCircle className="h-4 w-4 text-amber-600" /> : <PlayCircle className="h-4 w-4 text-green-600" />}
                  </button>
                  <button
                    onClick={() => setWaPreviewCust(c)}
                    title="Prepare WhatsApp Bill Share Link"
                    className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950"
                  >
                    <MessageCircle className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => {
                      setPayCust(c);
                      setPayAmt(String(c.pendingDues || 500));
                    }}
                    title="Collect Payment"
                    className="rounded-lg p-1.5 text-green-700 hover:bg-green-50 dark:text-emerald-400 dark:hover:bg-emerald-950"
                  >
                    <Wallet className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setLedgerCust(c)}
                    title="Customer Ledger"
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <FileText className="h-4 w-4" />
                  </button>
                </div>
              ),
            },
          ]}
        />
      </Card>

      {/* Add Customer Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add New Customer / Subscriber">
        <form onSubmit={handleAdd} className="grid gap-3.5 sm:grid-cols-2">
          <div>
            <label className="text-xs font-medium text-slate-500">Customer Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Mobile Number *</label>
            <input
              required
              value={form.mobile}
              onChange={(e) => setForm({ ...form, mobile: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-slate-500">Address *</label>
            <input
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value as Customer['category'] })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option>Household</option>
              <option>Hotel / Cafe</option>
              <option>Sweet Shop</option>
              <option>Wholesale</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Delivery Route</label>
            <input
              value={form.route}
              onChange={(e) => setForm({ ...form, route: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Preferred Milk</label>
            <select
              value={form.preferredMilk}
              onChange={(e) => setForm({ ...form, preferredMilk: e.target.value as MilkType })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option>Cow</option>
              <option>Buffalo</option>
              <option>Mixed</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Daily Qty (L)</label>
            <input
              type="number"
              step="0.5"
              value={form.dailyQtyL}
              onChange={(e) => setForm({ ...form, dailyQtyL: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold">
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-green-700 px-5 py-2 text-xs font-semibold text-white hover:bg-green-800">
              Save Customer
            </button>
          </div>
        </form>
      </Modal>

      {/* Collect Due Modal */}
      <Modal
        open={!!payCust}
        onClose={() => setPayCust(null)}
        title={payCust ? `Receive Payment — ${payCust.name}` : ''}
        maxWidth="max-w-md"
      >
        {payCust && (
          <form onSubmit={handleCollectDue} className="space-y-4">
            <div className="rounded-xl bg-rose-50 p-3 text-xs text-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
              Outstanding Dues: <strong>{formatINR(payCust.pendingDues)}</strong>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Amount Received (₹)</label>
              <input
                type="number"
                required
                min="1"
                value={payAmt}
                onChange={(e) => setPayAmt(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Payment Mode</label>
              <select
                value={payMode}
                onChange={(e) => setPayMode(e.target.value as 'Cash' | 'UPI' | 'Bank')}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="UPI">UPI</option>
                <option value="Cash">Cash</option>
                <option value="Bank">Bank Transfer</option>
              </select>
            </div>
            <button type="submit" className="w-full rounded-xl bg-green-700 py-2.5 text-xs font-semibold text-white hover:bg-green-800">
              Record Receipt
            </button>
          </form>
        )}
      </Modal>

      {/* Customer Ledger Modal */}
      <Modal
        open={!!ledgerCust}
        onClose={() => setLedgerCust(null)}
        title={ledgerCust ? `Customer Ledger — ${ledgerCust.name}` : ''}
        maxWidth="max-w-xl"
      >
        {ledgerCust && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
              <div>
                <p className="text-slate-400">Address / Route</p>
                <p className="font-semibold">{ledgerCust.address} ({ledgerCust.route})</p>
              </div>
              <div>
                <p className="text-slate-400">Pending Dues</p>
                <p className="font-bold text-rose-600">{formatINR(ledgerCust.pendingDues)}</p>
              </div>
            </div>
            <div>
              <p className="mb-1.5 font-bold uppercase text-slate-400">Invoices & Receipts</p>
              {posInvoices
                .filter((i) => i.customerId === ledgerCust.id)
                .map((i) => (
                  <div key={i.id} className="flex justify-between border-b border-slate-100 py-2 dark:border-slate-800">
                    <span>
                      <strong className="font-mono">{i.invoiceNo}</strong> • {i.dateTime}
                    </span>
                    <span className="font-semibold">{formatINR(i.grandTotal)}</span>
                  </div>
                ))}
              {payments
                .filter((p) => p.partyType === 'Customer' && p.partyId === ledgerCust.id)
                .map((p) => (
                  <div key={p.id} className="flex justify-between border-b border-slate-100 py-2 text-emerald-700 dark:border-slate-800">
                    <span>
                      <strong className="font-mono">{p.voucherNo}</strong> • Payment ({p.mode})
                    </span>
                    <span className="font-bold">- {formatINR(p.amount)}</span>
                  </div>
                ))}
            </div>
          </div>
        )}
      </Modal>

      {/* WhatsApp Share Link Modal (Honest link generator) */}
      <Modal
        open={!!waPreviewCust}
        onClose={() => setWaPreviewCust(null)}
        title="WhatsApp Bill & Reminder Share Link"
        subtitle="Generates an official wa.me share link to open in WhatsApp"
        maxWidth="max-w-md"
      >
        {waPreviewCust && (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-slate-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-slate-200">
              {buildWaMessage(waPreviewCust)}
            </div>
            <p className="text-[11px] text-slate-500">
              Note: Clicking below opens a WhatsApp share link (`wa.me`) so you can send the message directly from your WhatsApp account.
            </p>
            <a
              href={`https://wa.me/91${waPreviewCust.mobile}?text=${encodeURIComponent(buildWaMessage(waPreviewCust))}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <ExternalLink className="h-4 w-4" />
              Open WhatsApp Share Link
            </a>
          </div>
        )}
      </Modal>
    </div>
  );
};
