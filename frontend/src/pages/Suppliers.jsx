import MasterTable from '@/components/MasterTable';

export default function Suppliers() {
  return (
    <MasterTable
      kicker="Partners"
      title="Suppliers"
      queryKey="suppliers"
      endpoint="/master/suppliers"
      columns={[
        { key: 'name', label: 'Supplier', render: (r) => <div>
          <div className="font-medium text-zinc-900">{r.name}</div>
          <div className="text-[11px] text-zinc-500">{r.contactPerson}</div>
        </div> },
        { key: 'email', label: 'Email', render: (r) => <span className="mono text-[11px] text-zinc-600">{r.email}</span> },
        { key: 'phone', label: 'Phone' },
        { key: 'city', label: 'City' },
        { key: 'taxId', label: 'GSTIN', render: (r) => <span className="mono text-[11px]">{r.taxId}</span> },
      ]}
    />
  );
}
