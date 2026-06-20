import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '@/lib/api';
import { PageHeader, PageBody, Card, SkeletonRow, StatusBadge, inr } from '@/components/ui-kit';

export default function Purchases() {
  const { data, isLoading } = useQuery({
    queryKey: ['purchases'],
    queryFn: async () => (await api.get('/purchases', { params: { limit: 50 } })).data,
  });

  return (
    <>
      <PageHeader kicker="Procurement" title="Purchase Orders" subtitle="Manage POs, goods receipts and supplier spend." />
      <PageBody>
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="swiss-table w-full">
              <thead>
                <tr>
                  <th>PO Code</th><th>Supplier</th><th>Warehouse</th>
                  <th className="text-right">Items</th>
                  <th className="text-right">Total</th>
                  <th>Status</th><th>Date</th><th></th>
                </tr>
              </thead>
              <tbody>
                {isLoading && Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} cols={8} />)}
                {data?.items.map((p) => (
                  <tr key={p.id}>
                    <td className="mono text-[11px] font-medium">{p.code}</td>
                    <td>{p.supplier?.name}</td>
                    <td>{p.warehouse?.name}</td>
                    <td className="text-right mono">{p._count?.items}</td>
                    <td className="text-right font-medium">{inr(p.total)}</td>
                    <td><StatusBadge status={p.status} /></td>
                    <td className="text-zinc-500">{new Date(p.createdAt).toLocaleDateString()}</td>
                    <td><Link to={`/purchases/${p.id}`} className="underline text-xs font-medium">View →</Link></td>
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
