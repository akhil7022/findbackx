import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import VerificationList from '../components/VerificationList.jsx';
import apiClient from '../api/client.js';
import { getItemFallbackImage, getPhotoUrl } from '../utils/itemImage.js';

const createIdempotencyKey = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `clm-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export default function ClaimForm() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    studentId: '',
    message: '',
    answers: {},
    formOpenedAt: new Date().toISOString()
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [claimData, setClaimData] = useState(null);
  const [copied, setCopied] = useState(false);

  const submitLockRef = useRef(false);
  const idempotencyKeyRef = useRef(createIdempotencyKey());

  useEffect(() => {
    const fetchItem = async () => {
      setLoading(true);
      try {
        const response = await apiClient.get(`/api/public/items/${encodeURIComponent(token)}`);
        const fetched = response.data !== undefined ? response.data : response;
        setItem(fetched);
      } catch (err) {
        console.error('Error fetching item:', err);
        setItem(null);
      } finally {
        setLoading(false);
      }
    };
    fetchItem();
  }, [token]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const handleAnswerChange = (question, answer) => {
    setFormData((prev) => ({
      ...prev,
      answers: { ...prev.answers, [question]: answer }
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitLockRef.current || submitting) return;

    submitLockRef.current = true;
    setSubmitting(true);
    setError('');

    try {
      const response = await apiClient.post(`/api/public/items/${encodeURIComponent(token)}/claims`, {
        ...formData,
        idempotencyKey: idempotencyKeyRef.current
      });
      const data = response.data !== undefined ? response.data : response;
      setClaimData(data);
      setShowSuccess(true);
    } catch (err) {
      console.error('Error submitting claim:', err);
      setError(err.message || err.error?.message || 'Failed to submit claim. Please try again.');
      submitLockRef.current = false;
    } finally {
      setSubmitting(false);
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
          <button type="button" onClick={() => navigate('/')} className="btn-primary">
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  if (item.status === 'claimed' || item.status === 'closed') {
    return (
      <div className="page-wrapper text-center">
        <div className="card max-w-md mx-auto padding-xl">
          <div className="text-4xl mb-m">✅</div>
          <h2>{item.status === 'closed' ? 'This item has been returned' : 'This item already has an approved claim'}</h2>
          <p className="text-muted mb-l">
            This item is no longer accepting new claims.
          </p>
          <button type="button" onClick={() => navigate('/')} className="btn-primary">
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  if (showSuccess && claimData) {
    const refNumber = claimData.referenceNumber || claimData.claimToken;
    const copyRef = () => {
      navigator.clipboard.writeText(refNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    };

    return (
      <div className="page-wrapper">
        <div className="form-card-panel max-w-md mx-auto text-center">
          <div className="text-4xl mb-m" aria-hidden="true">⏳</div>
          <span className="eyebrow justify-center mb-s">CLAIM IN PROGRESS</span>
          <h1 className="h2 mb-s">Claim Request Submitted</h1>
          <p className="text-muted mb-l">
            We've received your claim for <strong>{item.title}</strong>. Your request is currently <strong>In Progress</strong> and under review by staff.
          </p>

          <div className="card mb-m bg-surface-alt">
            <div className="text-xs text-muted mb-xs">YOUR CLAIM REFERENCE NUMBER</div>
            <div className="text-2xl font-bold monospace mb-s">{refNumber}</div>
            <p className="text-xs text-muted mb-0">
              Use this reference number in <strong>Track Claim Status</strong>. Your pickup QR code will appear there automatically once your claim is approved.
            </p>
          </div>

          <div className="flex gap-m justify-center flex-wrap mt-m">
            <Link to={`/track/${encodeURIComponent(refNumber)}`} className="btn-primary">
              Track Claim Status
            </Link>
            <button type="button" className="btn-secondary" onClick={copyRef}>
              {copied ? 'Copied!' : 'Copy Reference Number'}
            </button>
            <button type="button" className="btn-outline" onClick={() => navigate('/')}>
              Back to Home
            </button>
          </div>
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
      <div className="split-layout">
        <div className="flex-1 min-w-300 max-w-400">
          <img
            src={photoSrc}
            alt={item.title}
            onError={(e) => {
              if (e.currentTarget.dataset.fallbackApplied !== 'true') {
                e.currentTarget.dataset.fallbackApplied = 'true';
                e.currentTarget.src = getItemFallbackImage(item);
              }
            }}
            className="item-photo"
          />
        </div>

        <div className="flex-1 min-w-300 form-card-panel">
          <div className="flex items-center gap-s mb-m">
            <span className="badge-warning">🆔 Is this yours?</span>
          </div>

          <h1 className="h2 mb-s">{item.title}</h1>
          <p className="text-muted mb-l">
            {item.kind === 'lost' ? 'Last seen at:' : 'Found at:'} <strong>{item.location || 'Not specified'}</strong>
          </p>

          {error && (
            <div className="status-error mb-m" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-m">
            <div className="form-row">
              <div className="flex-1 min-w-200 form-group">
                <label htmlFor="claim-name" className="form-label">Full Name <span aria-hidden="true">*</span></label>
                <input
                  id="claim-name"
                  type="text"
                  name="name"
                  autocomplete="name"
                  placeholder="Your name"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                  disabled={submitting}
                  className="form-input"
                />
              </div>

              <div className="flex-1 min-w-200 form-group">
                <label htmlFor="claim-email" className="form-label">Email <span aria-hidden="true">*</span></label>
                <input
                  id="claim-email"
                  type="email"
                  name="email"
                  autocomplete="email"
                  placeholder="you@college.edu"
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                  disabled={submitting}
                  className="form-input"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="flex-1 min-w-200 form-group">
                <label htmlFor="claim-phone" className="form-label">Phone Number</label>
                <input
                  id="claim-phone"
                  type="tel"
                  name="phone"
                  autocomplete="tel"
                  placeholder="(xxx) xxx-xxxx"
                  value={formData.phone}
                  onChange={handleInputChange}
                  disabled={submitting}
                  className="form-input"
                />
              </div>

              <div className="flex-1 min-w-200 form-group">
                <label htmlFor="claim-student-id" className="form-label">Student / Staff ID <span aria-hidden="true">*</span></label>
                <input
                  id="claim-student-id"
                  type="text"
                  name="studentId"
                  placeholder="ID number"
                  value={formData.studentId}
                  onChange={handleInputChange}
                  required
                  disabled={submitting}
                  className="form-input"
                />
              </div>
            </div>

            <VerificationList
              questions={item.verificationQuestions}
              values={formData.answers}
              onChange={handleAnswerChange}
              readOnly={false}
            />

            <div className="form-group">
              <label htmlFor="claim-notes" className="form-label">Additional Notes (optional)</label>
              <textarea
                id="claim-notes"
                name="message"
                placeholder="Any extra proof or details about your item..."
                value={formData.message}
                onChange={handleInputChange}
                rows={3}
                disabled={submitting}
                className="form-input"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary btn-lg"
            >
              {submitting ? 'Submitting Claim...' : 'Submit Claim Request'}
            </button>

            <p className="text-xs text-muted text-center mb-0">
              After submitting, you will receive a reference number to track approval and unlock your pickup QR code.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}