import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, Link } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { PageHeader, PageBody, Card, StatusBadge } from '@/components/ui-kit';
import { TID } from '@/lib/testIds';
import { ArrowLeft } from 'lucide-react';

const TRANSITIONS = {
  DRAFT: ['REQUESTED', 'CANCELLED'],
  REQUESTED: ['APPROVED', 'CANCELLED'],
  APPROVED: ['IN_TRANSIT', 'CANCELLED'],
  IN_TRANSIT: ['RECEIVED', 'CANCELLED'],
  RECEIVED: [],
  CANCELLED: [],
};

export default function TransferDetail() {
  const { id } = useParams();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['transfer', id],
    queryFn: async () => (await api.get(`/transfers/${id}`)).data,
  });

  const mut = useMutation({
    mutationFn: (status) => api.post(`/transfers/${id}/status`, { status }),
    onSuccess: () => {
      toast.success('Status updated');
      qc.invalidateQueries({ queryKey: ['transfer', id] });
      qc.invalidateQueries({ queryKey: ['transfers'] });
    },
    onError: (e) => toast.error(e.response?.data?.error || 'Failed'),
  });

  if (isLoading || !data) return <PageBody><div className="text-sm text-zinc-500">Loading…</div></PageBody>;
  const next = TRANSITIONS[data.status] || [];

  return (
    <>
      <PageHeader
        kicker="Transfer"
        title={data.code}
        subtitle={`${data.fromWarehouse?.name || data.fromStore?.name} → ${data.toStore?.name}`}
        action={
          <Link to="/transfers" className="h-10 px-4 rounded-md border border-zinc-200 text-sm font-medium hover:bg-zinc-50 inline-flex items-center gap-2">
            <ArrowLeft size={14} /> Back
          </Link>
        }
      />
      <PageBody>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-5">
          <Card className="p-5">
            <div className="text-[10px] uppercase tracking-[0.18em] font-semibold text-zinc-500 mb-2">Status</div>
            <div data-testid={TID.transferStatus(id)}><StatusBadge status={data.status} /></div>
            <div className="mt-3 text-xs text-zinc-500">Created {new Date(data.createdAt).toLocaleString()}</div>
          </Card>
          <Card className="p-5 lg:col-span-2">
            <div className="text-[10px] uppercase tracking-[0.18em] font-semibold text-zinc-500 mb-3">Workflow actions</div>
            {next.length ? (
              <div className="flex gap-2 flex-wrap">
                {next.map((s) => (
                  <button key={s}
                    onClick={() => mut.mutate(s)}
                    data-testid={TID.transferAction(id, s.toLowerCase())}
                    disabled={mut.isPending}
                    className={`h-9 px-3 rounded-md text-xs font-medium transition-colors ${
                      s === 'CANCELLED'
                        ? 'border border-red-200 text-red-700 hover:bg-red-50'
                        : 'bg-zinc-950 text-white hover:bg-zinc-800'
                    }`}>
                    Move to {s.replace('_', ' ')}
                  </button>
                ))}
              </div>
            ) : <div className="text-sm text-zinc-500">No further actions available.</div>}
          </Card>
        </div>

        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-200">
            <div className="text-[10px] uppercase tracking-[0.18em] font-semibold text-zinc-500">Items</div>
          </div>
          <table className="swiss-table w-full">
            <thead>
              <tr><th>Product</th><th>SKU</th><th className="text-right">Quantity</th><th className="text-right">Received</th></tr>
            </thead>
            <tbody>
              {data.items.map((it) => (
                <tr key={it.id}>
                  <td className="font-medium text-zinc-900">{it.product?.name}</td>
                  <td className="mono text-[11px]">{it.product?.sku}</td>
                  <td className="text-right mono">{it.quantity}</td>
                  <td className="text-right mono text-emerald-700">{it.received}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </PageBody>
    </>
  );
}
