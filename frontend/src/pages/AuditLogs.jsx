import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { PageHeader, PageBody, Card, SkeletonRow } from '@/components/ui-kit';

const ACTION_COLOR = {
  CREATE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  UPDATE: 'bg-blue-50 text-blue-700 border-blue-200',
  DELETE: 'bg-red-50 text-red-700 border-red-200',
  LOGIN: 'bg-zinc-100 text-zinc-700 border-zinc-200',
  SALE: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  RECEIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  STATUS_CHANGE: 'bg-amber-50 text-amber-700 border-amber-200',
};

export default function AuditLogs() {
  const { data, isLoading } = useQuery({
    queryKey: ['audit'],
    queryFn: async () => (await api.get('/reports/audit', { params: { limit: 80 } })).data,
  });
  return (
    <>
      <PageHeader kicker="Compliance" title="Audit Logs" subtitle="Every create, update, delete, transfer, purchase and sale event." />
      <PageBody>
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="swiss-table w-full">
              <thead><tr><th>Time</th><th>User</th><th>Action</th><th>Entity</th><th>Details</th></tr></thead>
              <tbody>
                {isLoading && Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} cols={5} />)}
                {data?.items.map((log) => (
                  <tr key={log.id}>
                    <td className="text-zinc-500 mono text-[11px]">{new Date(log.createdAt).toLocaleString()}</td>
                    <td>{log.user?.name || <span className="text-zinc-400 italic">system</span>}</td>
                    <td>
                      <span className={`inline-flex px-2 py-0.5 text-[10px] uppercase font-semibold rounded border ${ACTION_COLOR[log.action] || 'bg-zinc-100 text-zinc-700 border-zinc-200'}`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="mono text-[11px]">{log.entityType}</td>
                    <td className="text-zinc-500 text-xs max-w-md truncate">{log.details || '—'}</td>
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
