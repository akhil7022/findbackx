import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="page-wrapper flex flex-col items-center justify-center text-center">
      <div className="card max-w-md mx-auto padding-xl">
        <div className="w-2xl h-2xl rounded-card bg-brand flex items-center justify-center mb-m shadow-lg mx-auto">
          <span className="text-2xl text-white">🔍</span>
        </div>

        <h1 className="h1 mb-s text-ink font-bold">404</h1>
        <h2 className="h2 mb-m text-ink font-semibold">Page not found</h2>

        <p className="text-base text-muted mb-l">
          The page you're looking for doesn't exist or has been moved.
        </p>

        <div className="flex gap-s flex-wrap justify-center">
          <Link to="/" className="btn-primary">
            Go Home
          </Link>
          <button
            type="button"
            onClick={() => window.history.back()}
            className="btn-secondary"
          >
            Go Back
          </button>
        </div>

        <div className="mt-xl pt-s border-t text-sm text-muted">
          <p className="mb-xs">If you think this is an error, please contact support</p>
          <p className="mb-0">✉️ support@findback.edu</p>
        </div>
      </div>
    </div>
  );
}