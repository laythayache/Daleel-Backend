import { useState, useEffect } from 'react';
import { getChannels, createChannel, updateChannel, deleteChannel, syncChannel } from '../api';

interface Channel {
  id: number;
  telegramId: string;
  name: string;
  isActive: boolean;
  lastSyncedAt: string | null;
  createdAt: string;
}

export default function Channels() {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [loading, setLoading] = useState(true);
  const [newTelegramId, setNewTelegramId] = useState('');
  const [newName, setNewName] = useState('');
  const [syncing, setSyncing] = useState<number | null>(null);

  const fetchChannels = () => {
    setLoading(true);
    getChannels().then((res) => setChannels(res.data.data)).finally(() => setLoading(false));
  };

  useEffect(() => { fetchChannels(); }, []);

  const handleAdd = async () => {
    if (!newTelegramId || !newName) return;
    await createChannel({ telegramId: newTelegramId, name: newName });
    setNewTelegramId('');
    setNewName('');
    fetchChannels();
  };

  const handleToggle = async (ch: Channel) => {
    await updateChannel(ch.id, { isActive: !ch.isActive });
    fetchChannels();
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this channel?')) return;
    await deleteChannel(id);
    fetchChannels();
  };

  const handleSync = async (id: number) => {
    setSyncing(id);
    try {
      await syncChannel(id);
      alert('Sync triggered');
    } catch {
      alert('Sync failed');
    } finally {
      setSyncing(null);
    }
  };

  if (loading) return <div className="text-center py-8">Loading...</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Channels</h1>

      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <h2 className="font-semibold mb-3">Add Channel</h2>
        <div className="flex gap-3">
          <input type="text" placeholder="Telegram ID (e.g. @channelname)" value={newTelegramId}
            onChange={(e) => setNewTelegramId(e.target.value)} className="px-3 py-2 border rounded-lg text-sm flex-1" />
          <input type="text" placeholder="Display Name" value={newName}
            onChange={(e) => setNewName(e.target.value)} className="px-3 py-2 border rounded-lg text-sm flex-1" />
          <button onClick={handleAdd} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm">Add</button>
        </div>
      </div>

      <div className="space-y-3">
        {channels.map((ch) => (
          <div key={ch.id} className="bg-white rounded-lg shadow p-4 flex items-center justify-between">
            <div>
              <div className="font-medium">{ch.name}</div>
              <div className="text-sm text-gray-500">{ch.telegramId}</div>
              {ch.lastSyncedAt && (
                <div className="text-xs text-gray-400">Last sync: {new Date(ch.lastSyncedAt).toLocaleString()}</div>
              )}
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => handleToggle(ch)}
                className={`px-3 py-1 text-xs rounded ${ch.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}
              >
                {ch.isActive ? 'Active' : 'Inactive'}
              </button>
              <button
                onClick={() => handleSync(ch.id)}
                disabled={syncing === ch.id}
                className="px-3 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200 disabled:opacity-50"
              >
                {syncing === ch.id ? 'Syncing...' : 'Sync Now'}
              </button>
              <button onClick={() => handleDelete(ch.id)} className="px-3 py-1 text-xs bg-red-100 text-red-700 rounded hover:bg-red-200">Delete</button>
            </div>
          </div>
        ))}
        {channels.length === 0 && <div className="text-center text-gray-500 py-8">No channels configured</div>}
      </div>
    </div>
  );
}
