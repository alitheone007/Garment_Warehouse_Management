import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '@/lib/api';
import { PageHeader, PageBody, Card, SkeletonRow, StatusBadge } from '@/components/ui-kit';
import { TID } from '@/lib/testIds';

export default function Transfers() {
  const { data, isLoading } = useQuery({
    queryKey: ['transfers'],
    queryFn: async () => (await api.get('/transfers', { params: { limit: 50 } })).data,
  });

  return (
    <>
      <PageHeader
        kicker="Logistics"
        title="Stock Transfers"
        subtitle="Move inventory between warehouse and stores with full status workflow."
      />
      <PageBody>
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="swiss-table w-full">
              <thead>
                <tr>
                  <th>Code</th><th>From</th><th>To</th>
                  <th className="text-right">Items</th>
                  <th>Status</th><th>Created</th><th></th>
                </tr>
              </thead>
              <tbody>
                {isLoading && Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} cols={7} />)}
                {data?.items.map((t) => (
                  <tr key={t.id} data-testid={TID.transferRow(t.id)}>
                    <td className="mono text-[11px] font-medium text-zinc-900">{t.code}</td>
                    <td>{t.fromWarehouse?.name || t.fromStore?.name}</td>
                    <td>{t.toStore?.name}</td>
                    <td className="text-right mono">{t._count?.items}</td>
                    <td data-testid={TID.transferStatus(t.id)}><StatusBadge status={t.status} /></td>
                    <td className="text-zinc-500">{new Date(t.createdAt).toLocaleDateString()}</td>
                    <td>
                      <Link to={`/transfers/${t.id}`} className="text-zinc-900 underline text-xs font-medium">View →</Link>
                    </td>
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
