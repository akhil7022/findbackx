import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import apiClient from '../api/client.js';

const createIdempotencyKey = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `rpt-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

function LeapingFish() {
  return (
    <svg
      className="fish-leaper"
      viewBox="0 0 80 48"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="fishBodyGrad" x1="12" y1="8" x2="68" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ff7b8a" />
          <stop offset="100%" stopColor="#ff4057" />
        </linearGradient>
      </defs>
      {/* Tail fin */}
      <path d="M18 24 L4 11 Q9 24 4 37 Z" fill="#ff7b8a" />
      {/* Dorsal fin */}
      <path d="M35 12 Q45 2 53 13 Z" fill="#ffb3bc" opacity="0.85" />
      {/* Body */}
      <ellipse cx="44" cy="24" rx="24" ry="13" fill="url(#fishBodyGrad)" />
      {/* Belly shimmer */}
      <path d="M27 28 Q44 35 61 27" stroke="#ffd2d8" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
      {/* Eye */}
      <circle cx="58" cy="20" r="3" fill="#ffffff" />
      <circle cx="59" cy="20" r="1.4" fill="#111316" />
    </svg>
  );
}

export default function ReportForm() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Clothing',
    color: '',
    location: '',
    contactName: '',
    contactEmail: '',
    contactPhone: ''
  });

  const [photos, setPhotos] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [animStage, setAnimStage] = useState('idle'); // 'idle' | 'splashing' | 'done'
  const [submittedReport, setSubmittedReport] = useState(null);
  const [duplicateInfo, setDuplicateInfo] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  // Synchronous submission lock + stable idempotency key per draft prevent duplicate reports
  const submitLockRef = useRef(false);
  const idempotencyKeyRef = useRef(createIdempotencyKey());
  const animTimerRef = useRef(null);

  const categories = ['Clothing', 'Bags', 'Electronics', 'Jewellery', 'Keys', 'ID & Cards', 'Books & Stationery', 'Sports', 'Other'];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
    if (duplicateInfo) setDuplicateInfo(null);
  };

  const handlePhotosChange = (e) => {
    const files = Array.from(e.target.files || []).slice(0, 4);
    setPhotos(files);
  };

  const resetForNewReport = () => {
    if (animTimerRef.current) clearTimeout(animTimerRef.current);
    submitLockRef.current = false;
    idempotencyKeyRef.current = createIdempotencyKey();
    setFormData({
      title: '',
      description: '',
      category: 'Clothing',
      color: '',
      location: '',
      contactName: '',
      contactEmail: '',
      contactPhone: ''
    });
    setPhotos([]);
    setSubmittedReport(null);
    setDuplicateInfo(null);
    setError('');
    setCopied(false);
    setAnimStage('idle');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitLockRef.current || submitting || animStage !== 'idle') return;

    submitLockRef.current = true;
    setSubmitting(true);
    setError('');
    setDuplicateInfo(null);

    try {
      const form = new FormData();
      Object.entries(formData).forEach(([key, value]) => {
        form.append(key, value);
      });
      form.append('idempotencyKey', idempotencyKeyRef.current);
      photos.forEach((photo, idx) => {
        form.append(`photo${idx}`, photo);
      });

      const response = await apiClient.post('/api/public/items', form);
      const data = response.data !== undefined ? response.data : response;
      const reportInfo = {
        publicToken: data.publicToken,
        code: data.code || data.publicToken,
        itemId: data.itemId
      };

      setSubmittedReport(reportInfo);
      setAnimStage('splashing');

      const prefersReduced = typeof window !== 'undefined'
        && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const splashDuration = prefersReduced ? 450 : 1550;

      animTimerRef.current = window.setTimeout(() => {
        setAnimStage('done');
      }, splashDuration);
    } catch (err) {
      console.error('Error submitting item:', err);
      if (err.error?.code === 'DUPLICATE_REPORT' || err.status === 409) {
        setDuplicateInfo({
          message: err.error?.message || err.message || 'This missing report has already been submitted.',
          code: err.error?.existingCode,
          publicToken: err.error?.publicToken
        });
      }
      setError(err.message || err.error?.message || 'Failed to submit item report. Please check your details and try again.');
      submitLockRef.current = false;
    } finally {
      setSubmitting(false);
    }
  };

  if (animStage === 'done' && submittedReport) {
    const copyRef = () => {
      navigator.clipboard.writeText(submittedReport.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    };

    return (
      <div className="page-wrapper">
        <div className="form-card-panel max-w-md mx-auto text-center">
          <div className="text-4xl mb-m" aria-hidden="true">🐟💧</div>
          <span className="eyebrow justify-center mb-s">SIGNAL RECORDED</span>
          <h1 className="h2 mb-s">Missing Item Reported!</h1>
          <p className="text-muted mb-l">
            Your report has been added to the FindBack register so anyone who finds it can reach you.
          </p>

          <div className="card mb-l bg-surface-alt">
            <h2 className="h3 mb-s">Report Reference</h2>
            <div className="text-base mb-s">
              <span className="text-muted">Report Code: </span>
              <code className="bg-white px-0-5 rounded monospace font-bold">{submittedReport.code}</code>
            </div>
            <p className="text-xs text-muted mb-0">
              Save this code for your records or view your listing directly below.
            </p>
          </div>

          <div className="flex gap-m justify-center flex-wrap">
            <button type="button" className="btn-primary" onClick={copyRef}>
              {copied ? 'Copied!' : 'Copy Report Code'}
            </button>
            {submittedReport.publicToken && (
              <Link to={`/items/${submittedReport.publicToken}`} className="btn-secondary">
                View Listing
              </Link>
            )}
            <button type="button" className="btn-outline" onClick={resetForNewReport}>
              Report Another Item
            </button>
            <button type="button" className="btn-outline" onClick={() => navigate('/')}>
              Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-wrapper">
      <div className="form-card-panel max-w-md mx-auto">
        <div className="text-center mb-l">
          <span className="eyebrow justify-center mb-s">MISSING ITEM REPORT</span>
          <h1 className="h2 mb-s">Report Lost Item</h1>
          <p className="text-muted mb-0">Fill out the form below to submit a missing item signal</p>
        </div>

        <div aria-live="polite" className="visually-hidden">
          {animStage === 'splashing' ? 'Missing item report submitted successfully.' : ''}
          {error ? `Error: ${error}` : ''}
        </div>

        {error && (
          <div className={duplicateInfo ? 'status-warning mb-m' : 'status-error mb-m'} role="alert">
            <p className="mb-0">{error}</p>
            {duplicateInfo?.publicToken && (
              <div className="mt-xs">
                <Link to={`/items/${duplicateInfo.publicToken}`} className="text-link">
                  View existing report →
                </Link>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-m">
          <div className="form-group">
            <label htmlFor="report-title" className="form-label">Item Title <span aria-hidden="true">*</span></label>
            <input
              id="report-title"
              type="text"
              name="title"
              placeholder="e.g., Red Denim Jacket"
              value={formData.title}
              onChange={handleInputChange}
              required
              maxLength={120}
              disabled={submitting || animStage === 'splashing'}
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label htmlFor="report-description" className="form-label">Description <span aria-hidden="true">*</span></label>
            <textarea
              id="report-description"
              name="description"
              placeholder="Describe distinguishing marks, brand, or contents..."
              value={formData.description}
              onChange={handleInputChange}
              rows={3}
              required
              maxLength={2000}
              disabled={submitting || animStage === 'splashing'}
              className="form-input"
            />
          </div>

          <div className="form-row">
            <div className="flex-1 min-w-200 form-group">
              <label htmlFor="report-category" className="form-label">Category <span aria-hidden="true">*</span></label>
              <select
                id="report-category"
                name="category"
                value={formData.category}
                onChange={handleInputChange}
                required
                disabled={submitting || animStage === 'splashing'}
                className="form-input"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="flex-1 min-w-200 form-group">
              <label htmlFor="report-color" className="form-label">Color</label>
              <input
                id="report-color"
                type="text"
                name="color"
                placeholder="e.g., Red, Blue"
                value={formData.color}
                onChange={handleInputChange}
                disabled={submitting || animStage === 'splashing'}
                className="form-input"
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="report-location" className="form-label">Location Last Seen <span aria-hidden="true">*</span></label>
            <input
              id="report-location"
              type="text"
              name="location"
              placeholder="e.g., Library, Gym, Parking Lot A"
              value={formData.location}
              onChange={handleInputChange}
              required
              disabled={submitting || animStage === 'splashing'}
              className="form-input"
            />
          </div>

          <hr className="border-line" />

          <h2 className="h3 mb-0">Contact Information</h2>

          <div className="form-group">
            <label htmlFor="report-name" className="form-label">Your Name <span aria-hidden="true">*</span></label>
            <input
              id="report-name"
              type="text"
              name="contactName"
              autocomplete="name"
              placeholder="Your full name"
              value={formData.contactName}
              onChange={handleInputChange}
              required
              disabled={submitting || animStage === 'splashing'}
              className="form-input"
            />
          </div>

          <div className="form-row">
            <div className="flex-1 min-w-200 form-group">
              <label htmlFor="report-email" className="form-label">Email <span aria-hidden="true">*</span></label>
              <input
                id="report-email"
                type="email"
                name="contactEmail"
                autocomplete="email"
                placeholder="you@example.com"
                value={formData.contactEmail}
                onChange={handleInputChange}
                required
                disabled={submitting || animStage === 'splashing'}
                className="form-input"
              />
            </div>

            <div className="flex-1 min-w-200 form-group">
              <label htmlFor="report-phone" className="form-label">Phone Number</label>
              <input
                id="report-phone"
                type="tel"
                name="contactPhone"
                autocomplete="tel"
                placeholder="(xxx) xxx-xxxx"
                value={formData.contactPhone}
                onChange={handleInputChange}
                disabled={submitting || animStage === 'splashing'}
                className="form-input"
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="report-photos" className="form-label">Photos (optional, up to 4)</label>
            <input
              id="report-photos"
              type="file"
              accept="image/*"
              multiple
              onChange={handlePhotosChange}
              disabled={submitting || animStage === 'splashing'}
            />
            {photos.length > 0 && (
              <p className="text-xs text-muted mt-xs mb-0">
                {photos.length} file(s) selected: {photos.map((p) => p.name).join(', ')}
              </p>
            )}
          </div>

          <div className={`fish-submit-stage ${animStage === 'splashing' ? 'is-splashing' : ''}`}>
            {animStage === 'splashing' && (
              <>
                <LeapingFish />
                <span className="water-splash-drop drop-1" aria-hidden="true" />
                <span className="water-splash-drop drop-2" aria-hidden="true" />
                <span className="water-splash-drop drop-3" aria-hidden="true" />
              </>
            )}

            <button
              type="submit"
              disabled={submitting || animStage !== 'idle'}
              className={`btn-primary fish-submit-btn ${animStage === 'splashing' ? 'is-water-active' : ''}`}
            >
              <span className="fish-btn-water-surface" aria-hidden="true">
                <span className="water-ripple-ring water-ripple-launch" />
                <span className="water-ripple-ring water-ripple-land-1" />
                <span className="water-ripple-ring water-ripple-land-2" />
                <span className="water-surface-wave" />
              </span>
              <span className="fish-btn-label">
                {animStage === 'splashing'
                  ? '✓ Report Submitted — Making Waves!'
                  : submitting
                    ? 'Submitting Report...'
                    : 'Submit Report'}
              </span>
            </button>
          </div>

          <p className="text-xs text-muted text-center mb-0">
            Your information will be kept confidential and used only for recovery verification.
          </p>
        </form>
      </div>
    </div>
  );
}
