import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import StatusPill from '../components/StatusPill.jsx';
import apiClient from '../api/client.js';
import { getItemFallbackImage, getPhotoUrl } from '../utils/itemImage.js';

export default function ItemDetail() {
  const { token } = useParams();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchItem = async () => {
      setLoading(true);
      try {
        const response = await apiClient.get(`/api/public/items/${encodeURIComponent(token)}`);
        const fetched = response.data !== undefined ? response.data : response;
        setItem(fetched);
      } catch (error) {
        console.error('Error fetching item:', error);
        setItem(null);
      } finally {
        setLoading(false);
      }
    };
    fetchItem();
  }, [token]);

  const handleImageError = (e) => {
    if (e.currentTarget.dataset.fallbackApplied !== 'true') {
      e.currentTarget.dataset.fallbackApplied = 'true';
      e.currentTarget.src = getItemFallbackImage(item);
    }
  };

  if (loading) {
    return (
      <div className="page-wrapper">
        <div className="split-layout">
          <div className="flex-1 min-w-300 max-w-400">
            <div className="skeleton-card" />
          </div>
          <div className="flex-1 min-w-300 flex flex-col gap-m">
            <div className="skeleton h-2xl rounded" />
            <div className="skeleton h-m rounded" />
            <div className="skeleton h-m rounded" />
            <div className="skeleton h-3xl rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="page-wrapper text-center">
        <div className="card max-w-md mx-auto padding-xl">
          <div className="text-4xl mb-m">🔍</div>
          <h2>Item not found</h2>
          <p className="text-muted mb-l">
            The item you're looking for may have been removed or the link is invalid.
          </p>
          <Link to="/" className="btn-primary">
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  if (item.status === 'claimed' || item.status === 'closed') {
    return (
      <div className="page-wrapper text-center">
        <div className="card max-w-md mx-auto padding-xl">
          <div className="text-4xl mb-m">✅</div>
          <div className="mb-s"><StatusPill status={item.status} /></div>
          <h2>{item.status === 'closed' ? 'This item has been returned' : 'Claim approved for this item'}</h2>
          <p className="text-muted mb-l">
            {item.status === 'closed'
              ? 'This item has already been handed back to its owner.'
              : 'A claim for this item has already been approved and is awaiting handover.'}
          </p>
          <div className="card mb-l bg-surface-alt">
            <strong>Location:</strong> {item.location || 'Not specified'}
          </div>
          <Link to="/" className="btn-primary">
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const firstPhoto = item.photos?.[0];
  const photoSrc = firstPhoto?.gridFsId
    ? getPhotoUrl(firstPhoto.gridFsId)
    : firstPhoto?.url && !firstPhoto.url.includes('picsum.photos')
      ? firstPhoto.url
      : getItemFallbackImage(item);

  return (
    <div className="page-wrapper">
      <div className="mb-l">
        <Link to="/" className="text-link">← Back to catalog</Link>
      </div>

      <div className="split-layout">
        <div className="flex-1 min-w-300 max-w-400">
          <img
            src={photoSrc}
            alt={item.title}
            onError={handleImageError}
            className="item-photo"
          />
        </div>

        <div className="flex-1 min-w-300">
          <div className="flex items-center gap-s mb-m flex-wrap">
            <StatusPill status={item.status} />
            <span className="badge badge-neutral">
              {item.kind === 'lost' ? 'Missing Report' : 'Found Item'}
            </span>
          </div>

          <h1 className="h2 mb-m">{item.title}</h1>

          <div className="card mb-l">
            <div className="grid gap-s text-base">
              <div><strong>Reference Code:</strong> <span className="monospace">{item.code}</span></div>
              <div><strong>Category:</strong> {item.category}</div>
              {item.color && <div><strong>Color:</strong> {item.color}</div>}
              {item.brand && <div><strong>Brand:</strong> {item.brand}</div>}
              <div><strong>{item.kind === 'lost' ? 'Location Last Seen:' : 'Location Found:'}</strong> {item.location || 'Not specified'}</div>
              {item.storageLocation && <div><strong>Storage Location:</strong> {item.storageLocation}</div>}
            </div>
          </div>

          <div className="mb-l">
            <h3 className="h3 mb-s">Description</h3>
            <div className="card text-base">
              {item.description || 'No description available.'}
            </div>
          </div>

          <div className="flex gap-m flex-wrap">
            <Link
              to={`/claim/${item.publicToken}`}
              className="btn-primary btn-lg"
            >
              {item.kind === 'lost' ? 'I Found This Item / Claim Match' : 'Claim This Item'}
            </Link>
            <Link to="/track" className="btn-secondary btn-lg">
              Track Existing Claim
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
