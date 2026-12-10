import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import StatusPill from '../../components/StatusPill.jsx';
import apiClient from '../../api/client.js';
import { getItemFallbackImage, getPhotoUrl } from '../../utils/itemImage.js';

export default function AdminItems() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchItems = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await apiClient.get('/api/admin/items');
        const data = response.data !== undefined ? response.data : response;
        setItems(data.items || []);
      } catch (err) {
        console.error('Error fetching items:', err);
        setError(err.message || 'Failed to load items.');
      } finally {
        setLoading(false);
      }
    };
    fetchItems();
  }, []);

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this item?')) {
      try {
        await apiClient.delete(`/api/admin/items/${id}`);
        setItems((prev) => prev.filter((i) => i._id !== id));
      } catch (err) {
        alert(err.message || 'Failed to delete item');
      }
    }
  };

  if (loading) {
    return (
      <div className="page-wrapper">
        <div className="flex justify-between items-center flex-wrap gap-m mb-l">
          <h1>All Items</h1>
        </div>
        <div className="grid-grid-cols-auto-fill">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="card skeleton" style={{ minHeight: 280 }} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="page-wrapper">
      <div className="flex justify-between items-center flex-wrap gap-m mb-l">
        <div>
          <span className="eyebrow mb-xs">INVENTORY</span>
          <h1 className="text-2xl font-bold mb-xs">All Items</h1>
          <p className="text-muted text-sm mb-0">
            {items.length} item{items.length === 1 ? '' : 's'} in register
          </p>
        </div>
        <div className="flex gap-s flex-wrap">
          <Link to="/admin" className="btn-secondary">← Dashboard</Link>
          <Link to="/admin/items/new" className="btn-primary">+ New Item</Link>
        </div>
      </div>

      {error && (
        <div className="status-error mb-m" role="alert">
          {error}
        </div>
      )}

      {items.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-state-icon">📦</div>
          <h3 className="empty-state-title">No items found</h3>
          <p className="empty-state-message">Add your first item to get started.</p>
          <Link to="/admin/items/new" className="btn-primary">
            Add Item
          </Link>
        </div>
      ) : (
        <div className="grid-grid-cols-auto-fill">
          {items.map((item) => {
            const firstPhoto = item.photos?.[0];
            const imageSrc = firstPhoto?.gridFsId
              ? getPhotoUrl(firstPhoto.gridFsId)
              : firstPhoto?.url && !firstPhoto.url.includes('picsum.photos')
                ? firstPhoto.url
                : getItemFallbackImage(item);

            return (
              <div key={item._id} className="card card-interactive">
                <div className="card-body">
                  <div className="flex justify-between items-start gap-m mb-m">
                    <div className="flex-1">
                      <StatusPill status={item.status} size="small" />
                      <h3 className="text-lg font-semibold mt-s mb-xs text-ellipsis">{item.title}</h3>
                      {item.code && (
                        <span className="badge badge-neutral monospace">
                          {item.code}
                        </span>
                      )}
                    </div>
                    <div className="flex gap-xs flex-wrap">
                      <Link
                        to={`/admin/items/${item._id}/edit`}
                        className="btn-outline btn-sm"
                      >
                        ✏️ Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDelete(item._id)}
                        className="btn-danger btn-sm"
                        aria-label={`Delete ${item.title}`}
                      >
                        🗑️
                      </button>
                    </div>
                  </div>

                  <img
                    src={imageSrc}
                    alt={item.title}
                    onError={(e) => {
                      if (e.currentTarget.dataset.fallbackApplied !== 'true') {
                        e.currentTarget.dataset.fallbackApplied = 'true';
                        e.currentTarget.src = getItemFallbackImage(item);
                      }
                    }}
                    className="w-full h-48 object-cover rounded-card mb-m"
                  />

                  <div className="flex flex-wrap gap-xs">
                    <span className="badge badge-neutral">
                      {item.kind === 'lost' ? 'Missing Report' : 'Found Item'}
                    </span>
                    <span className="badge badge-neutral">
                      {item.category}
                    </span>
                    {item.color && (
                      <span className="badge badge-neutral">
                        {item.color}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted mt-s mb-0">
                    {item.kind === 'lost' ? 'Last seen:' : 'Found:'} {item.location || 'Not specified'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}