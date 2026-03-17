import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getItem, updateItem, createItem } from '../api';

interface ItemData {
  id?: number;
  title: string;
  summary: string;
  body: string;
  imageUrl: string;
  sourceUrl: string;
  sourceName: string;
  category: string;
  tags: string[];
  status: string;
  language: string;
  telegramRaw?: { payload: unknown } | null;
}

export default function ItemEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = id === 'new';
  const [item, setItem] = useState<ItemData>({
    title: '', summary: '', body: '', imageUrl: '', sourceUrl: '',
    sourceName: '', category: '', tags: [], status: 'draft', language: 'ar',
  });
  const [tagsInput, setTagsInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(!isNew);

  useEffect(() => {
    if (!isNew && id) {
      getItem(parseInt(id)).then((res) => {
        const d = res.data.data;
        setItem(d);
        setTagsInput((d.tags as string[]).join(', '));
      }).finally(() => setLoading(false));
    }
  }, [id, isNew]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const data = { ...item, tags: tagsInput.split(',').map((t: string) => t.trim()).filter(Boolean) };
      if (isNew) {
        await createItem(data);
      } else {
        await updateItem(parseInt(id!), data);
      }
      navigate('/items');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="text-center py-8">Loading...</div>;

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">{isNew ? 'New Item' : 'Edit Item'}</h1>
        <button onClick={() => navigate('/items')} className="text-sm text-gray-500 hover:text-gray-700">Back to Items</button>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
            <input type="text" value={item.title} onChange={(e) => setItem({ ...item, title: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Summary</label>
            <textarea value={item.summary} onChange={(e) => setItem({ ...item, summary: e.target.value })}
              rows={2} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Body</label>
            <textarea value={item.body} onChange={(e) => setItem({ ...item, body: e.target.value })}
              rows={10} className="w-full px-3 py-2 border rounded-lg font-mono text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Image URL</label>
            <input type="text" value={item.imageUrl || ''} onChange={(e) => setItem({ ...item, imageUrl: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Source URL</label>
              <input type="text" value={item.sourceUrl || ''} onChange={(e) => setItem({ ...item, sourceUrl: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Source Name</label>
              <input type="text" value={item.sourceName} onChange={(e) => setItem({ ...item, sourceName: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg" />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select value={item.status} onChange={(e) => setItem({ ...item, status: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg">
              <option value="draft">Draft</option>
              <option value="review">Review</option>
              <option value="published">Published</option>
              <option value="hidden">Hidden</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Language</label>
            <select value={item.language} onChange={(e) => setItem({ ...item, language: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg">
              <option value="ar">Arabic</option>
              <option value="en">English</option>
              <option value="fr">French</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <input type="text" value={item.category} onChange={(e) => setItem({ ...item, category: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tags (comma-separated)</label>
            <input type="text" value={tagsInput} onChange={(e) => setTagsInput(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg" />
          </div>

          <button onClick={handleSave} disabled={saving}
            className="w-full py-2 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
            {saving ? 'Saving...' : 'Save'}
          </button>

          {item.telegramRaw && (
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Raw Telegram Data</label>
              <pre className="bg-gray-100 rounded-lg p-3 text-xs overflow-auto max-h-60">
                {JSON.stringify(item.telegramRaw.payload, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
