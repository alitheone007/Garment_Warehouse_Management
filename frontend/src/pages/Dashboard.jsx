import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { PageHeader, PageBody, Card, inr, MotionDiv, fadeIn } from '@/components/ui-kit';
import { TID } from '@/lib/testIds';
import {
  Banknote, AlertTriangle, Truck, Receipt, Package, ShoppingBag, Store, ArrowUpRight,
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid } from 'recharts';

const Kpi = ({ slug, label, value, sub, icon: Icon, delay = 0 }) => (
  <MotionDiv
    {...fadeIn(delay)}
    data-testid={TID.kpi(slug)}
    className="bg-white border border-zinc-200 rounded-md p-5 hover:border-zinc-300 transition-colors group"
  >
    <div className="flex items-start justify-between mb-3">
      <div className="text-[10px] uppercase tracking-[0.18em] font-semibold text-zinc-500">{label}</div>
      <div className="size-8 rounded-md border border-zinc-200 flex items-center justify-center text-zinc-600 group-hover:bg-zinc-950 group-hover:text-white group-hover:border-zinc-950 transition-colors">
        <Icon size={15} strokeWidth={1.75} />
      </div>
    </div>
    <div className="font-[Outfit] text-3xl font-semibold tracking-tight text-zinc-950">{value}</div>
    {sub && <div className="text-xs text-zinc-500 mt-1">{sub}</div>}
  </MotionDiv>
);

export default function Dashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => (await api.get('/reports/dashboard')).data,
  });

  if (isLoading || !data) {
    return (
      <>
        <PageHeader kicker="Overview" title="Operations Dashboard" subtitle="Real-time view of inventory, stores and sales." />
        <PageBody>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-white border border-zinc-200 rounded-md h-28 animate-pulse" />
            ))}
          </div>
        </PageBody>
      </>
    );
  }

  return (
    <>
      <PageHeader
        kicker="Overview"
        title="Operations Dashboard"
        subtitle="Real-time view of inventory, stores, transfers, purchases and sales."
      />
      <PageBody>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Kpi slug="inventory-value" label="Inventory Value" value={inr(data.inventoryValue)} sub="Warehouse cost basis" icon={Banknote} delay={0.0} />
          <Kpi slug="low-stock" label="Low Stock" value={data.lowStock} sub="Below reorder level" icon={AlertTriangle} delay={0.05} />
          <Kpi slug="pending-transfers" label="Pending Transfers" value={data.pendingTransfers} sub="Awaiting receipt" icon={Truck} delay={0.1} />
          <Kpi slug="todays-sales" label="Today's Sales" value={inr(data.todaySales.revenue)} sub={`${data.todaySales.count} transactions`} icon={Receipt} delay={0.15} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
          <Kpi slug="active-products" label="Active Products" value={data.counts.products} icon={Package} delay={0.0} />
          <Kpi slug="active-stores" label="Active Stores" value={data.counts.stores} icon={Store} delay={0.05} />
          <Kpi slug="suppliers" label="Suppliers" value={data.counts.suppliers} icon={Truck} delay={0.1} />
          <Kpi slug="purchases-mtd" label="Purchases (MTD)" value={inr(data.purchasesThisMonth.total)} sub={`${data.purchasesThisMonth.count} POs`} icon={ShoppingBag} delay={0.15} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-6">
          <Card className="lg:col-span-2 p-5" data-testid={TID.chartSales}>
            <div className="flex items-center justify-between mb-1">
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] font-semibold text-zinc-500">Sales trend</div>
                <h3 className="font-[Outfit] text-lg font-medium text-zinc-900 mt-0.5">Last 14 days</h3>
              </div>
              <div className="text-xs text-zinc-500">Revenue (₹)</div>
            </div>
            <div className="h-64 mt-3">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.salesTrend} margin={{ left: -20, right: 8, top: 8, bottom: 0 }}>
                  <CartesianGrid stroke="#f4f4f5" vertical={false} />
                  <XAxis dataKey="date" stroke="#a1a1aa" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                  <YAxis stroke="#a1a1aa" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 6, border: '1px solid #e4e4e7', fontSize: 12 }} />
                  <Line type="monotone" dataKey="revenue" stroke="#18181b" strokeWidth={2} dot={{ r: 3, fill: '#18181b' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="p-5" data-testid={TID.topStores}>
            <div className="text-[10px] uppercase tracking-[0.18em] font-semibold text-zinc-500">Top stores</div>
            <h3 className="font-[Outfit] text-lg font-medium text-zinc-900 mt-0.5 mb-4">Last 30 days</h3>
            <ul className="space-y-3">
              {data.topStores.map((s, i) => (
                <li key={s.id} className="flex items-center gap-3">
                  <div className="size-7 rounded-md border border-zinc-200 flex items-center justify-center text-xs font-semibold text-zinc-700">
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-zinc-900 truncate">{s.name}</div>
                    <div className="text-[11px] text-zinc-500 mono">{s.code} · {s.city}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold text-zinc-900">{inr(s.revenue)}</div>
                    <div className="text-[11px] text-zinc-500">{s.transactions} txns</div>
                  </div>
                </li>
              ))}
              {data.topStores.length === 0 && <li className="text-sm text-zinc-500">No sales yet.</li>}
            </ul>
          </Card>
        </div>

        <div className="mt-6">
          <Card className="p-5" data-testid={TID.topProducts}>
            <div className="flex items-center justify-between mb-1">
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] font-semibold text-zinc-500">Top products</div>
                <h3 className="font-[Outfit] text-lg font-medium text-zinc-900 mt-0.5">Best-sellers (last 30 days)</h3>
              </div>
            </div>
            <div className="h-64 mt-3">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.topProducts.map(p => ({ name: (p.name || '').slice(0, 22) + '…', qty: p.qty, revenue: p.revenue }))}
                          margin={{ left: -10, right: 8, top: 8, bottom: 0 }}>
                  <CartesianGrid stroke="#f4f4f5" vertical={false} />
                  <XAxis dataKey="name" stroke="#a1a1aa" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                  <YAxis stroke="#a1a1aa" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 6, border: '1px solid #e4e4e7', fontSize: 12 }} />
                  <Bar dataKey="qty" fill="#18181b" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      </PageBody>
    </>
  );
}
