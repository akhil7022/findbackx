export default function EmptyState({
  title = "Nothing found",
  message = "There's nothing here yet.",
  action,
  actionLabel = "Try Again"
}) {
  return (
    <div className="empty-state">
      {/* Icon/Emoji */}
      <div className="text-4xl mb-m opacity-70">
        📦
      </div>

      {/* Title */}
      <h3 className="mb-s text-2xl font-semibold text-ink">
        {title}
      </h3>

      {/* Message */}
      <p className="text-base mb-m">
        {message}
      </p>

      {/* Action Button */}
      {action && (
        <button
          onClick={action}
          className="btn-primary px-l"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}