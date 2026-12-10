import { Link } from 'react-router-dom';
import StatusPill from './StatusPill.jsx';
import { getItemFallbackImage, getPhotoUrl } from '../utils/itemImage.js';

export default function ItemCard({ item, onClick }) {
  if (!item) return null;

  const handleImageError = (e) => {
    if (e.currentTarget.dataset.fallbackApplied !== 'true') {
      e.currentTarget.dataset.fallbackApplied = 'true';
      e.currentTarget.src = getItemFallbackImage(item);
      return;
    }
    e.currentTarget.style.display = 'none';
    if (e.currentTarget.nextElementSibling) {
      e.currentTarget.nextElementSibling.style.display = 'grid';
    }
  };

  const firstPhoto = item.photos?.[0];
  const imageSrc = firstPhoto?.gridFsId
    ? getPhotoUrl(firstPhoto.gridFsId)
    : firstPhoto?.url && !firstPhoto.url.includes('picsum.photos')
      ? firstPhoto.url
      : getItemFallbackImage(item);

  return (
    <article
      onClick={onClick}
      className={`item-card ${onClick ? 'card-interactive' : ''}`}
    >
      <div className="item-card-media">
        <img src={imageSrc} alt={item.title} onError={handleImageError} loading="lazy" />
        <div className="item-card-placeholder" style={{ display: 'none' }}>📷</div>
        <div className="item-card-status">
          <StatusPill status={item.status} size="small" />
        </div>
      </div>

      <div className="item-card-content">
        <div className="item-card-header">
          <h3 className="item-card-title">{item.title}</h3>
          {item.code && (
            <span className="item-card-code">{item.code}</span>
          )}
        </div>

        <div className="item-card-meta">
          <span className="item-card-meta-item">
            {item.kind === 'lost' ? 'Missing Report' : 'Found Item'}
          </span>
          <span className="item-card-meta-item">
            {item.category || 'General'}
          </span>
          {item.color && (
            <span className="item-card-meta-item">
              {item.color}
            </span>
          )}
        </div>

        {item.location && (
          <p className="item-card-location">
            <strong>{item.kind === 'lost' ? 'Last seen:' : 'Found:'}</strong> {item.location}
          </p>
        )}

        <div className="item-card-footer">
          <span className="item-card-date">
            {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : ''}
          </span>
          <Link
            to={`/items/${item.publicToken || item.token || item._id}`}
            className="btn btn-primary btn-sm"
          >
            View Details
          </Link>
        </div>
      </div>
    </article>
  );
}
