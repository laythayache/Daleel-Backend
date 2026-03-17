import { useState, useEffect } from 'react';
import api from '../api';
import DataTable from '../components/DataTable';

interface RawItem {
  id: number;
  telegramMessageId: number;
  channelId: string;
  payload: unknown;
  mediaUrls: string[];
  messageDate: string;
  processedAt: string | null;
  [key: string]: unknown;
}

export default function RawTelegram() {
  const [items, setItems] = useState<RawItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [expanded, setExpanded] = useState<number | null>(null);

  useEffect(() => {
    setLoading(true);
    api.get('/admin/raw-telegram', { params: { page, pageSize: 20 } })
      .then((res) => {
        setItems(res.data.data);
        setTotalPages(res.data.totalPages);
      })
      .finally(() => setLoading(false));
  }, [page]);

  const columns = [
    { key: 'id', label: 'ID' },
    { key: 'telegramMessageId', label: 'Msg ID' },
    { key: 'channelId', label: 'Channel' },
    { key: 'messageDate', label: 'Date', render: (item: RawItem) => new Date(item.messageDate).toLocaleString() },
    { key: 'processedAt', label: 'Processed', render: (item: RawItem) =>
      item.processedAt ? new Date(item.processedAt).toLocaleString() : <span className="text-gray-400">Pending</span>
    },
    { key: 'payload', label: 'Preview', render: (item: RawItem) => {
      const text = typeof item.payload === 'object' ? JSON.stringify(item.payload).slice(0, 80) : '';
      return <span className="text-xs text-gray-500">{text}...</span>;
    }},
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Raw Telegram Data</h1>

      <DataTable
        columns={columns}
        data={items}
        loading={loading}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        onRowClick={(item) => setExpanded(expanded === item.id ? null : item.id)}
      />

      {expanded && (
        <div className="mt-4 bg-white rounded-lg shadow p-4">
          <h3 className="font-semibold mb-2">Raw Payload (ID: {expanded})</h3>
          <pre className="bg-gray-100 rounded-lg p-4 text-xs overflow-auto max-h-96">
            {JSON.stringify(items.find((i) => i.id === expanded)?.payload, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
