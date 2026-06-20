import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, Link } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { PageHeader, PageBody, Card, StatusBadge, inr } from '@/components/ui-kit';
import { ArrowLeft } from 'lucide-react';

export default function PurchaseDetail() {
  const { id } = useParams();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['purchase', id],
    queryFn: async () => (await api.get(`/purchases/${id}`)).data,
  });
  const receiveMut = useMutation({
    mutationFn: () => api.post(`/purchases/${id}/receive`),
    onSuccess: () => { toast.success('Goods received'); qc.invalidateQueries({ queryKey: ['purchase', id] }); },
    onError: (e) => toast.error(e.response?.data?.error || 'Failed'),
  });
  if (isLoading || !data) return <PageBody><div className="text-sm text-zinc-500">Loading…</div></PageBody>;

  return (
    <>
      <PageHeader
        kicker="Purchase Order" title={data.code}
        subtitle={`${data.supplier?.name} → ${data.warehouse?.name}`}
        action={
          <Link to="/purchases" className="h-10 px-4 rounded-md border border-zinc-200 text-sm font-medium hover:bg-zinc-50 inline-flex items-center gap-2">
            <ArrowLeft size={14} /> Back
          </Link>
        }
      />
      <PageBody>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-5">
          <Card className="p-5">
            <div className="text-[10px] uppercase tracking-[0.18em] font-semibold text-zinc-500 mb-2">Status</div>
            <StatusBadge status={data.status} />
            {data.status !== 'RECEIVED' && data.status !== 'CANCELLED' && (
              <button onClick={() => receiveMut.mutate()} disabled={receiveMut.isPending}
                className="mt-4 h-9 px-3 rounded-md bg-zinc-950 text-white text-xs font-medium hover:bg-zinc-800">
                Mark as Received
              </button>
            )}
          </Card>
          <Card className="p-5">
            <div className="text-[10px] uppercase tracking-[0.18em] font-semibold text-zinc-500 mb-2">Subtotal</div>
            <div className="font-[Outfit] text-2xl font-semibold">{inr(data.subtotal)}</div>
          </Card>
          <Card className="p-5">
            <div className="text-[10px] uppercase tracking-[0.18em] font-semibold text-zinc-500 mb-2">Total</div>
            <div className="font-[Outfit] text-2xl font-semibold text-zinc-950">{inr(data.total)}</div>
          </Card>
        </div>

        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-200 text-[10px] uppercase tracking-[0.18em] font-semibold text-zinc-500">Line Items</div>
          <table className="swiss-table w-full">
            <thead><tr><th>Product</th><th>SKU</th><th className="text-right">Qty</th><th className="text-right">Cost</th><th className="text-right">Line Total</th></tr></thead>
            <tbody>
              {data.items.map((it) => (
                <tr key={it.id}>
                  <td className="font-medium text-zinc-900">{it.product?.name}</td>
                  <td className="mono text-[11px]">{it.product?.sku}</td>
                  <td className="text-right mono">{it.quantity}</td>
                  <td className="text-right mono">{inr(it.costPrice)}</td>
                  <td className="text-right font-medium">{inr(it.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </PageBody>
    </>
  );
}
