import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { PageHeader, PageBody, Card, SkeletonRow } from '@/components/ui-kit';

export default function StoreInventory() {
  const [storeId, setStoreId] = useState('');
  const [search, setSearch] = useState('');
  const { data: stores } = useQuery({
    queryKey: ['stores'],
    queryFn: async () => (await api.get('/inventory/stores')).data.items,
  });
  useEffect(() => {
    if (stores?.length && !storeId) setStoreId(stores[0].id);
  }, [stores, storeId]);

  const { data, isLoading } = useQuery({
    enabled: !!storeId,
    queryKey: ['store-stock', storeId, search],
    queryFn: async () => (await api.get('/inventory/store-stock', { params: { storeId, search, limit: 100 } })).data,
  });

  return (
    <>
      <PageHeader kicker="Stores" title="Store Inventory" subtitle="Per-store stock holdings for every SKU." />
      <PageBody>
        <Card className="overflow-hidden">
          <div className="p-3 border-b border-zinc-200 flex items-center gap-3 flex-wrap">
            <select value={storeId} onChange={(e) => setStoreId(e.target.value)}
              className="h-9 px-3 rounded-md border border-zinc-200 text-sm bg-white">
              {stores?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <input value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Search product…"
              className="h-9 px-3 rounded-md border border-zinc-200 text-sm w-64 focus:outline-none focus:border-zinc-950 focus:ring-1 focus:ring-zinc-950" />
            <div className="ml-auto text-xs text-zinc-500">{data ? `${data.total} SKUs` : ''}</div>
          </div>
          <div className="overflow-x-auto">
            <table className="swiss-table w-full">
              <thead>
                <tr>
                  <th>Product</th><th>SKU</th><th>Category</th>
                  <th className="text-right">Quantity</th>
                </tr>
              </thead>
              <tbody>
                {isLoading && Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} cols={4} />)}
                {data?.items.map((r) => (
                  <tr key={r.id}>
                    <td className="font-medium text-zinc-900">{r.product?.name}</td>
                    <td className="mono text-[11px]">{r.product?.sku}</td>
                    <td>{r.product?.category?.name}</td>
                    <td className="text-right mono font-medium">{r.quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </PageBody>
    </>
  );
}
