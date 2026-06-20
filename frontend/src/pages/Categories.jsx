import MasterTable from '@/components/MasterTable';

export default function Categories() {
  return (
    <MasterTable
      kicker="Catalog"
      title="Categories"
      queryKey="categories"
      endpoint="/master/categories"
      columns={[
        { key: 'name', label: 'Category', render: (r) => <span className="font-medium text-zinc-900">{r.name}</span> },
        { key: 'description', label: 'Description', render: (r) => <span className="text-zinc-500 truncate block max-w-md">{r.description || '—'}</span> },
        { key: 'count', label: 'Products', align: 'right', render: (r) => <span className="mono">{r._count?.products ?? 0}</span> },
      ]}
    />
  );
}
