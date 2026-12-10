import { useEffect, useRef } from 'react';

export default function ConfirmDialog({
  isOpen,
  title = "Are you sure?",
  message = "This action cannot be undone.",
  onConfirm,
  onCancel,
  confirmText = "Confirm",
  cancelText = "Cancel",
  confirmVariant = "primary",
  showIcon = true
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (dialogRef.current && !dialogRef.current.contains(e.target)) {
        if (onCancel) onCancel();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onCancel]);

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      onCancel();
    }
  };

  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop">
      <div
        ref={dialogRef}
        className="modal"
      >
        {/* Header */}
        <div className="flex items-center gap-m mb-m">
          {showIcon && (
            <div className="flex items-center justify-center w-2xl h-2xl rounded rounded-full bg-warn-light text-warn-ink">
              ⚠️
            </div>
          )}
          <h3 className="mb-0 text-lg font-semibold">
            {title}
          </h3>
        </div>

        {/* Message */}
        <p className="mb-m text-muted">
          {message}
        </p>

        {/* Buttons */}
        <div className="flex justify-end gap-m flex-wrap">
          <button
            onClick={onCancel}
            className="btn-secondary"
          >
            {cancelText}
          </button>

          <button
            onClick={onConfirm}
            className={confirmVariant === 'primary' ? 'btn-primary' : 'btn-secondary'}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}