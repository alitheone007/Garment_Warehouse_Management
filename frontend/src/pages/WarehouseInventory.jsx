import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { PageHeader, PageBody, Card, SkeletonRow, StatusBadge } from '@/components/ui-kit';

export default function WarehouseInventory() {
  const [search, setSearch] = useState('');
  const [lowOnly, setLowOnly] = useState(false);
  const { data, isLoading } = useQuery({
    queryKey: ['warehouse-stock', search, lowOnly],
    queryFn: async () => (await api.get('/inventory/warehouse-stock', { params: { search, lowStock: lowOnly, limit: 100 } })).data,
  });

  return (
    <>
      <PageHeader kicker="Warehouse" title="Warehouse Inventory" subtitle="Stock on hand, damaged units, and reorder alerts." />
      <PageBody>
        <Card className="overflow-hidden">
          <div className="p-3 border-b border-zinc-200 flex items-center gap-3">
            <input value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by product name or SKU…"
              className="h-9 px-3 rounded-md border border-zinc-200 text-sm w-72 focus:outline-none focus:border-zinc-950 focus:ring-1 focus:ring-zinc-950" />
            <label className="flex items-center gap-2 text-sm text-zinc-700">
              <input type="checkbox" checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} />
              Low stock only
            </label>
            <div className="ml-auto text-xs text-zinc-500">{data ? `${data.items.length} rows` : ''}</div>
          </div>

          <div className="overflow-x-auto">
            <table className="swiss-table w-full">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Category</th>
                  <th className="text-right">On Hand</th>
                  <th className="text-right">Damaged</th>
                  <th className="text-right">Reorder Level</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {isLoading && Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} cols={7} />)}
                {data?.items.map((row) => {
                  const isLow = row.quantity <= (row.product?.reorderLevel || 10);
                  return (
                    <tr key={row.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          {row.product?.imageUrl && <img src={row.product.imageUrl} alt="" className="size-8 rounded object-cover border border-zinc-200" />}
                          <div>
                            <div className="font-medium text-zinc-900">{row.product?.name}</div>
                            <div className="text-[11px] text-zinc-500">{row.product?.color} · {row.product?.size}</div>
                          </div>
                        </div>
                      </td>
                      <td className="mono text-[11px]">{row.product?.sku}</td>
                      <td>{row.product?.category?.name}</td>
                      <td className="text-right mono font-medium">{row.quantity}</td>
                      <td className="text-right mono text-rose-600">{row.damagedQty || 0}</td>
                      <td className="text-right mono text-zinc-500">{row.product?.reorderLevel}</td>
                      <td><StatusBadge status={isLow ? 'LOW' : 'ACTIVE'} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </PageBody>
    </>
  );
}
