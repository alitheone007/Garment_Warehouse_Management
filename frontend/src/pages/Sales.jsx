import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '@/lib/api';
import { PageHeader, PageBody, Card, SkeletonRow, inr } from '@/components/ui-kit';

export default function Sales() {
  const { data, isLoading } = useQuery({
    queryKey: ['sales'],
    queryFn: async () => (await api.get('/sales', { params: { limit: 50 } })).data,
  });

  return (
    <>
      <PageHeader kicker="Revenue" title="Sales" subtitle="All invoices across stores." />
      <PageBody>
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="swiss-table w-full">
              <thead>
                <tr>
                  <th>Invoice</th><th>Store</th><th>Cashier</th>
                  <th className="text-right">Items</th>
                  <th className="text-right">Subtotal</th>
                  <th className="text-right">Total</th>
                  <th>Payment</th><th>Date</th><th></th>
                </tr>
              </thead>
              <tbody>
                {isLoading && Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} cols={9} />)}
                {data?.items.map((s) => (
                  <tr key={s.id}>
                    <td className="mono text-[11px] font-medium">{s.invoiceNo}</td>
                    <td>{s.store?.name}</td>
                    <td>{s.cashier?.name}</td>
                    <td className="text-right mono">{s._count?.items}</td>
                    <td className="text-right mono">{inr(s.subtotal)}</td>
                    <td className="text-right font-medium">{inr(s.total)}</td>
                    <td><span className="text-[11px] mono uppercase">{s.paymentMode}</span></td>
                    <td className="text-zinc-500">{new Date(s.createdAt).toLocaleDateString()}</td>
                    <td><Link to={`/sales/${s.id}`} className="underline text-xs font-medium">View →</Link></td>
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
