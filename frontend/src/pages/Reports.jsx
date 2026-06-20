import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { PageHeader, PageBody, Card, inr } from '@/components/ui-kit';
import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from 'recharts';

const TABS = [
  { id: 'valuation', label: 'Inventory Valuation', endpoint: '/reports/inventory-valuation' },
  { id: 'sales-store', label: 'Sales by Store', endpoint: '/reports/sales-by-store' },
  { id: 'sales-product', label: 'Sales by Product', endpoint: '/reports/sales-by-product' },
  { id: 'low-stock', label: 'Low Stock', endpoint: '/reports/low-stock' },
  { id: 'dead-stock', label: 'Dead Stock', endpoint: '/reports/dead-stock' },
  { id: 'purchases', label: 'Purchase Analysis', endpoint: '/reports/purchase-analysis' },
];

export default function Reports() {
  const [tab, setTab] = useState('valuation');
  const current = TABS.find(t => t.id === tab);
  const { data, isLoading } = useQuery({
    queryKey: ['report', tab],
    queryFn: async () => (await api.get(current.endpoint)).data,
  });

  return (
    <>
      <PageHeader kicker="Analytics" title="Reports" subtitle="Slice operations data across inventory, sales and purchases." />
      <PageBody>
        <div className="border-b border-zinc-200 mb-5 flex flex-wrap gap-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              data-testid={`report-tab-${t.id}`}
              className={`px-3 h-9 text-sm font-medium border-b-2 -mb-px transition-colors ${
                tab === t.id ? 'border-zinc-950 text-zinc-950' : 'border-transparent text-zinc-500 hover:text-zinc-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {isLoading && <div className="text-sm text-zinc-500">Loading report…</div>}

        {tab === 'valuation' && data && (
          <>
            <Card className="p-5 mb-4">
              <div className="text-[10px] uppercase tracking-[0.18em] font-semibold text-zinc-500 mb-3">Cost vs Retail by category</div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.items} margin={{ left: -10, right: 8, top: 8, bottom: 0 }}>
                    <CartesianGrid stroke="#f4f4f5" vertical={false} />
                    <XAxis dataKey="category" stroke="#a1a1aa" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                    <YAxis stroke="#a1a1aa" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={{ borderRadius: 6, border: '1px solid #e4e4e7', fontSize: 12 }} />
                    <Bar dataKey="costValue" fill="#18181b" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="retailValue" fill="#a1a1aa" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <ReportTable data={data?.items} columns={[
              { key: 'category', label: 'Category' },
              { key: 'products', label: 'Products', align: 'right' },
              { key: 'units', label: 'Units', align: 'right' },
              { key: 'costValue', label: 'Cost Value', align: 'right', render: (r) => inr(r.costValue) },
              { key: 'retailValue', label: 'Retail Value', align: 'right', render: (r) => inr(r.retailValue) },
            ]} />
          </>
        )}

        {tab === 'sales-store' && (
          <ReportTable data={data?.items} columns={[
            { key: 'name', label: 'Store' }, { key: 'code', label: 'Code' }, { key: 'city', label: 'City' },
            { key: 'transactions', label: 'Txns', align: 'right' },
            { key: 'discount', label: 'Discount', align: 'right', render: (r) => inr(r.discount) },
            { key: 'revenue', label: 'Revenue', align: 'right', render: (r) => inr(r.revenue) },
          ]} />
        )}

        {tab === 'sales-product' && (
          <ReportTable data={data?.items} columns={[
            { key: 'name', label: 'Product' },
            { key: 'sku', label: 'SKU', render: (r) => <span className="mono text-[11px]">{r.sku}</span> },
            { key: 'brand', label: 'Brand', render: (r) => r.brand?.name },
            { key: 'category', label: 'Category', render: (r) => r.category?.name },
            { key: 'qty', label: 'Units sold', align: 'right' },
            { key: 'revenue', label: 'Revenue', align: 'right', render: (r) => inr(r.revenue) },
          ]} />
        )}

        {tab === 'low-stock' && (
          <ReportTable data={data?.items} columns={[
            { key: 'name', label: 'Product' },
            { key: 'sku', label: 'SKU', render: (r) => <span className="mono text-[11px]">{r.sku}</span> },
            { key: 'brand', label: 'Brand' }, { key: 'category', label: 'Category' },
            { key: 'quantity', label: 'On hand', align: 'right' },
            { key: 'reorderLevel', label: 'Reorder lvl', align: 'right' },
          ]} />
        )}

        {tab === 'dead-stock' && (
          <ReportTable data={data?.items} columns={[
            { key: 'name', label: 'Product' },
            { key: 'sku', label: 'SKU', render: (r) => <span className="mono text-[11px]">{r.sku}</span> },
            { key: 'brand', label: 'Brand' }, { key: 'category', label: 'Category' },
            { key: 'quantity', label: 'Stuck units', align: 'right' },
            { key: 'costPrice', label: 'Cost (each)', align: 'right', render: (r) => inr(r.costPrice) },
          ]} />
        )}

        {tab === 'purchases' && (
          <ReportTable data={data?.items} columns={[
            { key: 'name', label: 'Supplier' }, { key: 'city', label: 'City' },
            { key: 'orders', label: 'Orders', align: 'right' },
            { key: 'totalSpend', label: 'Total spend', align: 'right', render: (r) => inr(r.totalSpend) },
          ]} />
        )}
      </PageBody>
    </>
  );
}

function ReportTable({ data, columns }) {
  if (!data) return null;
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="swiss-table w-full">
          <thead><tr>{columns.map((c) => <th key={c.key} className={c.align === 'right' ? 'text-right' : ''}>{c.label}</th>)}</tr></thead>
          <tbody>
            {data.length === 0 && <tr><td colSpan={columns.length} className="text-center text-sm text-zinc-500 py-8">No data</td></tr>}
            {data.map((r, i) => (
              <tr key={i}>
                {columns.map((c) => <td key={c.key} className={c.align === 'right' ? 'text-right mono' : ''}>{c.render ? c.render(r) : r[c.key] ?? '—'}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
