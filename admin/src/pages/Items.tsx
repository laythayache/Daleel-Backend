import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { getItems, updateItemStatus, bulkUpdateStatus } from '../api';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';

interface Item {
  id: number;
  title: string;
  status: string;
  category: string;
  language: string;
  sourceName: string;
  createdAt: string;
  [key: string]: unknown;
}

export default function Items() {
  const navigate = useNavigate();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Set<number>>(new Set());

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, pageSize: 20 };
      if (status) params.status = status;
      if (search) params.q = search;
      const res = await getItems(params);
      setItems(res.data.data);
      setTotalPages(res.data.totalPages);
    } finally {
      setLoading(false);
    }
  }, [page, status, search]);

  useEffect(() => { fetchItems(); }, [fetchItems]);

  const handleStatusChange = async (id: number, newStatus: string) => {
    await updateItemStatus(id, newStatus);
    fetchItems();
  };

  const handleBulkStatus = async (newStatus: string) => {
    if (selected.size === 0) return;
    await bulkUpdateStatus([...selected], newStatus);
    setSelected(new Set());
    fetchItems();
  };

  const toggleSelect = (id: number) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelected(next);
  };

  const toggleSelectAll = () => {
    if (selected.size === items.length) setSelected(new Set());
    else setSelected(new Set(items.map((i) => i.id)));
  };

  const columns = [
    { key: 'title', label: 'Title', render: (item: Item) => (
      <span className="font-medium max-w-xs truncate block">{item.title}</span>
    )},
    { key: 'status', label: 'Status', render: (item: Item) => <StatusBadge status={item.status} /> },
    { key: 'category', label: 'Category' },
    { key: 'language', label: 'Lang' },
    { key: 'sourceName', label: 'Source' },
    { key: 'createdAt', label: 'Created', render: (item: Item) => new Date(item.createdAt).toLocaleDateString() },
    { key: 'actions', label: 'Actions', render: (item: Item) => (
      <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
        {item.status !== 'published' && (
          <button onClick={() => handleStatusChange(item.id, 'published')} className="px-2 py-1 text-xs bg-green-100 text-green-700 rounded hover:bg-green-200">Publish</button>
        )}
        {item.status !== 'hidden' && (
          <button onClick={() => handleStatusChange(item.id, 'hidden')} className="px-2 py-1 text-xs bg-red-100 text-red-700 rounded hover:bg-red-200">Hide</button>
        )}
      </div>
    )},
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Items</h1>
        <button
          onClick={() => navigate('/items/new')}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
        >
          + New Item
        </button>
      </div>

      <div className="flex gap-4 mb-4">
        <input
          type="text"
          placeholder="Search..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="px-3 py-2 border rounded-lg text-sm w-64"
        />
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          className="px-3 py-2 border rounded-lg text-sm"
        >
          <option value="">All statuses</option>
          <option value="draft">Draft</option>
          <option value="review">Review</option>
          <option value="published">Published</option>
          <option value="hidden">Hidden</option>
        </select>

        {selected.size > 0 && (
          <div className="flex gap-2 ml-auto">
            <span className="text-sm text-gray-500 self-center">{selected.size} selected</span>
            <button onClick={() => handleBulkStatus('published')} className="px-3 py-1 text-sm bg-green-600 text-white rounded hover:bg-green-700">Publish All</button>
            <button onClick={() => handleBulkStatus('hidden')} className="px-3 py-1 text-sm bg-red-600 text-white rounded hover:bg-red-700">Hide All</button>
          </div>
        )}
      </div>

      <DataTable
        columns={columns}
        data={items}
        loading={loading}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        onRowClick={(item) => navigate(`/items/${item.id}`)}
        selectedIds={selected}
        onSelect={toggleSelect}
        onSelectAll={toggleSelectAll}
      />
    </div>
  );
}
