import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  Calendar,
  Clock,
  Crown,
  Droplets,
  IndianRupee,
  Milk,
  Package,
  PackageCheck,
  ShoppingBag,
  ShoppingCart,
  Table2,
  TrendingUp,
  Truck,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { useDairy } from '../context/DairyContext';
import { Badge, Card, StatCard, formatINR } from '../components/ui/Common';
import { DonutBreakdown, GroupedBarChart, SmoothAreaChart } from '../components/ui/Charts';
import { MONTHLY_REVENUE_CHART, TODAY, WEEKLY_COLLECTION_CHART, YESTERDAY } from '../data/mockData';

type DateRangeKey = 'Today' | 'Yesterday' | 'This Week' | 'This Month' | 'Custom';

export const DashboardPage: React.FC = () => {
  const {
    roleView,
    selectedBranchId,
    activeCompany,
    branches,
    managers,
    collections,
    purchases,
    posInvoices,
    deliveries,
    farmers,
    customers,
    products,
    expenses,
    tenants,
    auditLogs,
    openModule,
  } = useDairy();

  const [dateFilter, setDateFilter] = useState<DateRangeKey>('Today');
  const [customStart, setCustomStart] = useState(YESTERDAY);
  const [customEnd, setCustomEnd] = useState(TODAY);

  const metrics = useMemo(() => {
    const branchMatch = (bId: string) => selectedBranchId === 'ALL' || bId === selectedBranchId;
    const dateMatch = (dateStr: string) => {
      const d = dateStr.slice(0, 10);
      if (dateFilter === 'Today') return d === TODAY;
      if (dateFilter === 'Yesterday') return d === YESTERDAY;
      if (dateFilter === 'Custom') return d >= customStart && d <= customEnd;
      return true;
    };

    const cols = collections.filter((c) => branchMatch(c.branchId) && dateMatch(c.date));
    const purs = purchases.filter((p) => branchMatch(p.branchId) && dateMatch(p.date));
    const invs = posInvoices.filter((i) => branchMatch(i.branchId) && i.status !== 'Returned' && dateMatch(i.dateTime));
    const dels = deliveries.filter((d) => branchMatch(d.branchId) && dateMatch(d.date));
    const exps = expenses.filter((e) => branchMatch(e.branchId) && dateMatch(e.date));
    const activeBranches = branches.filter((b) => branchMatch(b.id));

    const collectedL = cols.reduce((s, c) => s + c.quantityL, 0);
    const cowCollectedL = cols.filter((c) => c.milkType === 'Cow').reduce((s, c) => s + c.quantityL, 0);
    const bufCollectedL = cols.filter((c) => c.milkType === 'Buffalo').reduce((s, c) => s + c.quantityL, 0);
    const purchasedL = purs.reduce((s, p) => s + p.quantityL, 0);
    const deliveredMilkL = dels.reduce((s, d) => s + d.deliveredQtyL, 0);
    const posMilkL = invs.reduce(
      (s, i) => s + i.items.filter((it) => it.name.toLowerCase().includes('milk')).reduce((x, it) => x + it.qty, 0),
      0
    );
    const soldMilkL = deliveredMilkL + posMilkL;
    const remainingMilkL = activeBranches.reduce(
      (s, b) => s + b.rawCowMilkL + b.rawBuffaloMilkL + b.processedMilkL,
      0
    );

    const totalSalesAmt = invs.reduce((s, i) => s + i.grandTotal, 0) + dels.reduce((s, d) => s + d.amount, 0);
    const totalPurchaseAmt = cols.reduce((s, c) => s + c.totalAmount, 0) + purs.reduce((s, p) => s + p.totalAmount, 0);
    const totalExpenseAmt = exps.reduce((s, e) => s + e.amount, 0);
    const profit = totalSalesAmt - (totalPurchaseAmt * 0.62 + totalExpenseAmt);

    const pendingCustomerDues = customers
      .filter((c) => branchMatch(c.branchId))
      .reduce((s, c) => s + c.pendingDues, 0);
    const pendingFarmerPay = farmers
      .filter((f) => branchMatch(f.branchId))
      .reduce((s, f) => s + f.pendingBalance, 0);

    const branchProducts = products.filter((p) => branchMatch(p.branchId));
    const lowStockCount = branchProducts.filter((p) => p.stockQty <= p.minStockAlert).length;
    const expiringCount = branchProducts.filter((p) => {
      const diff = (new Date(p.expiryDate).getTime() - new Date(TODAY).getTime()) / 86400000;
      return diff <= 5;
    }).length;

    return {
      collectedL,
      cowCollectedL,
      bufCollectedL,
      purchasedL,
      soldMilkL,
      remainingMilkL,
      totalFarmers: farmers.filter((f) => branchMatch(f.branchId)).length,
      totalCustomers: customers.filter((c) => branchMatch(c.branchId)).length,
      totalSalesAmt,
      totalPurchaseAmt,
      totalExpenseAmt,
      profit,
      pendingCustomerDues,
      pendingFarmerPay,
      lowStockCount,
      expiringCount,
      pendingDeliveries: dels.filter((d) => d.status === 'Pending' || d.status === 'Partial').length,
      recentCollections: cols.slice(0, 5),
    };
  }, [selectedBranchId, dateFilter, customStart, customEnd, collections, purchases, posInvoices, deliveries, expenses, branches, farmers, customers, products]);

  // 1. SUPER ADMIN DASHBOARD
  if (roleView === 'superadmin') {
    const mrr = tenants.reduce((s, t) => s + t.monthlyRevenueFee, 0);
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-slate-200/80 pb-3.5 dark:border-slate-800">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Super Admin Overview</h1>
          <button
            onClick={() => openModule('superadmin', 'tenants')}
            className="rounded-xl bg-green-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-green-800"
          >
            View All Dairies
          </button>
        </div>

        <section className="space-y-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Platform Summary</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total Dairies" value={tenants.length} icon={<Building2 className="h-5 w-5" />} />
            <StatCard label="Monthly Income" value={formatINR(mrr)} accent="emerald" icon={<Crown className="h-5 w-5" />} />
            <StatCard
              label="Total Branches"
              value={tenants.reduce((s, t) => s + t.branchesCount, 0)}
              accent="sky"
              icon={<Building2 className="h-5 w-5" />}
            />
            <StatCard
              label="Expiring / Trial"
              value={tenants.filter((t) => t.status === 'Expiring Soon').length}
              accent="amber"
              icon={<AlertTriangle className="h-5 w-5" />}
            />
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <Card title="Monthly Plan Income (₹)">
            <SmoothAreaChart
              data={MONTHLY_REVENUE_CHART.map((m) => ({ label: m.label, value: Math.round(m.revenue * 0.04) }))}
              color="#15803d"
              unitPrefix="₹"
            />
          </Card>
          <Card title="Recent Activity">
            <div className="space-y-2">
              {auditLogs.slice(0, 5).map((a) => (
                <div key={a.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-2.5 text-xs dark:border-slate-800">
                  <span className="font-medium">
                    <strong className="text-green-700 dark:text-emerald-400">[{a.module}]</strong> {a.action}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">{a.timestamp}</span>
                </div>
              ))}
            </div>
          </Card>
        </section>
      </div>
    );
  }

  // 2. OPERATOR / STAFF DESK VIEW
  if (roleView === 'user') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-slate-200/80 pb-3.5 dark:border-slate-800">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Staff Daily Work</h1>
          <Badge variant="green">Shift Active</Badge>
        </div>

        <section className="space-y-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Daily Tasks</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <button
              onClick={() => openModule('procurement', 'collection')}
              className="flex items-center justify-between rounded-2xl border border-green-200 bg-green-700 p-5 text-left text-white shadow-sm hover:bg-green-800"
            >
              <div>
                <p className="text-xs text-emerald-100">Milk Entry</p>
                <p className="mt-1 text-lg font-bold">Add Milk Collection</p>
              </div>
              <Droplets className="h-7 w-7 text-emerald-200" />
            </button>
            <button
              onClick={() => openModule('sales', 'pos')}
              className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-xs hover:border-green-600 dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <p className="text-xs text-slate-400">Shop Counter</p>
                <p className="mt-1 text-lg font-bold">Make Bill (POS)</p>
              </div>
              <ShoppingCart className="h-7 w-7 text-green-700 dark:text-emerald-400" />
            </button>
            <button
              onClick={() => openModule('sales', 'delivery')}
              className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-xs hover:border-green-600 dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <p className="text-xs text-slate-400">Home Delivery</p>
                <p className="mt-1 text-lg font-bold">Delivery List ({metrics.pendingDeliveries})</p>
              </div>
              <Truck className="h-7 w-7 text-green-700 dark:text-emerald-400" />
            </button>
          </div>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Today Summary</h2>
          <div className="grid gap-4 sm:grid-cols-4">
            <StatCard label="Collected Today" value={`${metrics.collectedL.toFixed(1)} L`} icon={<Droplets className="h-5 w-5" />} />
            <StatCard label="POS + Route Sales" value={formatINR(metrics.totalSalesAmt)} accent="emerald" icon={<IndianRupee className="h-5 w-5" />} />
            <StatCard label="Pending Deliveries" value={metrics.pendingDeliveries} accent="amber" icon={<Truck className="h-5 w-5" />} />
            <StatCard label="Low-Stock Items" value={metrics.lowStockCount} accent="rose" icon={<Package className="h-5 w-5" />} onClick={() => openModule('inventory_plant', 'inventory')} />
          </div>
        </section>
      </div>
    );
  }

  // 3. DAIRY ADMIN & BRANCH MANAGER DASHBOARD (SECTION-WISE)
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-3.5 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            {roleView === 'manager' ? 'Manager Dashboard' : 'Dairy Dashboard'}
          </h1>
          <Badge variant="green">{dateFilter}</Badge>
          {roleView === 'admin' && (
            <>
              <Badge variant="blue">{activeCompany.name}</Badge>
              <button
                onClick={() => openModule('company_onboard', 'companies')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-green-700 bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-800 hover:bg-green-100 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
              >
                <Building2 className="h-3.5 w-3.5" />
                Company Onboard
              </button>
              <button
                onClick={() => openModule('manager_onboard', 'managers')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-800"
              >
                <UserCog className="h-3.5 w-3.5" />
                Manager Onboard ({managers.length})
              </button>
            </>
          )}
          {roleView === 'manager' && (
            <>
              <button
                onClick={() => openModule('procurement', 'onboard')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-800"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Farmer Onboard
              </button>
              <button
                onClick={() => openModule('procurement', 'rate_sheet')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-green-700 bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-800 hover:bg-green-100 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
              >
                <Table2 className="h-3.5 w-3.5" />
                Milk Rate Sheet
              </button>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
            <Calendar className="ml-2 mr-1 h-3.5 w-3.5 text-green-700 dark:text-emerald-400" />
            {(['Today', 'Yesterday', 'This Week', 'This Month', 'Custom'] as DateRangeKey[]).map((key) => (
              <button
                key={key}
                onClick={() => setDateFilter(key)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  dateFilter === key
                    ? 'bg-green-700 text-white'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {key}
              </button>
            ))}
          </div>
          {dateFilter === 'Custom' && (
            <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs dark:border-slate-800 dark:bg-slate-900">
              <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className="bg-transparent outline-none" />
              <span>-</span>
              <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className="bg-transparent outline-none" />
            </div>
          )}
        </div>
      </div>

      {/* Section 1: Milk Volume */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">1. Milk Summary</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <StatCard label="Milk Collected" value={`${metrics.collectedL.toFixed(1)} L`} icon={<Droplets className="h-5 w-5" />} onClick={() => openModule('procurement', 'collection')} />
          <StatCard label="Cow Milk" value={`${metrics.cowCollectedL.toFixed(1)} L`} accent="emerald" icon={<Milk className="h-5 w-5" />} />
          <StatCard label="Buffalo Milk" value={`${metrics.bufCollectedL.toFixed(1)} L`} accent="sky" icon={<Milk className="h-5 w-5" />} />
          <StatCard label="Milk Purchased" value={`${metrics.purchasedL.toFixed(0)} L`} accent="amber" icon={<ShoppingBag className="h-5 w-5" />} onClick={() => openModule('procurement', 'purchases')} />
          <StatCard label="Milk Sold" value={`${metrics.soldMilkL.toFixed(1)} L`} icon={<Truck className="h-5 w-5" />} onClick={() => openModule('sales', 'delivery')} />
          <StatCard label="Milk Left" value={`${metrics.remainingMilkL.toFixed(0)} L`} accent="emerald" icon={<PackageCheck className="h-5 w-5" />} onClick={() => openModule('inventory_plant', 'inventory')} />
        </div>
      </section>

      {/* Section 2: Financials & Alerts */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">2. Money, Dues & Alerts</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
          <StatCard label="Total Sales" value={formatINR(metrics.totalSalesAmt)} icon={<IndianRupee className="h-5 w-5" />} onClick={() => openModule('sales', 'pos')} />
          <StatCard label="Purchases" value={formatINR(metrics.totalPurchaseAmt)} accent="sky" icon={<Wallet className="h-5 w-5" />} />
          <StatCard label="Expenses" value={formatINR(metrics.totalExpenseAmt)} accent="amber" icon={<TrendingUp className="h-5 w-5" />} onClick={() => openModule('finance_team', 'accounting')} />
          <StatCard label="Today's Profit" value={formatINR(Math.max(0, metrics.profit))} accent="emerald" icon={<IndianRupee className="h-5 w-5" />} />
          <StatCard label="Farmers / Customers" value={`${metrics.totalFarmers} / ${metrics.totalCustomers}`} icon={<Users className="h-5 w-5" />} onClick={() => openModule('procurement', 'farmers')} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Customer Pending" value={formatINR(metrics.pendingCustomerDues)} accent="amber" icon={<UserCheck className="h-5 w-5" />} onClick={() => openModule('sales', 'customers')} />
          <StatCard label="Farmer Pending" value={formatINR(metrics.pendingFarmerPay)} accent="sky" icon={<Users className="h-5 w-5" />} onClick={() => openModule('finance_team', 'accounting')} />
          <StatCard label="Low-Stock Items" value={metrics.lowStockCount} accent="rose" icon={<AlertTriangle className="h-5 w-5" />} onClick={() => openModule('inventory_plant', 'inventory')} />
          <StatCard label="Expiring Soon" value={metrics.expiringCount} accent="rose" icon={<Clock className="h-5 w-5" />} onClick={() => openModule('inventory_plant', 'inventory')} />
        </div>
      </section>

      {/* Section 3: Charts */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">3. Charts</h2>
        <div className="grid gap-5 lg:grid-cols-2">
          <Card title="Daily Collection (Cow vs Buffalo)">
            <GroupedBarChart
              data={WEEKLY_COLLECTION_CHART.map((w) => ({ label: w.label, primary: w.buffalo, secondary: w.cow }))}
              primaryLabel="Buffalo (L)"
              secondaryLabel="Cow (L)"
              primaryColor="#15803d"
              secondaryColor="#6ee7b7"
              unitSuffix=" L"
            />
          </Card>

          <Card title="Weekly Sales vs Expenses">
            <GroupedBarChart
              data={WEEKLY_COLLECTION_CHART.map((w) => ({ label: w.label, primary: w.sales, secondary: w.expenses }))}
              primaryLabel="Sales (₹)"
              secondaryLabel="Expenses (₹)"
              primaryColor="#059669"
              secondaryColor="#f59e0b"
              unitPrefix="₹"
            />
          </Card>

          <Card title="Monthly Revenue">
            <SmoothAreaChart
              data={MONTHLY_REVENUE_CHART.map((m) => ({ label: m.label, value: m.revenue }))}
              color="#15803d"
              unitPrefix="₹"
            />
          </Card>

          <Card title="Cost & Margin Split">
            <DonutBreakdown
              segments={[
                { label: 'Procurement', value: 62, color: '#15803d' },
                { label: 'Packaging & Fuel', value: 14, color: '#0ea5e9' },
                { label: 'Plant & Power', value: 12, color: '#f59e0b' },
                { label: 'Net Margin', value: 12, color: '#34d399' },
              ]}
              centerTitle="Margin"
              centerValue="12.4%"
            />
          </Card>
        </div>
      </section>

      {/* Section 4: Recent Feed */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">4. Today's Milk Entries</h2>
        <Card
          title="Recent Milk Collection"
          action={
            <button
              onClick={() => openModule('procurement', 'collection')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-green-700 hover:underline dark:text-emerald-400"
            >
              Add Milk <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          }
        >
          <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
            <table className="w-full text-left text-sm">
              <thead className="bg-green-700 text-xs font-semibold capitalize tracking-wider text-white dark:bg-emerald-800 dark:text-white">
                <tr>
                  <th className="px-4 py-2.5">Slip</th>
                  <th className="px-4 py-2.5">Farmer</th>
                  <th className="px-4 py-2.5">Shift / Type</th>
                  <th className="px-4 py-2.5 text-right">Qty</th>
                  <th className="px-4 py-2.5 text-right">FAT / SNF</th>
                  <th className="px-4 py-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {metrics.recentCollections.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-2.5 font-mono text-xs font-bold text-green-700 dark:text-emerald-400">{c.receiptNo}</td>
                    <td className="px-4 py-2.5 font-medium">{c.farmerName}</td>
                    <td className="px-4 py-2.5">
                      <Badge variant={c.milkType === 'Buffalo' ? 'blue' : 'green'}>
                        {c.shift} • {c.milkType}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold">{c.quantityL} L</td>
                    <td className="px-4 py-2.5 text-right text-xs">
                      {c.fat}% / {c.snf}%
                    </td>
                    <td className="px-4 py-2.5 text-right font-bold">{formatINR(c.totalAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </section>
    </div>
  );
};
