export default function StatusPill({ status, size = 'default' }) {
  const statusClasses = {
    unclaimed: 'status-pill unclaimed',
    claim_pending: 'status-pill claim_pending',
    claimed: 'status-pill claimed',
    closed: 'status-pill closed',
    pending: 'status-pill pending',
    approved: 'status-pill approved',
    rejected: 'status-pill rejected',
    returned: 'status-pill returned',
    superseded: 'status-pill superseded'
  };

  const statusLabels = {
    unclaimed: 'Unclaimed',
    claim_pending: 'Claim Pending',
    claimed: 'Claim Approved',
    closed: 'Returned',
    pending: 'In Progress',
    approved: 'Approved',
    rejected: 'Rejected',
    returned: 'Returned',
    superseded: 'Superseded'
  };

  const sizeClasses = {
    small: 'status-pill-small',
    default: '',
    large: 'status-pill-large'
  };

  const className = statusClasses[status] || 'status-pill';
  const label = statusLabels[status] || (status ? status.replace('_', ' ') : 'Unknown');
  const sizeClass = sizeClasses[size] || '';

  return (
    <span className={`${className} ${sizeClass}`.trim()}>
      <span className="status-dot" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
