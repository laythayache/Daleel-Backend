import { useState, useEffect } from 'react';
import { getItemsOverTime, getByCategory, getBySource, getSyncHistory } from '../api';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#14B8A6', '#F97316'];

export default function Analytics() {
  const [timeData, setTimeData] = useState<Array<{ date: string; count: number }>>([]);
  const [categoryData, setCategoryData] = useState<Array<{ category: string; count: number }>>([]);
  const [sourceData, setSourceData] = useState<Array<{ source: string; count: number }>>([]);
  const [syncData, setSyncData] = useState<Array<{ date: string; status: string; count: number }>>([]);

  useEffect(() => {
    getItemsOverTime(30).then((res) => setTimeData(res.data.data));
    getByCategory().then((res) => setCategoryData(res.data.data));
    getBySource().then((res) => setSourceData(res.data.data));
    getSyncHistory(30).then((res) => setSyncData(res.data.data));
  }, []);

  // Transform sync data for stacked view
  const syncByDate: Record<string, Record<string, number>> = {};
  for (const item of syncData) {
    if (!syncByDate[item.date]) syncByDate[item.date] = {};
    syncByDate[item.date][item.status] = item.count;
  }
  const syncChartData = Object.entries(syncByDate).map(([date, statuses]) => ({ date, ...statuses }));

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Analytics</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4">Items Over Time (30 Days)</h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={timeData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="count" stroke="#3B82F6" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4">By Category</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={categoryData} dataKey="count" nameKey="category" cx="50%" cy="50%" outerRadius={100} label>
                {categoryData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4">By Source</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={sourceData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="source" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#8B5CF6" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4">Sync History (30 Days)</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={syncChartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="success" fill="#10B981" stackId="a" />
              <Bar dataKey="failed" fill="#EF4444" stackId="a" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
