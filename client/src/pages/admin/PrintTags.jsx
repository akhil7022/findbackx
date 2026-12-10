import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import apiClient from '../../api/client.js';

export default function PrintTags() {
  const [items, setItems] = useState([]);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchItems = async () => {
      setLoading(true);
      try {
        const response = await apiClient.get('/api/admin/items');
        const data = response.data !== undefined ? response.data : response;
        setItems(data.items || []);
      } catch (error) {
        console.error('Error fetching items:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchItems();
  }, []);

  const toggleSelect = (id) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const escapeHtml = (str = '') =>
    String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const handlePrint = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) {
      alert('Please select at least one item');
      return;
    }

    try {
      const response = await apiClient.get(`/api/admin/tags?ids=${encodeURIComponent(ids.join(','))}`);
      const tagItems = response.items || response.data?.items || [];
      const apiBase = import.meta.env.VITE_API_URL || window.location.origin;

      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        alert('Please allow popups to print tags.');
        return;
      }

      const tagsMarkup = tagItems.map((item) => `
        <div class="tag">
          <img class="qr" src="${apiBase}/api/public/items/${encodeURIComponent(item.publicToken)}/qr.png" alt="QR for ${escapeHtml(item.code)}" />
          <div class="code">${escapeHtml(item.code)}</div>
          <div class="title">${escapeHtml(item.title)}</div>
          <div class="url">${escapeHtml(window.location.origin)}/t/${escapeHtml(item.publicToken)}</div>
        </div>
      `).join('');

      printWindow.document.write(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <title>FindBack Print Tags</title>
          <style>
            @page { size: A4; margin: 1cm; }
            body { margin: 0; padding: 0; font-family: system-ui, sans-serif; color: #111316; }
            .tag-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8mm; padding: 8mm; }
            .tag {
              border: 1.5px solid #111316;
              border-radius: 10px;
              padding: 6mm;
              page-break-inside: avoid;
              background: #fff;
              text-align: center;
            }
            .qr { width: 32mm; height: 32mm; display: block; margin: 0 auto 4mm; }
            .code { font-family: monospace; font-size: 11pt; font-weight: 700; margin-bottom: 2mm; }
            .title { font-size: 10pt; font-weight: 600; margin-bottom: 2mm; }
            .url { font-size: 7pt; color: #666; word-break: break-all; }
          </style>
        </head>
        <body>
          <div class="tag-grid">${tagsMarkup}</div>
          <script>
            window.addEventListener('load', () => window.print());
          </script>
        </body>
        </html>
      `);
      printWindow.document.close();
    } catch (error) {
      alert(error.message || 'Failed to prepare print tags');
    }
  };

  if (loading) {
    return (
      <div className="page-wrapper">
        <h1>Print Tags</h1>
        <div className="flex flex-col gap-m">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card skeleton" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="page-wrapper">
      <div className="flex justify-between items-center flex-wrap gap-m mb-l">
        <div>
          <span className="eyebrow mb-xs">ADMIN · TAGS</span>
          <h1 className="text-2xl font-bold mb-0">Print QR Tags</h1>
        </div>
        <div className="flex gap-s flex-wrap">
          <Link to="/admin" className="btn-secondary">← Dashboard</Link>
          <button
            type="button"
            onClick={() => setSelectedIds(new Set(items.map((i) => i._id)))}
            className="btn-secondary"
          >
            Select All
          </button>
          <button
            type="button"
            onClick={handlePrint}
            disabled={selectedIds.size === 0}
            className="btn-primary"
          >
            Print ({selectedIds.size} tags)
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="card empty-state">
          <p className="text-muted mb-0">No items found.</p>
        </div>
      ) : (
        <div className="grid-grid-cols-auto-fit">
          {items.map((item) => (
            <div
              key={item._id}
              className={`card cursor-pointer ${selectedIds.has(item._id) ? 'border-2 border-brand' : 'border-1'}`}
              onClick={() => toggleSelect(item._id)}
            >
              <div className="flex items-center gap-m">
                <input
                  type="checkbox"
                  checked={selectedIds.has(item._id)}
                  onChange={() => toggleSelect(item._id)}
                  onClick={(e) => e.stopPropagation()}
                />
                <div>
                  <strong className="text-base monospace">{item.code}</strong>
                  <p className="text-muted text-xs mb-0 word-break">
                    {item.title}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}