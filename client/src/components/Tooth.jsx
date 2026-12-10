export default function Tooth({ filled, size = 'medium', onClick, disabled = false }) {
  const sizeClasses = {
    small: 'tooth-sm',
    medium: 'tooth-medium',
    large: 'tooth-large'
  };

  const className = `tooth-btn ${filled ? 'filled' : ''} ${sizeClasses[size] || sizeClasses.medium}`;
  const dotClassName = `tooth-dot ${filled ? 'filled' : ''}`;

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={className}
    >
      <div className={dotClassName} />
    </button>
  );
}