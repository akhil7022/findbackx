import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import apiClient from '../../api/client.js';

export default function ItemForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = Boolean(id);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Electronics',
    color: '',
    brand: '',
    location: '',
    eventDate: '',
    storageLocation: '',
    kind: 'found',
    verificationQuestionsText: ''
  });

  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const categories = ['Electronics', 'ID & Cards', 'Bags', 'Keys', 'Clothing', 'Books & Stationery', 'Jewellery', 'Sports', 'Other'];

  useEffect(() => {
    if (!isEditing) return;
    apiClient.get(`/api/admin/items/${id}`)
      .then((response) => {
        const item = response.item || response.data?.item || response.data || response;
        setFormData({
          title: item.title || '',
          description: item.description || '',
          category: item.category || 'Electronics',
          color: item.color || '',
          brand: item.brand || '',
          location: item.location || '',
          eventDate: item.eventDate ? new Date(item.eventDate).toISOString().slice(0, 16) : '',
          storageLocation: item.storageLocation || '',
          kind: item.kind || 'found',
          verificationQuestionsText: (item.verificationQuestions || []).join('\n')
        });
      })
      .catch((err) => {
        if (err.status === 404) {
          alert('Item not found');
          navigate('/admin/items');
        } else {
          setError(err.message || 'Failed to load item');
        }
      })
      .finally(() => setLoading(false));
  }, [id, isEditing, navigate]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePhotosChange = (e) => {
    const files = Array.from(e.target.files || []).slice(0, 4);
    setPhotos(files);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');

    const verificationQuestions = formData.verificationQuestionsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const payload = {
      title: formData.title,
      description: formData.description,
      category: formData.category,
      color: formData.color,
      brand: formData.brand,
      location: formData.location,
      eventDate: formData.eventDate || undefined,
      storageLocation: formData.storageLocation,
      kind: formData.kind,
      verificationQuestions
    };

    try {
      if (isEditing) {
        await apiClient.patch(`/api/admin/items/${id}`, payload);

        if (photos.length > 0) {
          const form = new FormData();
          photos.forEach((photo) => form.append('photo', photo));
          await apiClient.post(`/api/admin/items/${id}/photos`, form);
        }
      } else {
        const response = await apiClient.post('/api/admin/items', payload);
        const item = response.item || response.data?.item || response.data || response;
        const itemId = item._id;

        if (photos.length > 0 && itemId) {
          const form = new FormData();
          photos.forEach((photo) => form.append('photo', photo));
          await apiClient.post(`/api/admin/items/${itemId}/photos`, form);
        }
      }

      navigate('/admin/items');
    } catch (err) {
      setError(err.message || 'Failed to save item');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="page-wrapper"><div className="card padding-m">Loading item…</div></div>;
  }

  return (
    <div className="page-wrapper">
      <div className="form-card-panel max-w-md mx-auto">
        <div className="flex justify-between items-center flex-wrap gap-m mb-l">
          <h1 className="h2 mb-0">{isEditing ? 'Edit Item' : 'New Item'}</h1>
          <Link to="/admin/items" className="btn-secondary btn-sm">← Back to Items</Link>
        </div>

        {error && (
          <div className="status-error mb-m" role="alert">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-m">
          <div className="form-row">
            <div className="flex-1 min-w-200 form-group">
              <label htmlFor="admin-item-kind" className="form-label">Record Type *</label>
              <select
                id="admin-item-kind"
                name="kind"
                value={formData.kind}
                onChange={handleInputChange}
                className="form-input"
              >
                <option value="found">Found Item</option>
                <option value="lost">Lost / Missing Report</option>
              </select>
            </div>
            <div className="flex-1 min-w-200 form-group">
              <label htmlFor="admin-item-category" className="form-label">Category *</label>
              <select
                id="admin-item-category"
                name="category"
                value={formData.category}
                onChange={handleInputChange}
                required
                className="form-input"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="admin-item-title" className="form-label">Title *</label>
            <input
              id="admin-item-title"
              type="text"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              required
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label htmlFor="admin-item-description" className="form-label">Description</label>
            <textarea
              id="admin-item-description"
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              rows={3}
              className="form-input"
            />
          </div>

          <div className="form-row">
            <div className="flex-1 min-w-200 form-group">
              <label htmlFor="admin-item-color" className="form-label">Color</label>
              <input
                id="admin-item-color"
                type="text"
                name="color"
                value={formData.color}
                onChange={handleInputChange}
                className="form-input"
              />
            </div>
            <div className="flex-1 min-w-200 form-group">
              <label htmlFor="admin-item-brand" className="form-label">Brand</label>
              <input
                id="admin-item-brand"
                type="text"
                name="brand"
                value={formData.brand}
                onChange={handleInputChange}
                className="form-input"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="flex-1 min-w-200 form-group">
              <label htmlFor="admin-item-location" className="form-label">Location *</label>
              <input
                id="admin-item-location"
                type="text"
                name="location"
                value={formData.location}
                onChange={handleInputChange}
                required
                className="form-input"
              />
            </div>
            <div className="flex-1 min-w-200 form-group">
              <label htmlFor="admin-item-storage" className="form-label">Storage Location</label>
              <input
                id="admin-item-storage"
                type="text"
                name="storageLocation"
                value={formData.storageLocation}
                onChange={handleInputChange}
                placeholder="e.g. Desk Shelf B2"
                className="form-input"
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="admin-item-questions" className="form-label">Verification Questions (one per line)</label>
            <textarea
              id="admin-item-questions"
              name="verificationQuestionsText"
              value={formData.verificationQuestionsText}
              onChange={handleInputChange}
              rows={3}
              placeholder="e.g. What sticker is on the back?&#10;What is inside the front pocket?"
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label htmlFor="admin-item-photos" className="form-label">Photos (optional, max 4)</label>
            <input
              id="admin-item-photos"
              type="file"
              accept="image/*"
              multiple
              onChange={handlePhotosChange}
            />
            {photos.length > 0 && (
              <div className="mt-xs">
                {photos.map((photo, idx) => (
                  <div key={idx} className="text-xs text-muted">
                    {photo.name}
                  </div>
                ))}
              </div>
            )}
          </div>

          <button type="submit" disabled={saving} className="btn-primary btn-lg">
            {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Item'}
          </button>
        </form>
      </div>
    </div>
  );
}