import { useQuery } from '@tanstack/react-query';
import { useParams, Link } from 'react-router-dom';
import { api } from '@/lib/api';
import { PageHeader, PageBody, Card, inr } from '@/components/ui-kit';
import { ArrowLeft, Printer } from 'lucide-react';

export default function SaleDetail() {
  const { id } = useParams();
  const { data, isLoading } = useQuery({
    queryKey: ['sale', id],
    queryFn: async () => (await api.get(`/sales/${id}`)).data,
  });
  if (isLoading || !data) return <PageBody><div className="text-sm text-zinc-500">Loading…</div></PageBody>;
  return (
    <>
      <PageHeader kicker="Invoice" title={data.invoiceNo} subtitle={`${data.store?.name} · ${new Date(data.createdAt).toLocaleString()}`}
        action={
          <div className="flex gap-2">
            <button onClick={() => window.print()} className="h-10 px-4 rounded-md border border-zinc-200 text-sm font-medium hover:bg-zinc-50 inline-flex items-center gap-2"><Printer size={14} /> Print</button>
            <Link to="/sales" className="h-10 px-4 rounded-md border border-zinc-200 text-sm font-medium hover:bg-zinc-50 inline-flex items-center gap-2"><ArrowLeft size={14} /> Back</Link>
          </div>
        }
      />
      <PageBody>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-5">
          <Card className="p-5">
            <div className="text-[10px] uppercase tracking-[0.18em] font-semibold text-zinc-500">Subtotal</div>
            <div className="font-[Outfit] text-2xl font-semibold mt-1 mono">{inr(data.subtotal)}</div>
          </Card>
          <Card className="p-5">
            <div className="text-[10px] uppercase tracking-[0.18em] font-semibold text-zinc-500">Discount</div>
            <div className="font-[Outfit] text-2xl font-semibold mt-1 mono">{inr(data.discount)}</div>
          </Card>
          <Card className="p-5">
            <div className="text-[10px] uppercase tracking-[0.18em] font-semibold text-zinc-500">Tax</div>
            <div className="font-[Outfit] text-2xl font-semibold mt-1 mono">{inr(data.tax)}</div>
          </Card>
          <Card className="p-5">
            <div className="text-[10px] uppercase tracking-[0.18em] font-semibold text-zinc-500">Total</div>
            <div className="font-[Outfit] text-2xl font-semibold mt-1 mono">{inr(data.total)}</div>
          </Card>
        </div>
        <Card className="overflow-hidden">
          <table className="swiss-table w-full">
            <thead><tr><th>Product</th><th>SKU</th><th className="text-right">Qty</th><th className="text-right">Price</th><th className="text-right">Line Total</th></tr></thead>
            <tbody>
              {data.items.map((it) => (
                <tr key={it.id}>
                  <td className="font-medium">{it.product?.name}</td>
                  <td className="mono text-[11px]">{it.product?.sku}</td>
                  <td className="text-right mono">{it.quantity}</td>
                  <td className="text-right mono">{inr(it.price)}</td>
                  <td className="text-right font-medium mono">{inr(it.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </PageBody>
    </>
  );
}
