import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { PageHeader, PageBody, Card, SkeletonRow } from '@/components/ui-kit';

function MasterTable({ title, kicker, queryKey, endpoint, columns }) {
  const { data, isLoading } = useQuery({
    queryKey: [queryKey],
    queryFn: async () => (await api.get(endpoint, { params: { limit: 50 } })).data,
  });
  return (
    <>
      <PageHeader kicker={kicker} title={title} subtitle={`${data?.total ?? 0} records in catalog.`} />
      <PageBody>
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="swiss-table w-full">
              <thead>
                <tr>
                  {columns.map((c) => <th key={c.key} className={c.align === 'right' ? 'text-right' : ''}>{c.label}</th>)}
                </tr>
              </thead>
              <tbody>
                {isLoading && Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} cols={columns.length} />)}
                {data?.items.map((row) => (
                  <tr key={row.id}>
                    {columns.map((c) => (
                      <td key={c.key} className={c.align === 'right' ? 'text-right' : ''}>
                        {c.render ? c.render(row) : row[c.key] ?? '—'}
                      </td>
                    ))}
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

export default MasterTable;
