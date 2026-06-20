import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { PageHeader, PageBody, Card, SkeletonRow, RoleBadge, StatusBadge } from '@/components/ui-kit';

export default function Users() {
  const { data, isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: async () => (await api.get('/users', { params: { limit: 50 } })).data,
  });
  return (
    <>
      <PageHeader kicker="Access" title="User Management" subtitle="Manage operators, roles and store assignments." />
      <PageBody>
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="swiss-table w-full">
              <thead><tr><th>User</th><th>Email</th><th>Role</th><th>Store</th><th>Status</th><th>Created</th></tr></thead>
              <tbody>
                {isLoading && Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} cols={6} />)}
                {data?.items.map((u) => (
                  <tr key={u.id}>
                    <td className="font-medium text-zinc-900">{u.name}</td>
                    <td className="mono text-[11px] text-zinc-600">{u.email}</td>
                    <td><RoleBadge role={u.role} /></td>
                    <td className="text-zinc-600">{u.store?.name || '—'}</td>
                    <td><StatusBadge status={u.active ? 'ACTIVE' : 'INACTIVE'} /></td>
                    <td className="text-zinc-500">{new Date(u.createdAt).toLocaleDateString()}</td>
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
