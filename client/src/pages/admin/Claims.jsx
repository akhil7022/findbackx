import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import StatusPill from '../../components/StatusPill.jsx';
import DecisionDialog from '../../components/DecisionDialog.jsx';
import VerificationList from '../../components/VerificationList.jsx';
import apiClient from '../../api/client.js';

const CLAIM_TABS = [
  { key: 'pending', label: 'In Progress' },
  { key: 'approved', label: 'Approved' },
  { key: 'returned', label: 'Returned' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'all', label: 'All' }
];

export default function AdminClaims() {
  const [claims, setClaims] = useState([]);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [loading, setLoading] = useState(true);
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [processing, setProcessing] = useState(false);

  const fetchClaims = async (status = statusFilter) => {
    setLoading(true);
    try {
      const response = await apiClient.get(`/api/admin/claims?status=${encodeURIComponent(status)}`);
      const data = response.data !== undefined ? response.data : response;
      setClaims(data.claims || []);
    } catch (error) {
      console.error('Error fetching claims:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClaims(statusFilter);
  }, [statusFilter]);

  const handleDecision = async (decision, note) => {
    if (!selectedClaim) return;
    setProcessing(true);
    try {
      if (decision === 'approved') {
        await apiClient.post(`/api/admin/claims/${selectedClaim._id}/approve`, { note });
      } else if (decision === 'rejected') {
        await apiClient.post(`/api/admin/claims/${selectedClaim._id}/reject`, { note });
      }
      setSelectedClaim(null);
      await fetchClaims(statusFilter);
    } catch (error) {
      alert(error.message || 'Failed to update claim');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="page-wrapper">
      <div className="flex justify-between items-center flex-wrap gap-m mb-l">
        <div>
          <span className="eyebrow mb-xs">CLAIM VERIFICATION</span>
          <h1 className="text-2xl font-bold mb-0">Review Claims</h1>
        </div>
        <div className="flex gap-s flex-wrap">
          <Link to="/admin/scan" className="btn-primary">📷 Scan Pickup QR</Link>
          <Link to="/admin" className="btn-secondary">← Dashboard</Link>
        </div>
      </div>

      <div className="filter-tabs mb-l" role="tablist" aria-label="Filter claims by status">
        {CLAIM_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={statusFilter === tab.key}
            onClick={() => setStatusFilter(tab.key)}
            className={`filter-tab ${statusFilter === tab.key ? 'active' : ''}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex flex-col gap-m">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="card skeleton" style={{ minHeight: 140 }} />
          ))}
        </div>
      ) : claims.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-state-icon">🛡️</div>
          <h3 className="empty-state-title">No {statusFilter === 'all' ? '' : statusFilter} claims</h3>
          <p className="empty-state-message">Nothing in this queue right now.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-m">
          {claims.map((claim) => {
            const refNumber = claim.referenceNumber || claim.claimToken;
            const effectiveStatus = claim.item?.status === 'closed' && claim.status === 'approved' ? 'returned' : claim.status;
            const answerMap = Object.fromEntries((claim.answers || []).map((a) => [a.question, a.answer]));

            return (
              <div key={claim._id} className="card">
                <div className="flex justify-between items-start gap-m mb-m flex-wrap">
                  <div className="flex-1 min-w-200">
                    <div className="flex items-center gap-s flex-wrap mb-s">
                      <StatusPill status={effectiveStatus} />
                      <span className="badge badge-neutral monospace">{refNumber}</span>
                    </div>
                    <h3 className="text-lg font-semibold mb-xs">{claim.item?.title || 'Item'}</h3>
                    <p className="text-muted text-sm mb-xs">
                      📍 {claim.item?.location || 'No location'} · Code: <span className="monospace">{claim.item?.code || '—'}</span>
                    </p>
                    <p className="text-muted text-sm mb-0">
                      👤 {claim.claimant?.name} · {claim.claimant?.email}
                      {claim.claimant?.studentId ? ` · ID: ${claim.claimant.studentId}` : ''}
                    </p>
                  </div>

                  <div className="flex gap-s flex-wrap">
                    {effectiveStatus === 'pending' && (
                      <button
                        type="button"
                        onClick={() => setSelectedClaim(claim)}
                        className="btn-primary"
                      >
                        Review & Decide
                      </button>
                    )}
                    {effectiveStatus === 'approved' && (
                      <Link
                        to={`/admin/scan/${encodeURIComponent(refNumber)}`}
                        className="btn-primary"
                      >
                        Handover / Mark Returned
                      </Link>
                    )}
                  </div>
                </div>

                {claim.message && (
                  <div className="card bg-surface-alt mb-m p-s">
                    <div className="text-xs text-muted mb-xs">CLAIMANT NOTE</div>
                    <p className="mb-0 text-sm">{claim.message}</p>
                  </div>
                )}

                {claim.item?.verificationQuestions?.length > 0 && (
                  <VerificationList
                    questions={claim.item.verificationQuestions}
                    values={answerMap}
                    readOnly={true}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}

      <DecisionDialog
        isOpen={Boolean(selectedClaim)}
        claim={selectedClaim}
        onClose={() => setSelectedClaim(null)}
        onDecision={handleDecision}
        loading={processing}
      />
    </div>
  );
}