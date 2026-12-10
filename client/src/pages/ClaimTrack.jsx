import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import apiClient from '../api/client.js';
import StatusPill from '../components/StatusPill.jsx';

const statusCopy = {
  pending: 'Your claim is currently In Progress and under review by staff. Your collection QR code will appear here automatically once your claim is approved.',
  approved: 'Your claim is approved! Present this QR code to FindBack staff when collecting your item.',
  rejected: 'This claim was not approved. Please contact the help desk if you need clarification.',
  returned: 'This item has been returned to its owner. Thank you for using FindBack!',
  superseded: 'Another claim for this item was approved, so this request is closed.'
};

export default function ClaimTrack() {
  const { claimToken } = useParams();
  const [state, setState] = useState({ loading: true, error: '', claim: null });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    let timer;

    const refresh = () =>
      apiClient
        .get(`/api/public/claims/status/${encodeURIComponent(claimToken)}`)
        .then((payload) => {
          if (!active) return;
          const claim = payload.data || payload;
          setState({ loading: false, error: '', claim });
          if (claim.status === 'returned' || claim.status === 'rejected' || claim.status === 'superseded') {
            clearInterval(timer);
          }
        })
        .catch((error) => {
          if (active) {
            setState({
              loading: false,
              error: error.message || 'We could not find a claim with that reference number.',
              claim: null
            });
          }
        });

    refresh();
    timer = setInterval(refresh, 10000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [claimToken]);

  if (state.loading) {
    return (
      <main className="page-shell">
        <section className="surface-card empty-state">
          <div className="spinner" />
          <p>Loading claim status…</p>
        </section>
      </main>
    );
  }

  if (state.error) {
    return (
      <main className="page-shell">
        <section className="surface-card empty-state">
          <span className="eyebrow">Claim tracking</span>
          <h1>We couldn’t find that claim</h1>
          <p>{state.error}</p>
          <Link className="button button-primary" to="/track">Try another reference</Link>
        </section>
      </main>
    );
  }

  const claim = state.claim;
  const item = claim.item || {};
  const refNumber = claim.referenceNumber || claim.claimToken || claimToken;
  const status = claim.status || 'pending';

  const isApproved = status === 'approved';
  const isReturned = status === 'returned';
  const isRejected = status === 'rejected' || status === 'superseded';

  const copyRef = () => {
    navigator.clipboard.writeText(refNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <main className="page-shell">
      <section className="surface-card claim-status-card">
        <span className="eyebrow">Claim tracking</span>
        <h1>{item.title || 'Claim reference'}</h1>

        <div className="flex items-center gap-s flex-wrap mb-m">
          <StatusPill status={status} size="large" />
          <span className="badge badge-neutral monospace">{refNumber}</span>
        </div>

        <p>{statusCopy[status] || 'Your claim is being processed by the FindBack team.'}</p>

        {/* Visual Progress Steps */}
        <div className="claim-steps" aria-label="Claim progress">
          <div className="claim-step is-done">
            <strong>1. Submitted</strong>
            <span>Request received</span>
          </div>
          <div className={`claim-step ${status === 'pending' ? 'is-active' : 'is-done'}`}>
            <strong>2. In Progress</strong>
            <span>{status === 'pending' ? 'Under review' : 'Reviewed'}</span>
          </div>
          <div className={`claim-step ${isRejected ? 'is-rejected' : isApproved || isReturned ? 'is-done' : ''}`}>
            <strong>3. Decision</strong>
            <span>{isRejected ? (status === 'rejected' ? 'Rejected' : 'Closed') : isApproved || isReturned ? 'Approved' : 'Waiting'}</span>
          </div>
          <div className={`claim-step ${isReturned ? 'is-returned' : isApproved ? 'is-active' : ''}`}>
            <strong>4. Handover</strong>
            <span>{isReturned ? 'Returned' : isApproved ? 'QR Ready' : 'Locked'}</span>
          </div>
        </div>

        <dl className="detail-list">
          <div>
            <dt>Reference Number</dt>
            <dd className="monospace">{refNumber}</dd>
          </div>
          <div>
            <dt>Item Code</dt>
            <dd className="monospace">{item.code || '—'}</dd>
          </div>
          <div>
            <dt>Submitted</dt>
            <dd>{claim.createdAt ? new Date(claim.createdAt).toLocaleString() : '—'}</dd>
          </div>
          <div>
            <dt>{isReturned ? 'Returned At' : 'Last Update'}</dt>
            <dd>
              {isReturned && claim.returnedAt
                ? new Date(claim.returnedAt).toLocaleString()
                : claim.decidedAt
                  ? new Date(claim.decidedAt).toLocaleString()
                  : 'In progress'}
            </dd>
          </div>
        </dl>

        {claim.decisionNote && (
          <div className="card bg-surface-alt mb-m">
            <strong className="text-sm">Staff Note:</strong>
            <p className="mb-0 mt-xs text-sm">{claim.decisionNote}</p>
          </div>
        )}

        {/* QR Code ONLY appears when approved and not yet returned */}
        {isApproved && claim.qrUrl ? (
          <section className="claim-qr-panel">
            <h2>Collection Pass QR</h2>
            <p className="text-sm">
              Your claim is approved! Show this QR code to staff at the desk to verify and collect your item.
            </p>
            <img src={claim.qrUrl} alt={`Approved claim QR code for ${refNumber}`} width="240" height="240" />
            {item.storageLocation && (
              <p className="text-sm mb-xs">
                <strong>Pickup Desk / Storage:</strong> {item.storageLocation}
              </p>
            )}
            <p className="text-xs text-muted mb-0">
              Once handed over, this pass will expire and status will update to Returned.
            </p>
          </section>
        ) : status === 'pending' ? (
          <section className="status-warning mb-m">
            <strong>QR Pass Locked (In Progress):</strong> For security, the collection QR code is only generated after an administrator approves your claim. Check back here with reference <code className="monospace">{refNumber}</code>.
          </section>
        ) : isReturned ? (
          <section className="status-success mb-m">
            <strong>Item Returned:</strong> Collection is complete and the pickup QR pass has been deactivated.
          </section>
        ) : null}

        <div className="flex gap-m flex-wrap mt-m">
          <button type="button" className="button button-secondary" onClick={copyRef}>
            {copied ? 'Reference Copied!' : 'Copy Reference'}
          </button>
          <Link className="button button-secondary" to="/track">Track another claim</Link>
          <Link className="button button-primary" to="/">Back to Home</Link>
        </div>
      </section>
    </main>
  );
}
