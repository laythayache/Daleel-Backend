import { useState, useEffect, useCallback } from 'react';
import { getSyncJobs } from '../api';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';

interface SyncJob {
  id: number;
  channelId: string;
  startedAt: string;
  endedAt: string | null;
  status: string;
  itemsFetched: number;
  itemsCreated: number;
  duplicatesSkipped: number;
  errorMessage: string | null;
  [key: string]: unknown;
}

export default function SyncLogs() {
  const [jobs, setJobs] = useState<SyncJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, pageSize: 20 };
      if (statusFilter) params.status = statusFilter;
      const res = await getSyncJobs(params);
      setJobs(res.data.data);
      setTotalPages(res.data.totalPages);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => { fetchJobs(); }, [fetchJobs]);

  const columns = [
    { key: 'channelId', label: 'Channel' },
    { key: 'status', label: 'Status', render: (j: SyncJob) => <StatusBadge status={j.status} /> },
    { key: 'startedAt', label: 'Started', render: (j: SyncJob) => new Date(j.startedAt).toLocaleString() },
    { key: 'endedAt', label: 'Ended', render: (j: SyncJob) => j.endedAt ? new Date(j.endedAt).toLocaleString() : '-' },
    { key: 'itemsFetched', label: 'Fetched' },
    { key: 'itemsCreated', label: 'Created' },
    { key: 'duplicatesSkipped', label: 'Skipped' },
    { key: 'errorMessage', label: 'Error', render: (j: SyncJob) =>
      j.errorMessage ? <span className="text-xs text-red-600 max-w-xs truncate block">{j.errorMessage}</span> : '-'
    },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Sync Logs</h1>

      <div className="mb-4">
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="px-3 py-2 border rounded-lg text-sm"
        >
          <option value="">All statuses</option>
          <option value="running">Running</option>
          <option value="success">Success</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        data={jobs}
        loading={loading}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
      />
    </div>
  );
}
