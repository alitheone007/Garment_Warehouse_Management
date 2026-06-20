import MasterTable from '@/components/MasterTable';

export default function Brands() {
  return (
    <MasterTable
      kicker="Catalog"
      title="Brands"
      queryKey="brands"
      endpoint="/master/brands"
      columns={[
        { key: 'name', label: 'Brand', render: (r) => <span className="font-medium text-zinc-900">{r.name}</span> },
        { key: 'country', label: 'Country' },
        { key: 'count', label: 'Products', align: 'right', render: (r) => <span className="mono">{r._count?.products ?? 0}</span> },
      ]}
    />
  );
}
