import { useState, useRef, useEffect } from 'react';

const statusOptions = [
  { value: 'approved', label: 'Approve Claim', icon: '✅' },
  { value: 'rejected', label: 'Reject Claim', icon: '❌' }
];

export default function DecisionDialog({
  isOpen,
  claim,
  onClose,
  onDecision,
  loading = false
}) {
  const [selectedStatus, setSelectedStatus] = useState('');
  const [notes, setNotes] = useState('');
  const [localLoading, setLocalLoading] = useState(false);
  const dialogRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedStatus('');
      setNotes('');
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, claim?._id]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && onClose) {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleDecision = async () => {
    if (!selectedStatus || !onDecision) return;
    setLocalLoading(true);
    try {
      await onDecision(selectedStatus, notes);
      if (onClose) onClose();
    } catch (error) {
      console.error('Error processing decision:', error);
    } finally {
      setLocalLoading(false);
    }
  };

  if (!isOpen) return null;

  const busy = loading || localLoading;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="decision-dialog-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && onClose && !busy) onClose();
      }}
    >
      <div ref={dialogRef} className="modal">
        <div className="flex items-center gap-m mb-m">
          <div className="flex items-center justify-center w-2xl h-2xl rounded-full bg-info-light text-info font-bold">
            🛠️
          </div>
          <h3 id="decision-dialog-title" className="mb-0 text-lg font-semibold">
            Review Claim Decision
          </h3>
        </div>

        {claim && (
          <div className="bg-white p-s rounded-input mb-m border-l-4 border-brand">
            <h4 className="mb-xs text-base font-semibold">
              {claim.item?.title || 'Item'}
            </h4>
            {(claim.referenceNumber || claim.claimToken) && (
              <p className="mb-xs text-xs text-muted monospace">
                Ref: {claim.referenceNumber || claim.claimToken}
              </p>
            )}
            {claim.claimant?.name && (
              <p className="mb-0 text-sm text-muted">
                Claimant: {claim.claimant.name} ({claim.claimant.email})
              </p>
            )}
          </div>
        )}

        <div className="grid gap-s mb-m">
          {statusOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setSelectedStatus(option.value)}
              disabled={busy}
              className={selectedStatus === option.value ? 'btn-primary' : 'btn-secondary'}
            >
              <span className="text-xl" aria-hidden="true">{option.icon}</span>
              <span>{option.label}</span>
            </button>
          ))}
        </div>

        <div className="mb-m">
          <label htmlFor="decision-notes" className="form-label">Decision Note (optional)</label>
          <textarea
            id="decision-notes"
            placeholder="Add any pickup instructions or reason..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            disabled={busy}
            className="form-input"
          />
        </div>

        <div className="flex justify-end gap-m flex-wrap">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="btn-secondary"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleDecision}
            disabled={!selectedStatus || busy}
            className="btn-primary"
          >
            {busy ? 'Processing...' : 'Confirm Decision'}
          </button>
        </div>
      </div>
    </div>
  );
}