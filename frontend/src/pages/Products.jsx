import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { PageHeader, PageBody, Card, SkeletonRow, inr, StatusBadge } from '@/components/ui-kit';
import { TID } from '@/lib/testIds';
import { Search, Package, Plus } from 'lucide-react';

export default function Products() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const { data, isLoading } = useQuery({
    queryKey: ['products', search, page],
    queryFn: async () => (await api.get('/products', { params: { search, page, limit: 20 } })).data,
  });

  return (
    <>
      <PageHeader
        kicker="Catalog"
        title="Products"
        subtitle="Manage SKUs, barcodes, pricing and inventory thresholds."
        action={
          <button data-testid={TID.productsAddBtn}
            className="h-10 px-4 rounded-md bg-zinc-950 text-white text-sm font-medium hover:bg-zinc-800 inline-flex items-center gap-2">
            <Plus size={16} /> Add product
          </button>
        }
      />
      <PageBody>
        <Card className="overflow-hidden">
          <div className="p-3 border-b border-zinc-200 flex items-center gap-3">
            <div className="relative flex-1 max-w-md">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                data-testid={TID.productsSearch}
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search by name, SKU, barcode…"
                className="w-full h-9 pl-9 pr-3 rounded-md border border-zinc-200 text-sm bg-white focus:outline-none focus:border-zinc-950 focus:ring-1 focus:ring-zinc-950"
              />
            </div>
            <div className="text-xs text-zinc-500">{data ? `${data.total} products` : ''}</div>
          </div>

          <div className="overflow-x-auto">
            <table className="swiss-table w-full" data-testid={TID.productsTable}>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU / Barcode</th>
                  <th>Category</th>
                  <th>Brand</th>
                  <th className="text-right">Cost</th>
                  <th className="text-right">Selling</th>
                  <th className="text-right">Stock</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {isLoading && Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} cols={8} />)}
                {data?.items.map((p) => (
                  <tr key={p.id} data-testid={TID.productRow(p.id)}>
                    <td>
                      <div className="flex items-center gap-3">
                        {p.imageUrl ? (
                          <img src={p.imageUrl} alt="" className="size-9 rounded object-cover border border-zinc-200" />
                        ) : (
                          <div className="size-9 rounded border border-zinc-200 bg-zinc-50 flex items-center justify-center">
                            <Package size={14} className="text-zinc-400" />
                          </div>
                        )}
                        <div>
                          <div className="font-medium text-zinc-900">{p.name}</div>
                          <div className="text-[11px] text-zinc-500">{p.color} · {p.size} · {p.gender}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="mono text-[11px] text-zinc-700">{p.sku}</div>
                      <div className="mono text-[11px] text-zinc-400">{p.barcode}</div>
                    </td>
                    <td>{p.category?.name}</td>
                    <td>{p.brand?.name}</td>
                    <td className="text-right">{inr(p.costPrice)}</td>
                    <td className="text-right font-medium">{inr(p.sellingPrice)}</td>
                    <td className="text-right mono">{p.warehouseStock?.quantity ?? 0}</td>
                    <td><StatusBadge status={p.active ? 'ACTIVE' : 'INACTIVE'} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {data && (
            <div className="px-4 py-3 border-t border-zinc-200 flex items-center justify-between text-xs text-zinc-500">
              <div>Page {page} of {Math.ceil(data.total / 20) || 1}</div>
              <div className="flex gap-2">
                <button disabled={page === 1} onClick={() => setPage((p) => p - 1)}
                  className="h-8 px-3 rounded border border-zinc-200 text-sm disabled:opacity-50 hover:bg-zinc-50">Prev</button>
                <button disabled={data.items.length < 20} onClick={() => setPage((p) => p + 1)}
                  className="h-8 px-3 rounded border border-zinc-200 text-sm disabled:opacity-50 hover:bg-zinc-50">Next</button>
              </div>
            </div>
          )}
        </Card>
      </PageBody>
    </>
  );
}
