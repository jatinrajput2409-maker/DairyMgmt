import React, { useMemo, useState } from 'react';
import {
  Barcode,
  CheckCircle2,
  ExternalLink,
  Minus,
  Plus,
  Printer,
  QrCode,
  RotateCcw,
  Search,
  ShoppingCart,
} from 'lucide-react';
import { useDairy } from '../../context/DairyContext';
import { Badge, Card, Modal, PrintPreviewHeader, formatINR } from '../../components/ui/Common';
import type { DairyProduct, PaymentMode, PosInvoice, PosSaleItem, ProductCategory } from '../../types/erp';

import { TODAY } from '../../data/mockData';

export const PosBillingPage: React.FC = () => {
  const {
    products,
    productCategories,
    centralSettings,
    getEffectivePriceForProduct,
    customers,
    posInvoices,
    selectedBranchId,
    branches,
    business,
    createPosInvoice,
    returnPosInvoice,
    notify,
  } = useDairy();

  const [tab, setTab] = useState<'pos' | 'history'>('pos');
  const [category, setCategory] = useState<'ALL' | ProductCategory>('ALL');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<PosSaleItem[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('WALKIN');
  const [discount, setDiscount] = useState<number>(0);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('UPI');
  const [paidAmountInput, setPaidAmountInput] = useState<string>('');
  const [invoiceModal, setInvoiceModal] = useState<PosInvoice | null>(null);
  const [printFormat, setPrintFormat] = useState<'thermal' | 'a4'>(
    centralSettings.invoice.defaultPrintFormat
  );

  const availableProducts = useMemo(
    () =>
      products.filter((p) => {
        if (p.status === 'Inactive') return false;
        if (selectedBranchId !== 'ALL' && p.branchId !== selectedBranchId) return false;
        if (category !== 'ALL' && p.category !== category) return false;
        if (
          search.trim() &&
          !`${p.name} ${p.sku} ${p.barcode}`.toLowerCase().includes(search.toLowerCase())
        ) {
          return false;
        }
        return true;
      }),
    [products, selectedBranchId, category, search]
  );

  const categories = useMemo(
    () => [
      'ALL',
      ...productCategories.filter((c) => c.active).map((c) => c.name),
    ],
    [productCategories]
  );

  const addToCart = (prod: DairyProduct) => {
    if (prod.stockQty <= 0) {
      notify('Out of Stock', `${prod.name} has zero stock in inventory.`, 'warning');
      return;
    }
    const effectivePrice = getEffectivePriceForProduct(prod.id, TODAY);
    const effectiveGst = centralSettings.tax.gstEnabled ? prod.gstRate : 0;
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === prod.id);
      if (existing) {
        return prev.map((i) =>
          i.productId === prod.id
            ? { ...i, qty: i.qty + 1, lineTotal: Number(((i.qty + 1) * i.unitPrice).toFixed(2)) }
            : i
        );
      }
      return [
        ...prev,
        {
          productId: prod.id,
          name: prod.name,
          qty: 1,
          unitPrice: effectivePrice,
          gstRate: effectiveGst,
          lineTotal: effectivePrice,
        },
      ];
    });
  };

  const updateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) =>
          i.productId === productId
            ? { ...i, qty: i.qty + delta, lineTotal: Number(((i.qty + delta) * i.unitPrice).toFixed(2)) }
            : i
        )
        .filter((i) => i.qty > 0)
    );
  };

  const summary = useMemo(() => {
    const subtotal = cart.reduce((s, i) => s + i.lineTotal, 0);
    const gstAmount = cart.reduce((s, i) => s + (i.lineTotal * i.gstRate) / 100, 0);
    const grandTotal = Math.max(0, Number((subtotal - discount + gstAmount).toFixed(2)));
    return { subtotal, gstAmount, grandTotal };
  }, [cart, discount]);

  const handleCheckout = () => {
    if (cart.length === 0) {
      notify('Cart Empty', 'Add at least one dairy product before billing.', 'warning');
      return;
    }
    const cust = customers.find((c) => c.id === selectedCustomerId);
    const paid =
      paymentMode === 'Credit'
        ? 0
        : paymentMode === 'Partial'
          ? Math.min(summary.grandTotal, Number(paidAmountInput) || 0)
          : summary.grandTotal;
    const due = Math.max(0, Number((summary.grandTotal - paid).toFixed(2)));

    const inv = createPosInvoice({
      customerId: cust?.id,
      customerName: cust ? cust.name : 'Walk-in Customer',
      customerMobile: cust?.mobile,
      items: cart,
      subtotal: summary.subtotal,
      discount,
      gstAmount: Number(summary.gstAmount.toFixed(2)),
      grandTotal: summary.grandTotal,
      paidAmount: paid,
      dueAmount: due,
      paymentMode,
      status: due > 0 ? 'Partial Due' : 'Completed',
      branchId: selectedBranchId === 'ALL' ? branches[0]?.id || 'br-1' : selectedBranchId,
    });

    setCart([]);
    setDiscount(0);
    setPaidAmountInput('');
    setInvoiceModal(inv);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-400">POS Counter</span>
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            onClick={() => setTab('pos')}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold ${
              tab === 'pos' ? 'bg-green-700 text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            POS Terminal
          </button>
          <button
            onClick={() => setTab('history')}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold ${
              tab === 'history' ? 'bg-green-700 text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Sales History & Returns ({posInvoices.length})
          </button>
        </div>
      </div>

      {tab === 'pos' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Product Picker */}
          <div className="space-y-4 lg:col-span-7 xl:col-span-8">
            <div className="flex flex-wrap gap-2">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && availableProducts.length === 1) {
                      addToCart(availableProducts[0]);
                      setSearch('');
                    }
                  }}
                  placeholder="Search product name, SKU, or scan barcode..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-10 text-sm outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-900"
                />
                <Barcode className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                    category === cat
                      ? 'bg-green-700 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {availableProducts.map((p) => (
                <button
                  key={p.id}
                  onClick={() => addToCart(p)}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-xs transition-all hover:border-green-600 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="green">{p.category}</Badge>
                      <span className={`text-[11px] font-semibold ${p.stockQty <= p.minStockAlert ? 'text-rose-600' : 'text-slate-400'}`}>
                        Stock: {p.stockQty}
                      </span>
                    </div>
                    <p className="mt-2 font-semibold text-slate-900 group-hover:text-green-700 dark:text-white dark:group-hover:text-emerald-400">
                      {p.name}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {p.packSize} • GST {p.gstRate}%
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 dark:border-slate-800">
                    <span className="text-base font-extrabold text-green-700 dark:text-emerald-400">
                      {formatINR(p.sellingPrice)}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-green-50 px-2 py-1 text-[11px] font-bold text-green-800 dark:bg-emerald-950 dark:text-emerald-300">
                      <Plus className="h-3 w-3" /> Add
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Right: Shopping Cart & Checkout */}
          <Card
            title="Current Bill Cart"
            subtitle={`${cart.length} item(s) selected`}
            className="lg:col-span-5 xl:col-span-4 h-fit sticky top-20"
            action={
              cart.length > 0 && (
                <button onClick={() => setCart([])} className="text-xs font-semibold text-rose-600 hover:underline">
                  Clear
                </button>
              )
            }
          >
            <div className="space-y-4">
              <div>
                <label className="text-[11px] font-semibold uppercase text-slate-400">Customer</label>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="WALKIN">Walk-in Cash Customer</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                {cart.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-400 dark:border-slate-800">
                    <ShoppingCart className="mx-auto mb-2 h-6 w-6 opacity-50" />
                    Tap any dairy product card to add to bill
                  </div>
                ) : (
                  cart.map((item) => (
                    <div
                      key={item.productId}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/50"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{item.name}</p>
                        <p className="text-[11px] text-slate-400">
                          {formatINR(item.unitPrice)} • GST {item.gstRate}%
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => updateQty(item.productId, -1)}
                          className="rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-6 text-center font-bold">{item.qty}</span>
                        <button
                          onClick={() => updateQty(item.productId, 1)}
                          className="rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <div className="w-16 text-right font-bold">{formatINR(item.lineTotal)}</div>
                    </div>
                  ))
                )}
              </div>

              {/* Totals & Discount */}
              <div className="space-y-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                <div className="flex justify-between">
                  <span className="text-slate-500">Subtotal</span>
                  <span className="font-semibold">{formatINR(summary.subtotal)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Discount (₹)</span>
                  <input
                    type="number"
                    min="0"
                    value={discount}
                    onChange={(e) => setDiscount(Math.max(0, Number(e.target.value)))}
                    className="w-20 rounded-lg border border-slate-200 px-2 py-1 text-right text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">GST Tax</span>
                  <span className="font-semibold">{formatINR(summary.gstAmount)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-extrabold text-green-700 dark:border-slate-800 dark:text-emerald-400">
                  <span>Grand Total</span>
                  <span>{formatINR(summary.grandTotal)}</span>
                </div>
              </div>

              {/* Payment Methods */}
              <div>
                <label className="text-[11px] font-semibold uppercase text-slate-400">Payment Mode</label>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {(['Cash', 'UPI', 'Bank', 'Online', 'Credit', 'Partial'] as PaymentMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setPaymentMode(mode)}
                      className={`rounded-lg border py-1.5 text-xs font-semibold ${
                        paymentMode === mode
                          ? 'border-green-700 bg-green-700 text-white'
                          : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
                {paymentMode === 'Partial' && (
                  <input
                    type="number"
                    placeholder="Enter Paid Amount (₹)"
                    value={paidAmountInput}
                    onChange={(e) => setPaidAmountInput(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-800"
                  />
                )}
                {paymentMode === 'UPI' && summary.grandTotal > 0 && (
                  <div className="mt-2 flex items-center gap-3 rounded-xl bg-emerald-50 p-2.5 text-[11px] text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200">
                    <QrCode className="h-8 w-8 shrink-0 text-green-700 dark:text-emerald-400" />
                    <div>
                      <p className="font-bold">UPI QR Ready: {formatINR(summary.grandTotal)}</p>
                      <p className="opacity-80">upi://pay?pa=gokuldairy@upi</p>
                    </div>
                  </div>
                )}
              </div>

              <button
                onClick={handleCheckout}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-green-700 py-3 text-sm font-bold text-white shadow-sm hover:bg-green-800"
              >
                <CheckCircle2 className="h-4 w-4" />
                Complete Sale & Print Invoice
              </button>
            </div>
          </Card>
        </div>
      ) : (
        <Card title="POS Sales History & Returns">
          <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
            <table className="w-full text-left text-sm">
              <thead className="bg-green-700 text-xs font-semibold capitalize tracking-wider text-white dark:bg-emerald-800 dark:text-white">
                <tr>
                  <th className="px-4 py-3">Invoice</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3">Mode / Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {posInvoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs font-bold text-green-700 dark:text-emerald-400">{inv.invoiceNo}</span>
                      <p className="text-[11px] text-slate-400">{inv.dateTime}</p>
                    </td>
                    <td className="px-4 py-3 font-medium">{inv.customerName}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{inv.items.length} item(s)</td>
                    <td className="px-4 py-3 text-right font-bold">{formatINR(inv.grandTotal)}</td>
                    <td className="px-4 py-3">
                      <Badge variant={inv.status === 'Completed' ? 'green' : inv.status === 'Returned' ? 'red' : 'amber'}>
                        {inv.paymentMode} • {inv.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => setInvoiceModal(inv)}
                          className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                          title="Print / View Invoice"
                        >
                          <Printer className="h-3.5 w-3.5" />
                        </button>
                        {inv.status !== 'Returned' && (
                          <button
                            onClick={() => returnPosInvoice(inv.id)}
                            className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50 dark:border-rose-900"
                            title="Process Sales Return"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Thermal & A4 Invoice Print Modal */}
      <Modal
        open={!!invoiceModal}
        onClose={() => setInvoiceModal(null)}
        title={invoiceModal ? `Invoice ${invoiceModal.invoiceNo}` : ''}
        maxWidth="max-w-2xl"
      >
        {invoiceModal && (
          <div className="space-y-4">
            <div className="no-print flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                <button
                  onClick={() => setPrintFormat('thermal')}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold ${printFormat === 'thermal' ? 'bg-green-700 text-white' : ''}`}
                >
                  80mm Thermal
                </button>
                <button
                  onClick={() => setPrintFormat('a4')}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold ${printFormat === 'a4' ? 'bg-green-700 text-white' : ''}`}
                >
                  A4 Tax Invoice
                </button>
              </div>
              {invoiceModal.customerMobile && (
                <a
                  href={`https://wa.me/91${invoiceModal.customerMobile}?text=${encodeURIComponent(
                    `Invoice ${invoiceModal.invoiceNo} from ${business.name}: Total ${formatINR(invoiceModal.grandTotal)}, Paid ${formatINR(invoiceModal.paidAmount)}. Thank you!`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  WhatsApp Share Link
                </a>
              )}
            </div>

            <PrintPreviewHeader title={`${printFormat === 'thermal' ? '80mm Thermal' : 'A4'} Invoice Preview`} />

            <div
              className={`mx-auto rounded-xl border border-slate-300 bg-white p-5 text-slate-900 ${
                printFormat === 'thermal' ? 'max-w-[320px] font-mono text-xs border-dashed' : 'w-full text-sm'
              }`}
            >
              <div className="border-b border-slate-200 pb-3 text-center">
                <p className="text-base font-bold">{business.name}</p>
                <p className="text-[11px] text-slate-500">{business.address}</p>
                <p className="text-[11px] text-slate-500">GSTIN: {business.gstNumber}</p>
              </div>
              <div className="mt-3 flex justify-between text-xs">
                <div>
                  <p>
                    <strong>Bill To:</strong> {invoiceModal.customerName}
                  </p>
                  <p className="text-slate-500">{invoiceModal.dateTime}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold">{invoiceModal.invoiceNo}</p>
                  <p className="text-slate-500">Mode: {invoiceModal.paymentMode}</p>
                </div>
              </div>
              <table className="mt-3 w-full border-y border-slate-200 text-xs">
                <thead className="bg-emerald-50 text-emerald-950">
                  <tr className="border-b border-emerald-200 text-left">
                    <th className="px-2 py-1.5">Item</th>
                    <th className="px-2 py-1.5 text-right">Qty</th>
                    <th className="px-2 py-1.5 text-right">Amt</th>
                  </tr>
                </thead>
                <tbody>
                  {invoiceModal.items.map((it) => (
                    <tr key={it.productId}>
                      <td className="py-1.5">{it.name}</td>
                      <td className="py-1.5 text-right">{it.qty}</td>
                      <td className="py-1.5 text-right font-semibold">{formatINR(it.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="mt-3 space-y-1 text-xs">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatINR(invoiceModal.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Discount</span>
                  <span>- {formatINR(invoiceModal.discount)}</span>
                </div>
                <div className="flex justify-between">
                  <span>GST</span>
                  <span>{formatINR(invoiceModal.gstAmount)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-1.5 text-sm font-bold">
                  <span>GRAND TOTAL</span>
                  <span>{formatINR(invoiceModal.grandTotal)}</span>
                </div>
                {invoiceModal.dueAmount > 0 && (
                  <div className="flex justify-between text-rose-600 font-bold">
                    <span>Due Balance</span>
                    <span>{formatINR(invoiceModal.dueAmount)}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
