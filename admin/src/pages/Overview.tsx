import { useState, useEffect } from 'react';
import { getOverview, getItemsOverTime } from '../api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface OverviewData {
  totalItems: number;
  statusBreakdown: Record<string, number>;
  channels: { active: number; total: number };
  lastSuccessfulSync: string | null;
  itemsCreated: { today: number; week: number; month: number };
  recentErrors: number;
  pendingReview: number;
}

export default function Overview() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [chartData, setChartData] = useState<Array<{ date: string; count: number }>>([]);

  useEffect(() => {
    getOverview().then((res) => setData(res.data.data));
    getItemsOverTime(7).then((res) => setChartData(res.data.data));
  }, []);

  if (!data) return <div className="text-center py-8">Loading...</div>;

  const stats = [
    { label: 'Total Items', value: data.totalItems, color: 'bg-blue-500' },
    { label: 'Published', value: data.statusBreakdown.published || 0, color: 'bg-green-500' },
    { label: 'Pending Review', value: data.pendingReview, color: 'bg-yellow-500' },
    { label: 'Active Channels', value: data.channels.active, color: 'bg-purple-500' },
    { label: 'Created Today', value: data.itemsCreated.today, color: 'bg-indigo-500' },
    { label: 'Recent Errors', value: data.recentErrors, color: data.recentErrors > 0 ? 'bg-red-500' : 'bg-gray-400' },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Overview</h1>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        {stats.map((s) => (
          <div key={s.label} className="bg-white rounded-lg shadow p-4">
            <div className={`w-2 h-2 rounded-full ${s.color} mb-2`} />
            <div className="text-2xl font-bold">{s.value}</div>
            <div className="text-sm text-gray-500">{s.label}</div>
          </div>
        ))}
      </div>

      {data.lastSuccessfulSync && (
        <p className="text-sm text-gray-500 mb-4">
          Last sync: {new Date(data.lastSuccessfulSync).toLocaleString()}
        </p>
      )}

      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold mb-4">Items Created (Last 7 Days)</h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="count" fill="#3B82F6" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
