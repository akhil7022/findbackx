export default function ClaimTimeline({ claim }) {
  if (!claim) return null;

  const timelineEvents = [
    {
      id: 'submitted',
      label: 'Claim Submitted',
      date: claim.createdAt || claim.submittedAt,
      status: 'completed',
      icon: '📋'
    },
    {
      id: 'review',
      label: 'Under Review',
      date: claim.reviewedAt,
      status: claim.status === 'pending' ? 'in_progress' : (claim.status === 'approved' || claim.status === 'rejected' ? 'completed' : 'pending'),
      icon: '🔍'
    },
    {
      id: 'decision',
      label: 'Decision Made',
      date: claim.decidedAt,
      status: claim.status === 'approved' || claim.status === 'rejected' ? 'completed' : 'pending',
      icon: '⚖️'
    },
    {
      id: 'contacted',
      label: 'Owner Contacted',
      date: claim.contactedAt,
      status: 'pending',
      icon: '📞'
    },
    {
      id: 'resolved',
      label: 'Claim Resolved',
      date: claim.completedAt,
      status: claim.status === 'completed' ? 'completed' : 'pending',
      icon: '✅'
    }
  ];

  const filterEvents = timelineEvents.filter(event => event.date);
  const displayEvents = claim.statusUpdates?.length > 0
    ? claim.statusUpdates.map(update => ({
        id: update._id || Date.now(),
        label: update.message || getStatusLabel(update.status),
        date: update.date || update.timestamp,
        status: update.status,
        icon: getStatusIcon(update.status)
      }))
    : filterEvents;

  const getStatusLabel = (status) => {
    const labels = {
      pending: 'Pending',
      approved: 'Approved',
      rejected: 'Rejected',
      contacted: 'Contacted',
      in_progress: 'In Progress',
      completed: 'Completed'
    };
    return labels[status] || status;
  };

  const getStatusIcon = (status) => {
    const icons = {
      pending: '⏳',
      approved: '✅',
      rejected: '❌',
      contacted: '📞',
      in_progress: '🔍',
      completed: '✅'
    };
    return icons[status] || '📋';
  };

  const formatDate = (date) => {
    if (!date) return '';
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusStatusClass = (status) => {
    switch (status) {
      case 'completed':
      case 'approved':
        return 'status-completed';
      case 'rejected':
        return 'status-rejected';
      case 'in_progress':
      case 'contacted':
        return 'status-in-progress';
      case 'pending':
      default:
        return 'status-pending';
    }
  };

  if (displayEvents.length === 0) {
    return (
      <div className="text-center padding-xl text-muted bg-surface rounded-card">
        <p className="mb-0">No timeline events yet</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-s">
      {displayEvents.map((event, index) => {
        const isLast = index === displayEvents.length - 1;

        return (
          <div
            key={event.id}
            className="timeline-item"
          >
            {/* Timeline Line */}
            {!isLast && (
              <div
                className="timeline-line"
              ></div>
            )}

            {/* Icon */}
            <div className="timeline-indicator border-line">
              {event.icon}
            </div>

            {/* Content */}
            <div className="timeline-content">
              <div className="timeline-content-header">
                <h4 className="timeline-title">
                  {event.label}
                </h4>
                <time
                  className="text-xs text-muted"
                >
                  {formatDate(event.date)}
                </time>
              </div>

              {event.status && (
                <span
                  className={`timeline-status ${getStatusStatusClass(event.status)}`}
                >
                  {event.status.replace('_', ' ').toUpperCase()}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}